import React, { useState } from 'react';
import { X, Camera, UserPlus, UserX } from 'lucide-react';
import ConfirmDialog from '../ui/ConfirmDialog';
import { userService } from '../../services/userService';
import PasswordInput from '../common/PasswordInput';
import AttributionPanel from '../feedbackLicense/AttributionPanel';
import { signUploadForm } from '../../utils/cloudinaryUpload';

interface User {
	id: string;
	name: string;
	email: string;
	username: string;
	avatar?: string;
	city?: string;
	country?: string;
	martial_art?: string;
	experience?: number;
	is_admin: boolean;
	is_active?: boolean;
	current_courses?: any[];
	privacy?: {
		profile: string;
		progress: string;
		courses: string;
	};
	reactivateFunction?: (student: any) => Promise<void>;
}

interface Course {
	id: string;
	title: string;
}

interface UserEditorProps {
	user?: User;
	courses: Course[];
	onSave: (user: User) => void;
	onClose: () => void;
	onUserStatusChange?: (userId: string, isActive: boolean) => void;
}

const UserEditor = ({ user: initialUser, courses, onSave, onClose, onUserStatusChange }: UserEditorProps) => {
	const [user, setUser] = useState<Partial<User>>(
		initialUser || {
			name: '',
			email: '',
			username: '',
			avatar: '',
			city: '',
			country: '',
			martial_art: '',
			experience: 0,
			is_admin: false,
			current_courses: [],
			privacy: {
				profile: 'public',
				progress: 'public',
				courses: 'public',
			},
		}
	);
	const [password, setPassword] = useState('');
	const [isUploadingImage, setIsUploadingImage] = useState(false);
	const [isTogglingStatus, setIsTogglingStatus] = useState(false);
	const [confirmRemove, setConfirmRemove] = useState<{
		isOpen: boolean;
		courseId: string | number;
		courseName: string;
		index: number;
	}>({
		isOpen: false,
		courseId: '',
		courseName: '',
		index: -1,
	});

	const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// File validation
		if (file.size > 5 * 1024 * 1024) { // 5MB limit
			alert('Please choose an image smaller than 5MB');
			return;
		}

		if (!file.type.startsWith('image/')) {
			alert('Please choose an image file');
			return;
		}

		try {
			setIsUploadingImage(true);

			// Prepare FormData for Cloudinary
			const uploadData = new FormData();
			uploadData.append('file', file);
			uploadData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
			uploadData.append('folder', 'avatars');

			// Upload to Cloudinary
			await signUploadForm(uploadData);
			const response = await fetch(
				`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
				{
					method: 'POST',
					body: uploadData,
				}
			);

			if (!response.ok) {
				throw new Error('Upload failed');
			}

			const data = await response.json();
			
			// Update with Cloudinary URL
			const avatarUrl = data.secure_url;
			setUser({ ...user, avatar: avatarUrl });
		} catch (error) {
			console.error('Upload error:', error);
			alert('Failed to upload image. Please try again.');
		} finally {
			setIsUploadingImage(false);
		}
	};

	const getCourseNameById = (courseId: string | number) => {
		const course = courses.find(c => String(c.id) === String(courseId));
		return course ? course.title : 'No longer enrolled';
	};

	const handleToggleAccountStatus = async () => {
		if (!initialUser?.id) return;

		const isCurrentlyActive = user.is_active !== false;
		const newActiveStatus = !isCurrentlyActive;
		setIsTogglingStatus(true);
		
		try {
			if (isCurrentlyActive) {
				// Deactivate account
				await userService.deactivateAccount(initialUser.id);
				setUser({ ...user, is_active: false });
			} else {
				// Reactivate account
				if (initialUser.reactivateFunction) {
					await initialUser.reactivateFunction(initialUser);
				} else {
					await userService.reactivateAccount(initialUser.id);
				}
				setUser({ ...user, is_active: true });
			}
			
			// Notify parent component of status change
			onUserStatusChange?.(initialUser.id, newActiveStatus);
		} catch (error) {
			console.error('Error toggling account status:', error);
		} finally {
			setIsTogglingStatus(false);
		}
	};

	const handleRemoveCourse = (courseId: string | number, index: number) => {
		const courseName = getCourseNameById(courseId);
		setConfirmRemove({
			isOpen: true,
			courseId,
			courseName,
			index,
		});
	};

	const confirmRemoveCourse = () => {
		const newCourses = user.current_courses?.filter((_, i) => i !== confirmRemove.index) || [];
		setUser({ ...user, current_courses: newCourses });
		setConfirmRemove({
			isOpen: false,
			courseId: '',
			courseName: '',
			index: -1,
		});
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		const userToSave: any = {
			id: user.id || `user-${Date.now()}`,
			name: user.name || '',
			email: user.email || '',
			username: user.username || '',
			avatar: user.avatar || '',
			city: user.city || '',
			country: user.country || '',
			martial_art: user.martial_art || '',
			experience: user.experience || 0,
			is_admin: user.is_admin || false,
			current_courses: user.current_courses || [],
			privacy: user.privacy || {
				profile: 'public',
				progress: 'public',
				courses: 'public',
			},
		};

		// Include password if provided
		if (password) {
			userToSave.password = password;
		}

		onSave(userToSave);
	};

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
			<div className='bg-white rounded-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto'>
				<div className='flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white z-10'>
					<h2 className='text-lg font-semibold'>
						{initialUser ? 'Edit User' : 'Create New User'}
					</h2>
					<button
						onClick={onClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
					>
						<X className='w-5 h-5' />
					</button>
				</div>

				<form onSubmit={handleSubmit} className='p-4 space-y-4'>
					{/* Avatar Upload */}
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Profile Picture
						</label>
						<div className='flex items-center gap-4'>
							<div className='relative inline-block'>
								{user.avatar && !isUploadingImage ? (
									<img
										src={user.avatar}
										alt='Profile'
										className='w-24 h-24 rounded-full object-cover border border-gray-300'
									/>
								) : isUploadingImage ? (
									<div className='w-24 h-24 rounded-full bg-gray-100 border border-gray-300 flex items-center justify-center'>
										<div className='text-sm text-gray-500'>Uploading...</div>
									</div>
								) : (
									<div className='w-24 h-24 rounded-full bg-gray-100 border border-gray-300 flex items-center justify-center'>
										<div className='text-sm text-gray-500'>No image</div>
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
									disabled={isUploadingImage}
								/>
							</div>
							
							{/* Account Status Toggle - Only show for existing users */}
							{initialUser && (
								<button
									type='button'
									onClick={handleToggleAccountStatus}
									disabled={isTogglingStatus}
									className={`p-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
										user.is_active !== false
											? 'bg-red-100 text-red-600 hover:bg-red-200'
											: 'bg-green-100 text-green-600 hover:bg-green-200'
									}`}
									title={user.is_active !== false ? 'Deactivate Account' : 'Reactivate Account'}
								>
									{isTogglingStatus ? (
										<div className='w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin'></div>
									) : user.is_active !== false ? (
										<UserX className='w-5 h-5' />
									) : (
										<UserPlus className='w-5 h-5' />
									)}
								</button>
							)}
						</div>
					</div>

					{/* Feedback license: attribution line and publication flag */}
					{initialUser?.id && !Number.isNaN(Number(initialUser.id)) && (
						<AttributionPanel userId={Number(initialUser.id)} />
					)}

					{/* Basic Information */}
					<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Full Name
							</label>
							<input
								type='text'
								value={user.name}
								onChange={(e) => setUser({ ...user, name: e.target.value })}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='Enter full name'
								required
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Username
							</label>
							<input
								type='text'
								value={user.username}
								onChange={(e) => setUser({ ...user, username: e.target.value })}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='Enter username'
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
							value={user.email}
							onChange={(e) => setUser({ ...user, email: e.target.value })}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
							placeholder='Enter email address'
							required
						/>
					</div>

					{/* Password field */}
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Password {initialUser ? '(Leave blank to keep current password)' : '(Required for new user)'}
						</label>
						<PasswordInput
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
							placeholder='Enter password'
							required={!initialUser}
						/>
					</div>

					{/* Location Information */}
					<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								City
							</label>
							<input
								type='text'
								value={user.city}
								onChange={(e) => setUser({ ...user, city: e.target.value })}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='Enter city'
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Country
							</label>
							<input
								type='text'
								value={user.country}
								onChange={(e) => setUser({ ...user, country: e.target.value })}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='Enter country'
							/>
						</div>
					</div>

					{/* Martial Arts Information */}
					<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Martial Art
							</label>
							<input
								type='text'
								value={user.martial_art}
								onChange={(e) => setUser({ ...user, martial_art: e.target.value })}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='e.g., Wing Chun, Tai Chi'
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Experience (Years)
							</label>
							<input
								type='number'
								min='0'
								value={user.experience}
								onChange={(e) => setUser({ ...user, experience: parseInt(e.target.value) || 0 })}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
							/>
						</div>
					</div>

					{/* Admin Status */}
					<div className='flex items-center gap-2'>
						<input
							type='checkbox'
							id='is_admin'
							checked={user.is_admin}
							onChange={(e) => setUser({ ...user, is_admin: e.target.checked })}
							className='rounded text-red-500 focus:ring-red-500'
						/>
						<label htmlFor='is_admin' className='text-sm font-medium text-gray-700'>
							Administrator
						</label>
					</div>

					{/* Privacy Settings */}
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-2'>
							Privacy Settings
						</label>
						<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
							<div>
								<label className='block text-xs text-gray-600 mb-1'>Profile</label>
								<select
									value={user.privacy?.profile}
									onChange={(e) => setUser({
										...user,
										privacy: { ...user.privacy!, profile: e.target.value }
									})}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								>
									<option value='public'>Public</option>
									<option value='private'>Private</option>
								</select>
							</div>
							<div>
								<label className='block text-xs text-gray-600 mb-1'>Progress</label>
								<select
									value={user.privacy?.progress}
									onChange={(e) => setUser({
										...user,
										privacy: { ...user.privacy!, progress: e.target.value }
									})}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								>
									<option value='public'>Public</option>
									<option value='private'>Private</option>
								</select>
							</div>
							<div>
								<label className='block text-xs text-gray-600 mb-1'>Courses</label>
								<select
									value={user.privacy?.courses}
									onChange={(e) => setUser({
										...user,
										privacy: { ...user.privacy!, courses: e.target.value }
									})}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								>
									<option value='public'>Public</option>
									<option value='private'>Private</option>
								</select>
							</div>
						</div>
					</div>

					{/* Current Courses */}
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-2'>
							Current Courses
						</label>
						
						{/* Add Course Dropdown */}
						<div className='mb-3'>
							<select
								value=""
								onChange={(e) => {
									if (e.target.value) {
										const newCourseId = e.target.value;
										const currentCourses = user.current_courses || [];
										
										// Check if course is already enrolled
										if (!currentCourses.some(courseId => String(courseId) === String(newCourseId))) {
											setUser({
												...user,
												current_courses: [...currentCourses, newCourseId]
											});
										}
										// Reset dropdown
										e.target.value = "";
									}
								}}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
							>
								<option value="">+ Add Course</option>
								{courses
									.filter(course => !(user.current_courses || []).some(courseId => String(courseId) === String(course.id)))
									.map(course => (
										<option key={course.id} value={course.id}>
											{course.title}
										</option>
									))
								}
							</select>
						</div>

						{/* Current Courses List */}
						{user.current_courses && user.current_courses.length > 0 ? (
							<div className='space-y-2'>
								{user.current_courses.map((courseId, index) => (
									<div key={index} className='flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg'>
										<span className='text-sm'>{getCourseNameById(courseId)}</span>
										<div className='flex items-center gap-2'>
											<span className='text-xs text-gray-500'>ID: {courseId}</span>
											<button
												type='button'
												onClick={() => handleRemoveCourse(courseId, index)}
												className='text-red-500 hover:text-red-700 text-sm font-medium'
											>
												Remove
											</button>
										</div>
									</div>
								))}
							</div>
						) : (
							<div className='text-center py-4 text-gray-500 bg-gray-50 rounded-lg'>
								<p className='text-sm'>No courses enrolled</p>
							</div>
						)}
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
							{initialUser ? 'Save Changes' : 'Create User'}
						</button>
					</div>
				</form>
			</div>

			{/* Confirm Remove Course Dialog */}
			<ConfirmDialog
				isOpen={confirmRemove.isOpen}
				title="Remove Course"
				message={`Are you sure you want to remove "${confirmRemove.courseName}" from this user's enrolled courses?`}
				confirmText="Remove"
				cancelText="Cancel"
				onConfirm={confirmRemoveCourse}
				onCancel={() => setConfirmRemove({
					isOpen: false,
					courseId: '',
					courseName: '',
					index: -1,
				})}
				variant="danger"
			/>
		</div>
	);
};

export default UserEditor;