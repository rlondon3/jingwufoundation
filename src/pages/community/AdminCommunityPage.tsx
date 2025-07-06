import React, { useState, useEffect } from 'react';
import StudentList from '../../components/community/StudentList';
import UserEditor from '../../components/admin/UserEditor';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Alert from '../../components/ui/Alert';
import { userService } from '../../services/userService';
import courseService from '../../services/courseService';

const AdminCommunityPage = () => {
	const [users, setUsers] = useState<any[]>([]);
	const [courses, setCourses] = useState<any[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const currentUserId = localStorage.getItem('userId');
	const [editingUser, setEditingUser] = useState<any | null>(null);
	const [showUserModal, setShowUserModal] = useState(false);
	const [confirmDialog, setConfirmDialog] = useState({
		isOpen: false,
		user: null as any | null,
	});
	const [alert, setAlert] = useState({
		isOpen: false,
		type: 'info' as 'success' | 'error' | 'warning' | 'info',
		title: '',
		message: '',
	});

	useEffect(() => {
		const fetchData = async () => {
			try {
				setLoading(true);

				// Fetch all users and courses in parallel
				const [usersResponse, coursesResponse] = await Promise.all([
					userService.getAllUsers(),
					courseService.getAllCourses(),
				]);

				console.log('Users response:', usersResponse);
				console.log('Current user ID:', currentUserId);

				// Filter out admin users to show only regular users
				const allUsers = usersResponse.users || usersResponse || [];
				console.log('All users:', allUsers);

				const nonAdminUsers = allUsers.filter((user: any) => {
					console.log(
						`User ${user.id}: is_admin=${user.is_admin}, currentUserId=${currentUserId}`
					);
					return !user.is_admin && user.id.toString() !== currentUserId;
				});

				console.log('Non-admin users:', nonAdminUsers);

				// Get detailed user profiles for each user
				const usersWithDetails = await Promise.all(
					nonAdminUsers.map(async (user: any) => {
						try {
							const profileResponse = await userService.getUserProfile(user.id);
							const coursesResponse = await userService.getUserCourses(user.id);

							const userProfile = profileResponse.user || profileResponse;

							// Ensure privacy object exists with fallback values
							const privacy = (userProfile as any).privacy || {
								profile: (userProfile as any).profile || 'public',
								progress: (userProfile as any).progress || 'public',
								courses: (userProfile as any).courses || 'public',
							};

							return {
								...user,
								...userProfile,
								privacy,
								enrolledCoursesDetails: coursesResponse.courses || [],
							};
						} catch (error) {
							console.error(
								`Error fetching details for user ${user.id}:`,
								error
							);
							return {
								...user,
								privacy: {
									profile: 'public',
									progress: 'public',
									courses: 'public',
								},
								enrolledCoursesDetails: [],
							};
						}
					})
				);

				setUsers(usersWithDetails);
				setCourses(coursesResponse);
			} catch (error) {
				console.error('Error fetching community data:', error);
				setError('Failed to load community data');
			} finally {
				setLoading(false);
			}
		};

		fetchData();
	}, [currentUserId]);

	const handleEditUser = (user: any) => {
		setEditingUser(user);
		setShowUserModal(true);
	};

	const handleDeleteUser = (user: any) => {
		setConfirmDialog({
			isOpen: true,
			user: user,
		});
	};

	const confirmDeleteUser = async () => {
		if (!confirmDialog.user) return;

		try {
			await userService.deleteUser(confirmDialog.user.id);
			setUsers(users.filter((u) => u.id !== confirmDialog.user.id));
			setAlert({
				isOpen: true,
				type: 'success',
				title: 'User Deleted',
				message: `"${confirmDialog.user.name}" has been successfully deleted.`,
			});
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);
		} catch (error) {
			console.error('Error deleting user:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Delete Failed',
				message: 'Failed to delete user. Please try again.',
			});
		} finally {
			setConfirmDialog({ isOpen: false, user: null });
		}
	};

	const handleSaveUser = async (updatedUser: any) => {
		try {
			// Find the original user to compare courses
			const originalUser = users.find(u => u.id === updatedUser.id);
			const originalCourses = originalUser?.current_courses || [];
			const newCourses = updatedUser.current_courses || [];

			// Update the user first
			await userService.updateUser(updatedUser.id, updatedUser);

			// Find newly added and removed courses
			const addedCourses = newCourses.filter(courseId => !originalCourses.includes(courseId));
			const removedCourses = originalCourses.filter(courseId => !newCourses.includes(courseId));
			
			console.log('DEBUG: Original courses:', originalCourses);
			console.log('DEBUG: New courses:', newCourses);
			console.log('DEBUG: Added courses:', addedCourses);
			console.log('DEBUG: Removed courses:', removedCourses);
			
			// Create enrollments for newly added courses
			for (const courseId of addedCourses) {
				try {
					console.log(`DEBUG: Attempting to enroll user ${updatedUser.id} in course ${courseId}`);
					const result = await courseService.enrollInCourse(updatedUser.id.toString(), courseId.toString());
					console.log(`DEBUG: Enrollment successful for user ${updatedUser.id} in course ${courseId}:`, result);
				} catch (enrollError) {
					console.error(`DEBUG: Failed to enroll user ${updatedUser.id} in course ${courseId}:`, enrollError);
					// Continue with other enrollments even if one fails
				}
			}

			// Remove enrollments for removed courses
			for (const courseId of removedCourses) {
				try {
					console.log(`DEBUG: Attempting to unenroll user ${updatedUser.id} from course ${courseId}`);
					const result = await courseService.unenrollFromCourse(updatedUser.id.toString(), courseId.toString());
					console.log(`DEBUG: Unenrollment successful for user ${updatedUser.id} from course ${courseId}:`, result);
				} catch (unenrollError) {
					console.error(`DEBUG: Failed to unenroll user ${updatedUser.id} from course ${courseId}:`, unenrollError);
					// Continue with other unenrollments even if one fails
				}
			}

			// Update the user in the local state
			setUsers(
				users.map((u) =>
					u.id === updatedUser.id ? { ...u, ...updatedUser } : u
				)
			);

			setAlert({
				isOpen: true,
				type: 'success',
				title: 'User Updated',
				message: `"${updatedUser.name}" has been successfully updated.${addedCourses.length > 0 ? ` Enrolled in ${addedCourses.length} new course(s).` : ''}`,
			});
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);
		} catch (error) {
			console.error('Error updating user:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Update Failed',
				message: 'Failed to update user. Please try again.',
			});
		} finally {
			setShowUserModal(false);
			setEditingUser(null);
		}
	};

	if (loading) {
		return (
			<div className='p-6'>
				<div className='max-w-6xl mx-auto'>
					<div className='flex items-center justify-center h-64'>
						<div className='text-lg'>Loading community data...</div>
					</div>
				</div>
			</div>
		);
	}

	if (error) {
		return (
			<div className='p-6'>
				<div className='max-w-6xl mx-auto'>
					<div className='flex items-center justify-center h-64'>
						<div className='text-lg text-red-600'>{error}</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className='p-6'>
			<div className='max-w-6xl mx-auto'>
				<div className='flex items-center justify-between mb-8'>
					<h1 className='text-2xl font-bold'>Community Management</h1>
				</div>

				<div className='grid grid-cols-1 gap-6'>
					<StudentList
						students={users}
						isAdminView={true}
						currentUserId={currentUserId || ''}
						onEditUser={handleEditUser}
						onDeleteUser={handleDeleteUser}
					/>
				</div>

				{/* User Editor Modal */}
				{showUserModal && (
					<UserEditor
						user={editingUser}
						courses={courses}
						onSave={handleSaveUser}
						onClose={() => {
							setShowUserModal(false);
							setEditingUser(null);
						}}
					/>
				)}

				{/* Confirm Dialog */}
				<ConfirmDialog
					isOpen={confirmDialog.isOpen}
					title='Delete User'
					message={`Are you sure you want to delete "${confirmDialog.user?.name}"? This action cannot be undone.`}
					confirmText='Delete'
					cancelText='Cancel'
					variant='danger'
					onConfirm={confirmDeleteUser}
					onCancel={() => setConfirmDialog({ isOpen: false, user: null })}
				/>

				{/* Alert */}
				{alert.isOpen && (
					<div className='fixed top-4 right-4 z-50 max-w-md'>
						<Alert
							type={alert.type}
							title={alert.title}
							message={alert.message}
							onClose={() => setAlert({ ...alert, isOpen: false })}
						/>
					</div>
				)}
			</div>
		</div>
	);
};

export default AdminCommunityPage;
