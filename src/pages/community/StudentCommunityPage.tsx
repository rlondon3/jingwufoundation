import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import StudentList from '../../components/community/StudentList';
import { userService } from '../../services/userService';
import courseService from '../../services/courseService';

const StudentCommunityPage = () => {
	const [users, setUsers] = useState<any[]>([]);
	const [adminUsers, setAdminUsers] = useState<any[]>([]);
	const [courses, setCourses] = useState<any[]>([]);
	const [enrollments, setEnrollments] = useState<any[]>([]);
	const [currentUser, setCurrentUser] = useState<any>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const currentUserId = localStorage.getItem('userId');

	useEffect(() => {
		const fetchData = async () => {
			try {
				setLoading(true);

				// Fetch all users, courses, and enrollments
				const [usersResponse, coursesResponse, enrollmentsResponse] =
					await Promise.all([
						userService.getAllUsers(),
						courseService.getAllCourses(),
						courseService.getAllEnrollments(),
					]);

				// Get current user details
				const currentUserData = await userService.getUserProfile(
					currentUserId!
				);
				const currentUserWithCourses = currentUserData.user || currentUserData;

				// Filter out admin users and current user to show only fellow students
				const allUsers = usersResponse.users || usersResponse || [];
				const fellowStudents = allUsers.filter(
					(user: any) => !user.is_admin && user.id.toString() !== currentUserId
				);

				// Get admin users (instructors) for the top of the page
				const adminUsers = allUsers.filter(
					(user: any) => user.is_admin && user.id.toString() !== currentUserId
				);

				// Get detailed profiles for admin users (instructors)
				const adminsWithDetails = await Promise.all(
					adminUsers.map(async (user: any) => {
						try {
							const profileResponse = await userService.getUserProfile(user.id);
							const userProfile = profileResponse.user || profileResponse;

							// Ensure privacy object exists - always set admin profiles to public
							const privacy = {
								profile: 'public',
								progress: 'public',
								courses: 'public',
							};

							return {
								...user,
								...userProfile,
								privacy,
								role: 'admin',
								current_courses: (userProfile as any).current_courses || [],
								enrolledCoursesDetails: [],
							};
						} catch (error) {
							console.error(
								`Error fetching details for admin user ${user.id}:`,
								error
							);
							return {
								...user,
								privacy: {
									profile: 'public',
									progress: 'public',
									courses: 'public',
								},
								role: 'admin',
								current_courses: [],
								enrolledCoursesDetails: [],
							};
						}
					})
				);

				// Get detailed profiles for each fellow student
				const studentsWithDetails = await Promise.all(
					fellowStudents.map(async (user: any) => {
						try {
							const profileResponse = await userService.getUserProfile(user.id);

							let coursesResponse;
							try {
								coursesResponse = await userService.getUserCourses(user.id);
							} catch (coursesError) {
								coursesResponse = { courses: [] };
							}

							const userProfile = (profileResponse.user ||
								profileResponse) as (typeof profileResponse)['user'] & {
								privacy_profile?: string;
								privacy_progress?: string;
								privacy_courses?: string;
							};

							// Ensure privacy object exists - check both formats
							const privacy = (userProfile as any).privacy || {
								profile: userProfile.privacy_profile || 'public',
								progress: userProfile.privacy_progress || 'public',
								courses: userProfile.privacy_courses || 'public',
							};

							return {
								...user,
								...userProfile,
								privacy,
								current_courses: (userProfile as any).current_courses || [],
								enrolledCoursesDetails: coursesResponse || [],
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
								current_courses: [],
								enrolledCoursesDetails: [],
							};
						}
					})
				);

				setUsers(studentsWithDetails);
				setAdminUsers(adminsWithDetails);
				setCourses(coursesResponse);
				setEnrollments(enrollmentsResponse);
				setCurrentUser(currentUserWithCourses);
			} catch (error) {
				console.error('Error fetching community data:', error);
				setError('Failed to load community data');
			} finally {
				setLoading(false);
			}
		};

		if (currentUserId) {
			fetchData();
		}
	}, [currentUserId]);

	if (loading) {
		return (
			<div className='p-6'>
				<div className='max-w-6xl mx-auto'>
					<div className='flex items-center justify-center h-64'>
						<div className='text-lg'>Loading community...</div>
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

	if (!currentUser) {
		return (
			<div className='p-6'>
				<div className='max-w-6xl mx-auto'>
					<div className='flex items-center justify-center h-64'>
						<div className='text-lg text-red-600'>
							Unable to load current user data
						</div>
					</div>
				</div>
			</div>
		);
	}

	// Get courses where current user is enrolled using enrollments endpoint
	const currentUserEnrollments = enrollments.filter(
		(enrollment) => String(enrollment.user_id) === String(currentUserId)
	);

	// Create students by course using enrollments data
	const studentsByCourse = currentUserEnrollments
		.map((userEnrollment) => {
			const course = courses.find(
				(c) => String(c.id) === String(userEnrollment.course_id)
			);
			if (!course) return null;

			// Find all other students enrolled in this course (exclude current user)
			const courseEnrollments = enrollments.filter(
				(enrollment) =>
					String(enrollment.course_id) === String(course.id) &&
					String(enrollment.user_id) !== String(currentUserId)
			);

			// Get user details for enrolled students from the detailed users array and filter by privacy settings
			const fellowStudents = courseEnrollments
				.map((enrollment) => {
					return users.find(
						(user) => String(user.id) === String(enrollment.user_id)
					);
				})
				.filter(Boolean) // Remove any undefined entries
				.filter((student) => {
					// Only include students with public profiles
					const isPublic = student.privacy?.profile === 'public';

					return isPublic;
				}); // Only include students with public profiles

			return {
				courseId: course.id,
				courseName: course.title,
				students: fellowStudents,
			};
		})
		.filter((course): course is NonNullable<typeof course> => Boolean(course))
		.filter((course) => course.students.length > 0); // Remove null entries and courses with no students

	const container = {
		hidden: { opacity: 0 },
		show: {
			opacity: 1,
			transition: {
				staggerChildren: 0.2,
			},
		},
	};

	const item = {
		hidden: { opacity: 0, y: 20 },
		show: { opacity: 1, y: 0 },
	};

	return (
		<div className='p-6'>
			<div className='max-w-6xl mx-auto'>
				<motion.h1
					className='text-2xl font-bold mb-8'
					initial={{ opacity: 0, y: -20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
				>
					My Learning Community
				</motion.h1>

				<motion.div
					className='space-y-8'
					variants={container}
					initial='hidden'
					animate='show'
				>
					{/* Admin/Instructor Section */}
					{adminUsers.length > 0 && (
						<motion.div
							variants={item}
							transition={{ delay: 0 }}
						>
							<motion.h2
								className='text-xl font-semibold mb-4'
								initial={{ opacity: 0, x: -20 }}
								animate={{ opacity: 1, x: 0 }}
								transition={{ delay: 0.2 }}
							>
								Course Instructors
							</motion.h2>
							<StudentList
								students={adminUsers}
								isAdminView={false}
								currentUserId={currentUser.id?.toString() || ''}
							/>
						</motion.div>
					)}

					{/* Fellow Students by Course */}
					{studentsByCourse.filter(course => course.students.length > 0).length > 0 ? (
						studentsByCourse
							.filter(course => course.students.length > 0)
							.map((course, index) => (
								<motion.div
									key={course.courseId}
									variants={item}
									transition={{ delay: (index + 1) * 0.1 }}
								>
									<motion.h2
										className='text-xl font-semibold mb-4'
										initial={{ opacity: 0, x: -20 }}
										animate={{ opacity: 1, x: 0 }}
										transition={{ delay: 0.3 + (index + 1) * 0.1 }}
									>
										{course.courseName} - Fellow Public Students
									</motion.h2>
									<StudentList
										students={course.students}
										isAdminView={false}
										currentUserId={currentUser.id?.toString() || ''}
									/>
								</motion.div>
							))
					) : (
						<motion.div
							className='text-center py-16'
							variants={item}
						>
							<motion.p
								className='text-gray-500 text-lg'
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ delay: 0.2 }}
							>
								No fellow students found in your courses
							</motion.p>
						</motion.div>
					)}
				</motion.div>
			</div>
		</div>
	);
};

export default StudentCommunityPage;
