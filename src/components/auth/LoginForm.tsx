import React, { useState, useEffect } from 'react';
import { LogIn, UserPlus, ArrowLeft, Key } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
// Cloudinary picks the format and quality and caps the width (~118 KB instead of ~458 KB)
const bannerImg = 'https://res.cloudinary.com/dvao1isqe/image/upload/f_auto,q_auto,w_1920/v1753240644/bannerImg_evpbgm.jpg';
import { useAuth } from '../../contexts/AuthContext';
import PasswordResetModal from './PasswordResetModal';
import TermsOfServiceModal from './TermsOfServiceModal';
import { FEEDBACK_CONSENT_TEXT, MAX_YEARS, profileError } from '../../services/feedbackLicenseService';
import passwordResetService, {
	ResetRequestResult,
} from '../../services/passwordResetService';
import { playlistService } from '../../services/playlistService';
import PasswordInput from '../common/PasswordInput';
import { LEARNING_INTEREST_OPTIONS } from '../../services/learningInterestService';

const LoginForm: React.FC = () => {
	// /app/login?signup opens on the sign-up form (links from the newsletter cards)
	const [isLogin, setIsLogin] = useState(
		() => !new URLSearchParams(window.location.search).has('signup'),
	);
	const [formData, setFormData] = useState({
		email: '',
		username: '',
		password: '',
		first_name: '',
		last_name: '',
		art: '',
		city: '',
		country: '',
		learning_interest: '',
		experience: '',
	});
	// /app/login?signup&invite=CODE: a friend's invite to unlock a video series
	const [inviteCode] = useState(() => new URLSearchParams(window.location.search).get('invite'));
	const [invite, setInvite] = useState<{ playlist_title: string; inviter_first_name: string } | null>(null);
	useEffect(() => {
		if (!inviteCode) return;
		playlistService
			.inviteInfo(inviteCode)
			.then(setInvite)
			.catch(() => setInvite(null));
	}, [inviteCode]);
	const [currentImageIndex] = useState(0);
	const [showPasswordReset, setShowPasswordReset] = useState(false);
	const [termsAccepted, setTermsAccepted] = useState(false);
	// Feedback license: a separate, required agreement (never pre-ticked)
	const [feedbackConsent, setFeedbackConsent] = useState(false);
	const [formError, setFormError] = useState('');
	const [showTerms, setShowTerms] = useState(false);
	const navigate = useNavigate();
	const location = useLocation();

	// Use our auth context instead of props and local state
	const {
		login,
		loginWithTempPassword,
		register,
		loading,
		error,
		isAuthenticated,
		user,
	} = useAuth();

	const backgroundImages = [bannerImg];
	const [backgroundLoaded, setBackgroundLoaded] = useState(false);

	// Links from mid-page (e.g. the newsletter cards) keep the old scroll
	// position; start at the top. Braces matter: newer Chrome returns a Promise
	// from scrollTo, and an effect returning anything but a function crashes.
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	// Redirect if already authenticated
	useEffect(() => {
		if (isAuthenticated && user) {
			// If user needs to change password (temp password login), redirect to settings
			if (user.requiresPasswordChange) {
				navigate('/app/settings?openSecurity=true', { replace: true });
			} else {
				// Back to where they were headed (e.g. enrolling from a public
				// course page), otherwise the dashboard
				const from = (location.state as { from?: string } | null)?.from;
				navigate(from?.startsWith('/app/') ? from : '/app', { replace: true });
			}
		}
	}, [isAuthenticated, user, navigate, location.state]);

	const handleInputChange = (field: string, value: string) => {
		setFormData((prev) => ({
			...prev,
			[field]: value,
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		try {
			if (isLogin) {
				// First try regular login, if it fails with invalid credentials, try temp password
				try {
					await login(formData.username, formData.password);
				} catch (loginErr: any) {
					// If regular login fails with invalid credentials, try temp password authentication
					if (
						loginErr.response?.data?.error?.includes(
							'Invalid username or password'
						) ||
						loginErr.response?.data?.error?.includes('invalid') ||
						loginErr.response?.status === 401
					) {
						// Store temp password for settings page pre-fill
						sessionStorage.setItem('tempPassword', formData.password);
						await loginWithTempPassword(formData.username, formData.password);
					} else {
						// Re-throw the error if it's not related to invalid credentials
						throw loginErr;
					}
				}
			} else {
				if (!termsAccepted || !feedbackConsent) return;
				// Name, art and years are checked here and again on the server; never altered
				const problem = profileError({
					first_name: formData.first_name,
					last_name: formData.last_name,
					art: formData.art,
					years: formData.experience,
				});
				if (problem) {
					setFormError(problem);
					return;
				}
				setFormError('');

				// Registration using the auth context
				const registrationData = {
					first_name: formData.first_name.trim(),
					last_name: formData.last_name.trim(),
					email: formData.email,
					username: formData.username,
					password: formData.password,
					city: formData.city,
					country: formData.country,
					// The art they practice (shown with published feedback) and what they'd like to learn
					martial_art: formData.art.trim(),
					learning_interest: formData.learning_interest,
					experience: Number(formData.experience),
					is_admin: false,
					current_courses: [],
					privacy: {
						profile: 'public',
						progress: 'public',
						courses: 'public',
					},
					terms_accepted: true,
					feedback_consent: true,
					...(invite && inviteCode ? { invite_code: inviteCode } : {}),
				};

				await register(registrationData);
			}
		} catch (err) {
			// Error handling is now managed by the AuthContext
		}
	};

	const handleTempPasswordReceived = (result: ResetRequestResult) => {
		// Auto-fill the login form with the username from the reset result
		setFormData((prev) => ({
			...prev,
			username: result.user.username,
			password: result.tempPassword, // Pre-fill with temp password
		}));
		// Don't close the modal - let user see the temp password and manually close
	};

	const handleAutoLogin = async (username: string, tempPassword: string) => {
		try {
			// Store temp password for settings page pre-fill
			sessionStorage.setItem('tempPassword', tempPassword);
			// Use the auth context's temp password login method
			await loginWithTempPassword(username, tempPassword);
			// User will be redirected automatically by the auth context
		} catch (err) {
			// Remove temp password on error
			sessionStorage.removeItem('tempPassword');
			// Fallback: Pre-fill the form so user can try manually
			setFormData((prev) => ({
				...prev,
				username: username,
				password: tempPassword,
			}));
		}
	};

	return (
		// Dark base, so the page never shows a flat grey screen while the photo loads
		<div className='min-h-screen relative flex items-center justify-center overflow-hidden bg-stone-950'>
			{/* Background image carousel */}
			<div className='absolute inset-0 transition-opacity duration-1000'>
				{backgroundImages.map((img, index) => (
					<div
						key={img}
						className={`absolute inset-0 transition-opacity duration-1000 ${
							currentImageIndex === index ? 'opacity-100' : 'opacity-0'
						}`}
					>
						<div className='absolute inset-0 bg-black/50' />
						<img
							src={img}
							alt=''
							fetchPriority='high'
							onLoad={() => setBackgroundLoaded(true)}
							className={`w-full h-full object-cover transition-opacity duration-500 ${
								backgroundLoaded ? 'opacity-100' : 'opacity-0'
							}`}
						/>
					</div>
				))}
			</div>

			<div className='relative w-full max-w-md mx-4'>
				<Link
					to='/'
					className='absolute top-0 -translate-y-16 text-white hover:text-secondary-200 transition-colors flex items-center gap-2'
				>
					<ArrowLeft className='w-5 h-5' />
					Home
				</Link>

				<div className='text-center mb-8'>
					<div className='space-y-2'>
						<div className='font-chinese text-white/90'>
							劲功之道{' '}
							<p className='font-chinese text-white/90 text-[2rem]'>
								The Path of Internal Power Training
							</p>
						</div>
					</div>
				</div>

				{invite && !isLogin && (
					<div className='mb-4 rounded-xl bg-secondary-500/90 px-5 py-4 text-white shadow-lg'>
						<p className='m-0 font-semibold'>
							{invite.inviter_first_name
								? `${invite.inviter_first_name.charAt(0).toUpperCase()}${invite.inviter_first_name.slice(1)} invited you`
								: 'You were invited'}{' '}
							to Jing Wu Pai E-Learning
						</p>
						<p className='mt-1 mb-0 text-sm text-white/90'>
							Create your free account and confirm your email to unlock the full {invite.playlist_title} series
							for you both.
						</p>
					</div>
				)}

				<div className='bg-white/10 backdrop-blur-lg rounded-xl p-8 shadow-2xl'>
					<form
						className='space-y-6'
						onSubmit={handleSubmit}
					>
						{(formError || error) && (
							<div className='text-red-500 p-3 rounded-lg text-sm text-center' role='alert'>
								{formError || error}
							</div>
						)}

						{!isLogin && (
							<>
								<div className='grid grid-cols-2 gap-3'>
									<div>
										<label htmlFor='first_name' className='sr-only'>
											First name
										</label>
										<input
											id='first_name'
											name='first_name'
											type='text'
											required
											maxLength={40}
											autoComplete='given-name'
											value={formData.first_name}
											onChange={(e) => handleInputChange('first_name', e.target.value)}
											className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
											placeholder='First name'
										/>
									</div>
									<div>
										<label htmlFor='last_name' className='sr-only'>
											Last name
										</label>
										<input
											id='last_name'
											name='last_name'
											type='text'
											required
											maxLength={40}
											autoComplete='family-name'
											value={formData.last_name}
											onChange={(e) => handleInputChange('last_name', e.target.value)}
											className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
											placeholder='Last name'
										/>
									</div>
								</div>

								<div>
									<label htmlFor='art' className='sr-only'>
										Art or arts practiced
									</label>
									<input
										id='art'
										name='art'
										type='text'
										required
										maxLength={120}
										value={formData.art}
										onChange={(e) => handleInputChange('art', e.target.value)}
										className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
										placeholder='Art or arts practiced (e.g. Taijiquan)'
									/>
								</div>

								<div>
									<label
										htmlFor='city'
										className='sr-only'
									>
										City
									</label>
									<input
										id='city'
										name='city'
										type='text'
										required
										value={formData.city}
										onChange={(e) => handleInputChange('city', e.target.value)}
										className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
										placeholder='City'
									/>
								</div>

								<div>
									<label
										htmlFor='country'
										className='sr-only'
									>
										Country
									</label>
									<input
										id='country'
										name='country'
										type='text'
										required
										value={formData.country}
										onChange={(e) =>
											handleInputChange('country', e.target.value)
										}
										className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
										placeholder='Country'
									/>
								</div>

								<div>
									<label
										htmlFor='learning_interest'
										className='sr-only'
									>
										What would you like to learn?
									</label>
									<select
										id='learning_interest'
										name='learning_interest'
										required
										value={formData.learning_interest}
										onChange={(e) =>
											handleInputChange('learning_interest', e.target.value)
										}
										className={`appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90 ${formData.learning_interest ? '' : 'text-gray-500'}`}
									>
										<option value='' disabled>
											What would you like to learn?
										</option>
										{LEARNING_INTEREST_OPTIONS.map(({ value, label }) => (
											<option key={value} value={value} className='text-gray-900'>
												{label}
											</option>
										))}
									</select>
								</div>

								<div>
									<label
										htmlFor='experience'
										className='sr-only'
									>
										Years of martial arts training
									</label>
									<input
										id='experience'
										name='experience'
										type='number'
										min={0}
										max={MAX_YEARS}
										step={1}
										inputMode='numeric'
										required
										value={formData.experience}
										onChange={(e) =>
											handleInputChange('experience', e.target.value)
										}
										className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
										placeholder='Years of martial arts training (0 if none)'
									/>
								</div>
								<div>
									<label
										htmlFor='email'
										className='sr-only'
									>
										Email address
									</label>
									<input
										id='email'
										name='email'
										type='email'
										autoComplete='email'
										required
										value={formData.email}
										onChange={(e) => handleInputChange('email', e.target.value)}
										className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
										placeholder='Email address'
									/>
								</div>
								<div>
									<label
										htmlFor='register-username'
										className='sr-only'
									>
										Username
									</label>
									<input
										id='register-username'
										name='username'
										type='text'
										required
										value={formData.username}
										onChange={(e) =>
											handleInputChange('username', e.target.value)
										}
										className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
										placeholder='Username'
									/>
								</div>
							</>
						)}

						{isLogin && (
							<div>
								<label
									htmlFor='login-username'
									className='sr-only'
								>
									Username
								</label>
								<input
									id='login-username'
									name='username'
									type='text'
									required
									value={formData.username}
									onChange={(e) =>
										handleInputChange('username', e.target.value)
									}
									className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
									placeholder='Username'
								/>
							</div>
						)}

						<div>
							<label
								htmlFor='password'
								className='sr-only'
							>
								Password
							</label>
							<PasswordInput
								id='password'
								name='password'
								autoComplete='current-password'
								required
								value={formData.password}
								onChange={(e) => handleInputChange('password', e.target.value)}
								className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
								placeholder='Password'
								minLength={isLogin ? undefined : 8}
							/>
						</div>

						{isLogin && (
							<>
								<div className='flex justify-between items-center gap-3'>
									<button
										type='button'
										onClick={() => setIsLogin(!isLogin)}
										disabled={loading}
										className='text-sm text-white/80 hover:text-secondary-200 transition-colors disabled:opacity-50'
									>
										Need an account? Sign up
									</button>
									<button
										type='button'
										onClick={() => setShowPasswordReset(true)}
										className='text-sm text-white/80 hover:text-secondary-200 transition-colors'
									>
										Forgot Password?
									</button>
								</div>

								{/* <div className='text-sm text-center text-white/80'>
									<p className='mb-2'>Test Credentials:</p>
									<p>Admin: admin123 / AdminPass123!</p>
									<p>Student: johndoe / password123</p>
								</div> */}
							</>
						)}

						{!isLogin && (
							<label className='flex items-start gap-2 text-sm text-white/90 cursor-pointer'>
								<input
									type='checkbox'
									required
									checked={feedbackConsent}
									onChange={(e) => setFeedbackConsent(e.target.checked)}
									className='mt-0.5 w-4 h-4 rounded text-secondary-500 focus:ring-secondary-500'
								/>
								<span>{FEEDBACK_CONSENT_TEXT}</span>
							</label>
						)}

						{!isLogin && (
							<label className='flex items-start gap-2 text-sm text-white/90 cursor-pointer'>
								<input
									type='checkbox'
									required
									checked={termsAccepted}
									onChange={(e) => setTermsAccepted(e.target.checked)}
									className='mt-0.5 w-4 h-4 rounded text-secondary-500 focus:ring-secondary-500'
								/>
								<span>
									I have read and agree to the{' '}
									<button
										type='button'
										onClick={() => setShowTerms(true)}
										className='underline hover:text-secondary-200'
									>
										Terms of Service
									</button>
								</span>
							</label>
						)}

						<div className='space-y-4'>
							<button
								type='submit'
								disabled={loading || (!isLogin && (!termsAccepted || !feedbackConsent))}
								className='group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-secondary-500 hover:bg-secondary-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary-500 disabled:opacity-50 disabled:cursor-not-allowed'
							>
								<span className='absolute left-0 inset-y-0 flex items-center pl-3'>
									{isLogin ? (
										<LogIn className='h-5 w-5 text-secondary-300 group-hover:text-secondary-200' />
									) : (
										<UserPlus className='h-5 w-5 text-secondary-300 group-hover:text-secondary-200' />
									)}
								</span>
								{loading
									? isLogin
										? 'Signing in...'
										: 'Creating Account...'
									: isLogin
									? 'Sign in'
									: 'Create Account'}
							</button>

							{!isLogin && (
								<button
									type='button'
									onClick={() => setIsLogin(!isLogin)}
									disabled={loading}
									className='w-full text-center text-sm text-white hover:text-secondary-200 disabled:opacity-50'
								>
									Already have an account? Sign in
								</button>
							)}
						</div>
					</form>
				</div>
			</div>

			<PasswordResetModal
				isOpen={showPasswordReset}
				onClose={() => setShowPasswordReset(false)}
				onTempPasswordReceived={handleTempPasswordReceived}
				onAutoLogin={handleAutoLogin}
			/>
			<TermsOfServiceModal
				isOpen={showTerms}
				onClose={() => setShowTerms(false)}
				onAccept={() => {
					setTermsAccepted(true);
					setShowTerms(false);
				}}
			/>
		</div>
	);
};

export default LoginForm;
