import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
	User,
	Bell,
	Shield,
	ChevronRight,
	Eye,
	EyeOff,
	X,
	AlertTriangle,
	Trash2,
} from 'lucide-react';
import ProfileEditor from '../components/settings/ProfileEditor';
import SubscriptionSettings from '../components/settings/SubscriptionSettings';
import NewsletterSettings from '../components/settings/NewsletterSettings';
import { useAuth } from '../contexts/AuthContext';
import type { User as AuthUser } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { userService } from '../services/userService';
import PasswordInput from '../components/common/PasswordInput';

// Backend user objects can still carry the snake_case admin flag
type UserWithLegacyAdmin = AuthUser & { is_admin?: boolean };

const SettingsPage = () => {
	const { user, updateUserData, logout } = useAuth();
	const { showToast } = useToast();
	const [searchParams, setSearchParams] = useSearchParams();
	// Add local state to hold user data and update the UI
	const [localUser, setLocalUser] = useState(user);
	const [emailNotifications, setEmailNotifications] = useState(true);
	const [showRequestModal, setShowRequestModal] = useState(false);
	const [showProfileEditor, setShowProfileEditor] = useState(false);
	const [showSecuritySettings, setShowSecuritySettings] = useState(false);
	const [courseSubject, setCourseSubject] = useState('');
	const [subjectExperience, setSubjectExperience] = useState('');
	const [requestReason, setRequestReason] = useState('');
	const [currentPassword, setCurrentPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [passwordError, setPasswordError] = useState('');
	const [allowMessages, setAllowMessages] = useState(true);
	const [showDeactivateModal, setShowDeactivateModal] = useState(false);
	const [deactivateConfirmation, setDeactivateConfirmation] = useState('');
	const [isDeactivating, setIsDeactivating] = useState(false);
	const [showAccountSettings, setShowAccountSettings] = useState(false);

	const [privacySettings, setPrivacySettings] = useState({
		profile: 'public',
		progress: 'public',
		courses: 'public',
	});

	// Update localUser and privacy settings when user data changes
	useEffect(() => {
		setLocalUser(user); // Make sure localUser is always updated when user changes
		if (user?.privacy) {
			setPrivacySettings(user.privacy);
		}
	}, [user]);

	// Check for URL parameters to auto-open security modal
	useEffect(() => {
		const openSecurity = searchParams.get('openSecurity');
		if (openSecurity === 'true') {
			// If user requires password change, fetch complete user data first
			if (user?.requiresPasswordChange && user.id) {
				const fetchCompleteUserData = async () => {
					try {
						const completeUserData = await userService.getUserProfile(
							user.id.toString()
						);

						// Update the user context with complete data
						if (completeUserData) {
							// The profile endpoint's data is used as the user object here
							updateUserData(completeUserData as unknown as Partial<AuthUser>);
							setLocalUser(completeUserData as unknown as AuthUser);
						}

						// Now open the security modal
						setShowSecuritySettings(true);

						// Pre-fill current password
						const tempPassword = sessionStorage.getItem('tempPassword');
						if (tempPassword) {
							setCurrentPassword(tempPassword);
							// Clear temp password from session storage for security
							sessionStorage.removeItem('tempPassword');
						}
					} catch (error) {
						setPasswordError('Failed to load user profile. Please try again.');
					}
				};

				fetchCompleteUserData();
			} else {
				// Regular user, just open the modal
				setShowSecuritySettings(true);
			}

			// Clean up URL parameter
			searchParams.delete('openSecurity');
			setSearchParams(searchParams, { replace: true });
		}
	}, [
		searchParams,
		setSearchParams,
		user?.requiresPasswordChange,
		user?.id,
		updateUserData,
	]);

	const handleRequestSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		setShowRequestModal(false);
		setCourseSubject('');
		setRequestReason('');
		setSubjectExperience('');
	};

	// Handle saving profile information
	const handleProfileSave = async (updates: any) => {
		if (user?.id) {
			try {
				// Create update data object with all required fields from the current user
				// We need to map the form field names to the API field names
				const updateData: any = {
					name: updates.name,
					first_name: updates.firstName,
					last_name: updates.lastName,
					email: updates.email,
					username: user.username, // Keep the existing username
					password: updates.password, // Use the password provided in the form
					avatar: updates.avatar || '',
					is_admin:
						typeof (user as UserWithLegacyAdmin).is_admin === 'boolean'
							? (user as UserWithLegacyAdmin).is_admin
							: user.isAdmin, // Preserve admin status exactly as is
					city: updates.city,
					country: updates.country,
					martial_art: updates.martialArt, // Note: Converting camelCase to snake_case
					experience: updates.experience,
					current_courses: user.current_courses || [],
					privacy: user.privacy || {
						profile: 'public',
						progress: 'public',
						courses: 'public',
					},
				};

				// Send the update to the backend
				await userService.updateUser(user.id.toString(), updateData);

				// Fetch the updated user profile to ensure we have the latest data
				const updatedProfile = await userService.getUserProfile(
					user.id.toString()
				);

				// Show success indicator
				setSaveIndicator(true);
				setTimeout(() => setSaveIndicator(false), 2000);

				// Close the editor
				setShowProfileEditor(false);

				// Update the local state to force a re-render
				// This ensures the next time we open the editor, it will have fresh data
				if (updatedProfile) {
					// Update localUser with the changes immediately
					setLocalUser((prev) =>
						prev
							? {
									...prev,
									name: updates.name,
									email: updates.email,
									avatar: updates.avatar || prev.avatar,
									city: updates.city,
									country: updates.country,
									martial_art: updates.martialArt,
									martialArt: updates.martialArt,
									experience: updates.experience,
							  }
							: null
					);
					// Force a refresh of the userData in localStorage
					const currentUserData = JSON.parse(
						localStorage.getItem('userData') || '{}'
					);
					const updatedUserData = {
						...currentUserData,
						name: updates.name,
						email: updates.email,
						avatar: updates.avatar || currentUserData.avatar,
						city: updates.city,
						country: updates.country,
						martial_art: updates.martialArt,
						martialArt: updates.martialArt,
						experience: updates.experience,
					};
					localStorage.setItem('userData', JSON.stringify(updatedUserData));
				}
			} catch (error: any) {
				alert(error?.response?.data?.error || 'Failed to save profile. Please try again.');

				// Close the editor even if there's an error
				setShowProfileEditor(false);
			}
		} else {
			// Close the editor if no user ID
			setShowProfileEditor(false);
		}
	};

	// Display a temporary visual indicator when settings are saved
	const [saveIndicator, setSaveIndicator] = useState(false);

	// Handle account deactivation
	const handleDeactivateAccount = async () => {
		if (!user?.id) return;
		
		if (deactivateConfirmation !== 'DEACTIVATE') {
			showToast('Please type DEACTIVATE to confirm', 'error');
			return;
		}

		setIsDeactivating(true);
		try {
			await userService.deactivateAccount(user.id.toString());
			showToast('Account deactivated successfully. You will be logged out.', 'success');
			
			// Log out the user after a short delay
			setTimeout(() => {
				logout();
			}, 2000);
		} catch (error: any) {
			console.error('Error deactivating account:', error);
			showToast(error.response?.data?.error || 'Failed to deactivate account', 'error');
		} finally {
			setIsDeactivating(false);
			setShowDeactivateModal(false);
			setDeactivateConfirmation('');
		}
	};

	// Toggle privacy setting locally only (no API call until save)
	const togglePrivacySetting = (setting: keyof typeof privacySettings) => {
		setPrivacySettings((prev) => ({
			...prev,
			[setting]: prev[setting] === 'public' ? 'private' : 'public',
		}));
	};

	// Save all security settings at once
	const handleSecuritySettingsSave = async (e: React.FormEvent) => {
		e.preventDefault();
		setPasswordError('');

		// We always need a password to update user data
		if (!currentPassword && !newPassword) {
			setPasswordError('Current password is required to update settings');
			return;
		}

		// Validate password fields if they are being changed
		if (newPassword || confirmPassword) {
			if (!currentPassword) {
				setPasswordError('Current password is required to change password');
				return;
			}

			if (newPassword !== confirmPassword) {
				setPasswordError('New passwords do not match');
				return;
			}

			if (newPassword.length < 8) {
				setPasswordError('Password must be at least 8 characters long');
				return;
			}
		}

		if (user?.id) {
			try {
				// Use localUser which should have complete data from backend fetch
				const userData: UserWithLegacyAdmin = localUser || user;

				// Validate that we have all required user data before attempting update
				if (
					!userData.name ||
					!userData.email ||
					!userData.username ||
					!userData.city ||
					!userData.country ||
					!userData.martial_art
				) {
					setPasswordError(
						'User profile data is incomplete. Please refresh the page and try again.'
					);
					return;
				}

				// Create update data object with ALL required fields from the current user
				// Use actual user data - no fallbacks to maintain data integrity
				const updateData: any = {
					name: userData.name,
					email: userData.email,
					username: userData.username,
					password: newPassword || currentPassword,
					avatar: userData.avatar || '',
					is_admin: userData.is_admin,
					city: userData.city,
					country: userData.country,
					martial_art: userData.martial_art,
					experience: userData.experience || 0,
					current_courses: userData.current_courses || [],
					privacy: privacySettings,
				};

				// Send update to backend
				await userService.updateUser(user.id.toString(), updateData);

				// Show success indicator
				setSaveIndicator(true);
				setTimeout(() => setSaveIndicator(false), 2000);

				// If password was changed, clear the requiresPasswordChange flag
				if (newPassword) {
					updateUserData({ requiresPasswordChange: false });
					// Clear any temp password from session storage
					sessionStorage.removeItem('tempPassword');
				}

				// Clear password fields
				setCurrentPassword('');
				setNewPassword('');
				setConfirmPassword('');
			} catch (error: any) {
				// Use the actual error message from the backend for better UX
				const errorMessage =
					error.response?.data?.error ||
					error.message ||
					'Failed to save settings. Please try again.';
				setPasswordError(errorMessage);
			}
		}
	};

	return (
		<div className='p-6'>
			<div className='max-w-2xl mx-auto'>
				<h1 className='text-2xl font-bold mb-8'>Settings</h1>

				{!user?.isAdmin && <SubscriptionSettings />}
				<NewsletterSettings />

				<div className=''>
					{/* Account Settings */}
					<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
						<div className='p-4 border-b border-gray-200'>
							<h2 className='text-lg font-semibold'>Account Settings</h2>
						</div>
						<div className='p-4 space-y-4'>
							<div className='flex items-center gap-4'>
								{user?.avatar ? (
									<img
										src={user.avatar}
										alt='Profile'
										className='w-16 h-16 rounded-full object-cover'
									/>
								) : (
									<div className='w-16 h-16 rounded-full bg-primary-600 flex items-center justify-center text-white'>
										<svg
											xmlns='http://www.w3.org/2000/svg'
											viewBox='0 0 24 24'
											fill='currentColor'
											className='w-8 h-8'
										>
											<path
												fillRule='evenodd'
												d='M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z'
												clipRule='evenodd'
											/>
										</svg>
									</div>
								)}
								<div>
									<h3 className='font-medium'>{user?.name}</h3>
									<p className='text-sm text-gray-500'>{user?.email}</p>
								</div>
							</div>
						</div>
						<div className='border-t border-gray-200'>
							<button
								onClick={() => setShowProfileEditor(true)}
								className='w-full p-4 text-left hover:bg-gray-50 flex items-center justify-between'
							>
								<div className='flex items-center gap-3'>
									<User className='w-5 h-5 text-gray-400' />
									<span>Edit Profile Information</span>
								</div>
								<ChevronRight className='w-5 h-5 text-gray-400' />
							</button>
							<button
								onClick={() => setShowSecuritySettings(true)}
								className='w-full p-4 text-left hover:bg-gray-50 flex items-center justify-between border-t border-gray-200'
							>
								<div className='flex items-center gap-3'>
									<Shield className='w-5 h-5 text-gray-400' />
									<span>Security & Privacy Settings</span>
								</div>
								<ChevronRight className='w-5 h-5 text-gray-400' />
							</button>
							<button
								onClick={() => setShowAccountSettings(true)}
								className='w-full p-4 text-left hover:bg-gray-50 flex items-center justify-between border-t border-gray-200'
							>
								<div className='flex items-center gap-3'>
									<AlertTriangle className='w-5 h-5 text-red-400' />
									<span>Deactivate or Delete Account</span>
								</div>
								<ChevronRight className='w-5 h-5 text-gray-400' />
							</button>
							<div className='flex items-center justify-between p-4 border-t border-gray-200'>
								<div className='flex items-center gap-3'>
									<Bell className='w-5 h-5 text-gray-400' />
									<span>Email Notifications</span>
								</div>
								<button
									onClick={() => setEmailNotifications(!emailNotifications)}
									className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
										emailNotifications ? 'bg-secondary-500' : 'bg-gray-200'
									}`}
								>
									<span
										className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
											emailNotifications ? 'translate-x-6' : 'translate-x-1'
										}`}
									/>
								</button>
							</div>
						</div>
					</div>

					{/* Security & Privacy Settings Modal */}
					{showSecuritySettings && (
						<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
							<div className='bg-white rounded-lg w-full max-w-xl max-h-[90vh] overflow-hidden'>
								<div className='flex items-center justify-between p-4 border-b border-gray-200'>
									<h2 className='text-lg font-semibold'>
										Security & Privacy Settings
									</h2>
									<button
										onClick={() => setShowSecuritySettings(false)}
										className='text-gray-400 hover:text-gray-600 transition-colors'
									>
										<X className='w-5 h-5' />
									</button>
								</div>
								<form
									onSubmit={handleSecuritySettingsSave}
									autoComplete='off'
								>
									<div className='p-4 space-y-6 overflow-y-auto max-h-[calc(90vh-12rem)]'>
										<div>
											<h3 className='font-medium mb-4'>Privacy Controls</h3>
											<div className='space-y-4'>
												<div className='flex items-center justify-between'>
													<div>
														<p className='font-medium'>Profile Visibility</p>
														<p className='text-sm text-gray-500'>
															Control who can see your profile
														</p>
													</div>
													<button
														type='button'
														onClick={() => togglePrivacySetting('profile')}
														className='flex items-center gap-2 text-gray-600'
													>
														{privacySettings.profile === 'public' ? (
															<>
																<Eye className='w-5 h-5' />
																<span>Public</span>
															</>
														) : (
															<>
																<EyeOff className='w-5 h-5' />
																<span>Private</span>
															</>
														)}
													</button>
												</div>

												<div className='flex items-center justify-between'>
													<div>
														<p className='font-medium'>Progress Visibility</p>
														<p className='text-sm text-gray-500'>
															Control who can see your course progress
														</p>
													</div>
													<button
														type='button'
														onClick={() => togglePrivacySetting('progress')}
														className='flex items-center gap-2 text-gray-600'
													>
														{privacySettings.progress === 'public' ? (
															<>
																<Eye className='w-5 h-5' />
																<span>Public</span>
															</>
														) : (
															<>
																<EyeOff className='w-5 h-5' />
																<span>Private</span>
															</>
														)}
													</button>
												</div>

												<div className='flex items-center justify-between'>
													<div>
														<p className='font-medium'>
															Enrolled Courses Visibility
														</p>
														<p className='text-sm text-gray-500'>
															Control who can see your enrolled courses
														</p>
													</div>
													<button
														type='button'
														onClick={() => togglePrivacySetting('courses')}
														className='flex items-center gap-2 text-gray-600'
													>
														{privacySettings.courses === 'public' ? (
															<>
																<Eye className='w-5 h-5' />
																<span>Public</span>
															</>
														) : (
															<>
																<EyeOff className='w-5 h-5' />
																<span>Private</span>
															</>
														)}
													</button>
												</div>

												<div className='flex items-center justify-between border-t border-gray-200 pt-4'>
													<div>
														<p className='font-medium'>Allow Messages</p>
														<p className='text-sm text-gray-500'>
															Allow other users to send you messages
														</p>
													</div>
													<button
														type='button'
														onClick={() => setAllowMessages(!allowMessages)}
														className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
															allowMessages ? 'bg-secondary-500' : 'bg-gray-200'
														}`}
													>
														<span
															className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
																allowMessages
																	? 'translate-x-6'
																	: 'translate-x-1'
															}`}
														/>
													</button>
												</div>
											</div>
										</div>

										<div className='pt-4 border-t border-gray-200'>
											<h3 className='font-medium mb-4'>Change Password</h3>
											<div className='space-y-4'>
												<div>
													<label className='block text-sm font-medium text-gray-700 mb-1'>
														Current Password
													</label>
													<PasswordInput
														name='current-password'
														autoComplete='current-password'
														value={currentPassword}
														onChange={(e) => setCurrentPassword(e.target.value)}
														className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
													/>
												</div>
												<div>
													<label className='block text-sm font-medium text-gray-700 mb-1'>
														New Password
													</label>
													<PasswordInput
														name='new-password'
														autoComplete='new-password'
														value={newPassword}
														onChange={(e) => setNewPassword(e.target.value)}
														className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
													/>
												</div>
												<div>
													<label className='block text-sm font-medium text-gray-700 mb-1'>
														Confirm New Password
													</label>
													<PasswordInput
														name='confirm-password'
														autoComplete='new-password'
														value={confirmPassword}
														onChange={(e) => setConfirmPassword(e.target.value)}
														className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
													/>
												</div>
												{passwordError && (
													<p className='text-red-500 text-sm'>
														{passwordError}
													</p>
												)}
											</div>
										</div>
									</div>
									<div className='p-4 border-t border-gray-200'>
										<button
											type='submit'
											className='w-full px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors relative'
										>
											{saveIndicator ? 'Settings Saved!' : 'Save All Settings'}
											{saveIndicator && (
												<span className='absolute inset-0 flex items-center justify-center bg-green-500 text-white rounded-lg'>
													Settings Saved!
												</span>
											)}
										</button>
									</div>
								</form>
							</div>
						</div>
					)}


					{/* Account Settings Modal */}
					{showAccountSettings && (
						<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
							<div className='bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden'>
								<div className='flex items-center justify-between p-4 border-b border-gray-200'>
									<h2 className='text-lg font-semibold text-red-600'>Account Management</h2>
									<button
										onClick={() => setShowAccountSettings(false)}
										className='text-gray-400 hover:text-gray-600 transition-colors'
									>
										<X className='w-5 h-5' />
									</button>
								</div>
								<div className='p-4 space-y-4 overflow-y-auto max-h-[calc(90vh-8rem)]'>
									{/* Deactivate Account */}
									<div className='bg-yellow-50 border border-yellow-200 rounded-lg p-4'>
										<div className='flex items-start gap-3'>
											<AlertTriangle className='w-5 h-5 text-yellow-500 mt-0.5 flex-shrink-0' />
											<div className='flex-1'>
												<h3 className='font-medium text-yellow-800 mb-2'>Deactivate Account</h3>
												<p className='text-sm text-yellow-700 mb-3'>
													Temporarily disable your account. You can contact support to reactivate later. 
													Your data, courses, and progress will be preserved. A Series Pass stops renewing, and
													you're unsubscribed from the newsletter.
												</p>
												<button
													onClick={() => {
														setShowDeactivateModal(true);
														setShowAccountSettings(false);
													}}
													className='flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors'
												>
													<AlertTriangle className='w-4 h-4' />
													Deactivate Account
												</button>
											</div>
										</div>
									</div>

									{/* Account Deletion Info */}
									<div className='bg-red-50 border border-red-200 rounded-lg p-4'>
										<div className='flex items-start gap-3'>
											<Trash2 className='w-5 h-5 text-red-500 mt-0.5 flex-shrink-0' />
											<div className='flex-1'>
												<h3 className='font-medium text-red-800 mb-2'>Account Deletion</h3>
												<p className='text-sm text-red-700 mb-3'>
													To permanently delete your account and all associated data:
												</p>
												<ul className='text-sm text-red-700 mb-3 list-disc list-inside space-y-1'>
													<li>Contact our support team to request account deletion</li>
													<li>Include your username and reason for deletion</li>
													<li>Admin will process your request within 3-5 business days</li>
													<li>All data including courses, progress, and profile will be permanently removed</li>
												</ul>
												<p className='text-sm text-red-700'>
													<strong>Note:</strong> Payment data is handled by Stripe. Contact Stripe directly 
													for payment data deletion requests.
												</p>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					)}


					{/* Course Requests - Only show for students */}
					{/* {user && !user.isAdmin && (
						<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
							<div className='p-4 border-b border-gray-200'>
								<h2 className='text-lg font-semibold'>Course Requests</h2>
							</div>
							<div className='p-4'>
								<button
									onClick={() => setShowRequestModal(true)}
									className='flex items-center gap-2 text-secondary-500 hover:text-secondary-600'
								>
									<BookOpen className='w-5 h-5' />
									<span>Request New Course Access</span>
								</button>
							</div>
						</div>
					)} */}
				</div>

				{/* Course Request Modal */}
				{showRequestModal && (
					<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
						<div className='bg-white rounded-lg w-full max-w-md'>
							<div className='p-4 border-b border-gray-200'>
								<h2 className='text-lg font-semibold'>Request Course Access</h2>
							</div>
							<form
								onSubmit={handleRequestSubmit}
								className='p-4 space-y-4'
							>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Course Subject
									</label>
									<input
										type='text'
										value={courseSubject}
										onChange={(e) => setCourseSubject(e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
										placeholder='e.g., Wing Chun, Tai Chi, etc.'
										required
									/>
								</div>

								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Experience with Subject
									</label>
									<textarea
										value={subjectExperience}
										onChange={(e) => setSubjectExperience(e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
										rows={3}
										placeholder='Describe your previous experience with this martial art...'
										required
									/>
								</div>

								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Reason for Interest
									</label>
									<textarea
										value={requestReason}
										onChange={(e) => setRequestReason(e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
										rows={3}
										placeholder='Why are you interested in learning this martial art?'
										required
									/>
								</div>

								<div className='flex justify-end gap-2 pt-2'>
									<button
										type='button'
										onClick={() => setShowRequestModal(false)}
										className='px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors'
									>
										Cancel
									</button>
									<button
										type='submit'
										className='px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors'
									>
										Submit Request
									</button>
								</div>
							</form>
						</div>
					</div>
				)}

				{/* Deactivate Account Confirmation Modal */}
				{showDeactivateModal && (
					<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
						<div className='bg-white rounded-lg w-full max-w-md'>
							<div className='p-4 border-b border-gray-200'>
								<h2 className='text-lg font-semibold text-yellow-600'>Confirm Account Deactivation</h2>
							</div>
							<div className='p-4 space-y-4'>
								<div className='bg-yellow-50 border border-yellow-200 rounded-lg p-3'>
									<div className='flex items-start gap-3'>
										<AlertTriangle className='w-5 h-5 text-yellow-500 mt-0.5 flex-shrink-0' />
										<div>
											<p className='text-sm text-yellow-800 font-medium mb-1'>Warning: This will deactivate your account</p>
											<ul className='text-sm text-yellow-700 space-y-1'>
												<li>• You will be immediately logged out</li>
												<li>• You will not be able to sign in</li>
												<li>• Your data will be preserved</li>
												<li>• A Series Pass stops renewing; you keep it to the end of the period you paid for</li>
												<li>• You're unsubscribed from the newsletter</li>
												<li>• Contact support to reactivate your account</li>
											</ul>
										</div>
									</div>
								</div>
								
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-2'>
										Type <span className='font-bold text-yellow-600'>DEACTIVATE</span> to confirm:
									</label>
									<input
										type='text'
										value={deactivateConfirmation}
										onChange={(e) => setDeactivateConfirmation(e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent'
										placeholder='Type DEACTIVATE'
									/>
								</div>
							</div>
							<div className='p-4 border-t border-gray-200 flex justify-end gap-2'>
								<button
									onClick={() => {
										setShowDeactivateModal(false);
										setDeactivateConfirmation('');
									}}
									className='px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors'
									disabled={isDeactivating}
								>
									Cancel
								</button>
								<button
									onClick={handleDeactivateAccount}
									disabled={deactivateConfirmation !== 'DEACTIVATE' || isDeactivating}
									className='px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2'
								>
									{isDeactivating ? (
										<>
											<div className='w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin'></div>
											Deactivating...
										</>
									) : (
										<>
											<AlertTriangle className='w-4 h-4' />
											Deactivate Account
										</>
									)}
								</button>
							</div>
						</div>
					</div>
				)}

				{/* Profile Editor Modal */}
				{showProfileEditor && (
					<ProfileEditor
						key={new Date().getTime()} /* Force remount with fresh data */
						user={localUser} /* Use localUser instead of user */
						onSave={handleProfileSave}
						onClose={() => setShowProfileEditor(false)}
					/>
				)}
			</div>
		</div>
	);
};

export default SettingsPage;
