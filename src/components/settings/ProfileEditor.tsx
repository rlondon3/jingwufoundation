import React, { useState, useEffect } from 'react';
import { X, Camera } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import PasswordInput from '../common/PasswordInput';
import { artError, MAX_YEARS, nameError, yearsError } from '../../services/feedbackLicenseService';
import { signUploadForm } from '../../utils/cloudinaryUpload';

interface ProfileEditorProps {
	user: any;
	onSave: (updates: any) => void;
	onClose: () => void;
}

const ProfileEditor = ({
	user: propUser,
	onSave,
	onClose,
}: ProfileEditorProps) => {
	// Get the user and updateUserData function directly from AuthContext
	// This ensures we always have the latest user data
	const { user: contextUser, updateUserData } = useAuth();

	// Use the context user data if available, otherwise fall back to prop user
	const user = contextUser || propUser;

	// Add password field to the form since the backend requires it
	const [formData, setFormData] = useState({
		name: '',
		firstName: '',
		lastName: '',
		email: '',
		city: '',
		country: '',
		martialArt: '',
		experience: 0,
		avatar: '',
		password: '', // Add password field
	});

	const [passwordError, setPasswordError] = useState('');
	const [profileError, setProfileError] = useState('');

	// Initialize the form with the user data when component mounts or when user changes
	useEffect(() => {
		if (user) {
			// First and last name (older accounts: split the full name as a starting point)
			const [first, ...rest] = String(user.name || '').trim().split(/\s+/);
			setFormData({
				name: user.name || '',
				firstName: user.firstName ?? user.first_name ?? first ?? '',
				lastName: user.lastName ?? user.last_name ?? rest.join(' '),
				email: user.email || '',
				city: user.city || '',
				country: user.country || '',
				// Use martial_art directly since that's what the API returns
				martialArt: user.martial_art || '',
				experience: typeof user.experience === 'number' ? user.experience : 0,
				avatar: user.avatar || '',
				password: '', // Empty by default
			});
		}
	}, [user, user?.avatar]); // Explicitly depend on user.avatar to ensure updates

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		// Validate that password is provided since it's required by the backend
		if (!formData.password) {
			setPasswordError('Password is required to update profile');
			return;
		}

		// If password validation passes, clear error and submit
		setPasswordError('');

		// Same rules as sign-up: published feedback shows "First L., Art, N years"
		const problem =
			nameError(formData.firstName, 'first name') ||
			nameError(formData.lastName, 'last name') ||
			artError(formData.martialArt) ||
			yearsError(String(formData.experience));
		if (problem) {
			setProfileError(problem);
			return;
		}
		setProfileError('');
		const name = `${formData.firstName.trim()} ${formData.lastName.trim()}`;

		// Update AuthContext with the changes immediately (except password)
		updateUserData({
			name,
			firstName: formData.firstName.trim(),
			lastName: formData.lastName.trim(),
			email: formData.email,
			avatar: formData.avatar,
			city: formData.city,
			country: formData.country,
			martialArt: formData.martialArt,
			experience: formData.experience,
		});

		// Submit the form to update the backend
		onSave({ ...formData, name, firstName: formData.firstName.trim(), lastName: formData.lastName.trim(), martialArt: formData.martialArt.trim() });
	};

	const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// Basic validation
		if (file.size > 5 * 1024 * 1024) {
			// 5MB limit
			alert('Please choose an image smaller than 5MB');
			return;
		}

		if (!file.type.startsWith('image/')) {
			alert('Please choose an image file');
			return;
		}

		try {
			// Show loading state
			setFormData({ ...formData, avatar: 'uploading...' });

			const uploadData = new FormData();
			uploadData.append('file', file);
			uploadData.append(
				'upload_preset',
				import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
			);
			uploadData.append('folder', 'avatars'); // Optional: organize uploads

			await signUploadForm(uploadData);
			const response = await fetch(
				`https://api.cloudinary.com/v1_1/${
					import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
				}/image/upload`,
				{
					method: 'POST',
					body: uploadData,
				}
			);

			if (!response.ok) {
				throw new Error('Upload failed');
			}

			const data = await response.json();

			// Store the URL instead of base64
			const avatarUrl = data.secure_url;
			setFormData({
				...formData,
				avatar: avatarUrl,
			});

			// Update avatar in AuthContext to reflect changes immediately
			updateUserData({ avatar: avatarUrl });
		} catch (error) {
			console.error('Upload error:', error);
			alert('Failed to upload image. Please try again.');
			setFormData({ ...formData, avatar: '' });
		}
	};

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
			<div className='bg-white rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto'>
				<div className='flex items-center justify-between p-4 border-b border-gray-200'>
					<h2 className='text-lg font-semibold'>Edit Profile</h2>
					<button
						onClick={onClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
					>
						<X className='w-5 h-5' />
					</button>
				</div>

				<form
					onSubmit={handleSubmit}
					className='p-4 space-y-4'
				>
					<div className='flex justify-center'>
						<div className='relative'>
							{formData.avatar ? (
								<img
									src={formData.avatar}
									alt='Profile'
									className='w-24 h-24 rounded-full object-cover'
								/>
							) : (
								<div className='w-24 h-24 rounded-full bg-primary-600 flex items-center justify-center text-white'>
									<svg
										xmlns='http://www.w3.org/2000/svg'
										viewBox='0 0 24 24'
										fill='currentColor'
										className='w-12 h-12'
									>
										<path
											fillRule='evenodd'
											d='M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z'
											clipRule='evenodd'
										/>
									</svg>
								</div>
							)}
							<label
								htmlFor='avatar-upload'
								className='absolute bottom-0 right-0 bg-secondary-500 text-white p-2 rounded-full cursor-pointer hover:bg-secondary-600 transition-colors'
							>
								<Camera className='w-4 h-4' />
							</label>
							<input
								type='file'
								id='avatar-upload'
								accept='image/*'
								onChange={handleImageChange}
								className='hidden'
							/>
						</div>
					</div>

					<div className='grid grid-cols-2 gap-3'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>First name</label>
							<input
								type='text'
								value={formData.firstName}
								onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
								maxLength={40}
								required
							/>
						</div>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>Last name</label>
							<input
								type='text'
								value={formData.lastName}
								onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
								maxLength={40}
								required
							/>
						</div>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Email Address
						</label>
						<input
							type='email'
							value={formData.email}
							onChange={(e) =>
								setFormData({ ...formData, email: e.target.value })
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
							required
						/>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							City
						</label>
						<input
							type='text'
							value={formData.city}
							onChange={(e) =>
								setFormData({ ...formData, city: e.target.value })
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
						/>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Country
						</label>
						<input
							type='text'
							value={formData.country}
							onChange={(e) =>
								setFormData({ ...formData, country: e.target.value })
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
						/>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Art or arts practiced
						</label>
						<input
							type='text'
							value={formData.martialArt}
							onChange={(e) =>
								setFormData({ ...formData, martialArt: e.target.value })
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
							placeholder='e.g., Taijiquan, Xingyiquan'
							maxLength={120}
							required
						/>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Years of training
						</label>
						<input
							type='number'
							min='0'
							max={MAX_YEARS}
							value={formData.experience}
							onChange={(e) =>
								setFormData({
									...formData,
									experience: parseInt(e.target.value) || 0,
								})
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
							placeholder='Enter number of years'
						/>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Password <span className='text-red-500'>*</span>
						</label>
						<PasswordInput
							value={formData.password}
							onChange={(e) =>
								setFormData({
									...formData,
									password: e.target.value,
								})
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
							placeholder='Enter your password to save changes'
							required
						/>
						{profileError && (
							<p className='text-red-500 text-sm mt-1' role='alert'>{profileError}</p>
						)}
						{passwordError && (
							<p className='text-red-500 text-sm mt-1'>{passwordError}</p>
						)}
						<p className='text-xs text-gray-500 mt-1'>
							Your password is required to update your profile information
						</p>
					</div>

					<div className='flex justify-end gap-2 pt-4'>
						<button
							type='button'
							onClick={onClose}
							className='px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors'
						>
							Cancel
						</button>
						<button
							type='submit'
							className='px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors'
						>
							Save Changes
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};

export default ProfileEditor;
