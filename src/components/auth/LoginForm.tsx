import React, { useState } from 'react';
import { LogIn, UserPlus, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { userService } from '../../services/userService';
import bannerImg from '../../assets/bannerImg.jpeg';

const LoginForm = ({ onLogin }) => {
	const [isLogin, setIsLogin] = useState(true);
	const [formData, setFormData] = useState({
		email: '',
		username: '',
		password: '',
		name: '',
		city: '',
		country: '',
		martial_art: '',
	});
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(false);
	const [currentImageIndex, setCurrentImageIndex] = useState(0);

	const backgroundImages = [bannerImg];

	const handleInputChange = (field, value) => {
		setFormData((prev) => ({
			...prev,
			[field]: value,
		}));
		// Clear error when user starts typing
		if (error) setError('');
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		setLoading(true);
		setError('');

		try {
			if (isLogin) {
				// Login with username/password
				const response = await userService.login(
					formData.username,
					formData.password
				);

				// Transform backend response to match your frontend structure
				const userForFrontend = {
					id: response.user.id,
					name: response.user.name,
					email: response.user.email,
					username: response.user.username,
					isAdmin: response.user.is_admin,
					role: response.user.is_admin ? 'admin' : 'student',
					currentCourse: null, // Will be loaded separately if needed
					completedCourses: [], // Will be loaded separately if needed
					progress: 0, // Will be calculated from enrolled courses
				};

				onLogin(userForFrontend);
			} else {
				// Registration
				const registrationData = {
					name: formData.name,
					email: formData.email,
					username: formData.username,
					password: formData.password,
					city: formData.city,
					country: formData.country,
					martial_art: formData.martial_art,
					experience: 0,
					is_admin: false,
					current_courses: [],
					privacy: {
						profile: 'public',
						progress: 'public',
						courses: 'public',
					},
				};

				const response = await userService.register(registrationData);

				// Transform backend response to match your frontend structure
				const userForFrontend = {
					id: response.user.id,
					name: response.user.name,
					email: response.user.email,
					username: response.user.username,
					isAdmin: response.user.is_admin,
					role: response.user.is_admin ? 'admin' : 'student',
					currentCourse: null,
					completedCourses: [],
					progress: 0,
				};

				onLogin(userForFrontend);
			}
		} catch (err) {
			console.error('Authentication error:', err);
			setError(
				err.response?.data?.error || 'Authentication failed. Please try again.'
			);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className='min-h-screen relative flex items-center justify-center overflow-hidden'>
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
							alt='Background'
							className='w-full h-full object-cover'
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
							內功之道{' '}
							<p className='font-chinese text-white/90 text-[2rem]'>
								The Way of Internal Skill
							</p>
						</div>
					</div>
				</div>

				<div className='bg-white/10 backdrop-blur-lg rounded-xl p-8 shadow-2xl'>
					<form
						className='space-y-6'
						onSubmit={handleSubmit}
					>
						{error && (
							<div className='bg-red-50/90 text-red-500 p-3 rounded-lg text-sm text-center'>
								{error}
							</div>
						)}

						{!isLogin && (
							<>
								<div>
									<label
										htmlFor='name'
										className='sr-only'
									>
										Full Name
									</label>
									<input
										id='name'
										name='name'
										type='text'
										required
										value={formData.name}
										onChange={(e) => handleInputChange('name', e.target.value)}
										className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
										placeholder='Full Name'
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
										htmlFor='martial_art'
										className='sr-only'
									>
										Martial Art Interest
									</label>
									<input
										id='martial_art'
										name='martial_art'
										type='text'
										required
										value={formData.martial_art}
										onChange={(e) =>
											handleInputChange('martial_art', e.target.value)
										}
										className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
										placeholder='Martial Art Interest (e.g., Wing Chun, Tai Chi)'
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

						<div>
							<label
								htmlFor='email'
								className='sr-only'
							>
								Email address
							</label>
							{/* <input
								id='email'
								name='email'
								type='email'
								autoComplete='email'
								required
								value={formData.email}
								onChange={(e) => handleInputChange('email', e.target.value)}
								className='appearance-none rounded-lg relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-secondary-500 focus:border-secondary-500 focus:z-10 sm:text-sm bg-white/90'
								placeholder='Email address'
							/> */}
						</div>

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
							<input
								id='password'
								name='password'
								type='password'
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
							<div className='text-sm text-center text-white/80'>
								<p className='mb-2'>Test Credentials:</p>
								<p>Admin: admin123 / AdminPass123!</p>
								<p>Student: johndoe / password123</p>
							</div>
						)}

						<div className='space-y-4'>
							<button
								type='submit'
								disabled={loading}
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

							<button
								type='button'
								onClick={() => setIsLogin(!isLogin)}
								disabled={loading}
								className='w-full text-center text-sm text-white hover:text-secondary-200 disabled:opacity-50'
							>
								{isLogin
									? 'Need an account? Sign up'
									: 'Already have an account? Sign in'}
							</button>
						</div>
					</form>
				</div>
			</div>
		</div>
	);
};

export default LoginForm;
