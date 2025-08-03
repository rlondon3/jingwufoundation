import { Star, X, Eye, Play } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useReviews } from '../../contexts/ReviewContext';
import ratingService from '../../services/ratingService';
import type { Course } from '../../types';
import type { Review } from '../../services/ratingService';

interface CourseProgressViewProps {
	course: Course;
	onClose: () => void;
}

const CourseProgressView = ({ course, onClose }: CourseProgressViewProps) => {
	const { fetchCourseReviews, reviews } = useReviews();
	const [studentRatings, setStudentRatings] = useState<{ [userId: number]: Review | null }>({});
	const [showDetailsModal, setShowDetailsModal] = useState(false);
	const [selectedStudent, setSelectedStudent] = useState<any>(null);

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleString();
	};

	// Fetch student ratings on mount
	useEffect(() => {
		const fetchStudentRatings = async () => {
			if (!course.enrollmentData) return;

			const ratingsPromises = course.enrollmentData.map(async (enrollment: any) => {
				try {
					const review = await ratingService.getUserCourseReview(
						enrollment.user_id,
						parseInt(course.id)
					);
					return { userId: enrollment.user_id, review };
				} catch (error) {
					console.error(`Failed to fetch rating for user ${enrollment.user_id}:`, error);
					return { userId: enrollment.user_id, review: null };
				}
			});

			const ratingsResults = await Promise.all(ratingsPromises);
			const ratingsMap: { [userId: number]: Review | null } = {};
			ratingsResults.forEach(({ userId, review }) => {
				ratingsMap[userId] = review;
			});
			setStudentRatings(ratingsMap);
		};

		fetchStudentRatings();
	}, [course.id, course.enrollmentData]);

	const getStudentProgress = (course: Course) => {
		// Use the enrollment data from the course
		const enrolledStudents = course.enrollmentData || [];

		return enrolledStudents.map((enrollment: any) => {
			// Get review from context cache or local state
			const userReview = studentRatings[enrollment.user_id] || 
				(reviews[course.id] && reviews[course.id].find(review => review.user_id === enrollment.user_id));
			
			return {
				student: {
					id: enrollment.user_id,
					name: enrollment.user_name || 'Unknown User',
					email: enrollment.email || '',
					avatar: enrollment.user_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(enrollment.user_name || 'User')}&background=random&size=64`
				},
				progress: enrollment.progress || 0,
				lastModule: 'N/A',
				lastLogin: enrollment.start_date 
					? formatDate(enrollment.start_date)
					: 'Never',
				rating: userReview?.rating || 0,
				review: userReview,
				enrollment: enrollment,
			};
		});
	};

	const studentProgress = getStudentProgress(course);

	const handleViewDetails = (studentData: any) => {
		setSelectedStudent(studentData);
		setShowDetailsModal(true);
	};

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-6'>
			<div className='bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
				<div className='sticky top-0 bg-white p-4 border-b border-gray-200 flex items-center justify-between'>
					<div>
						<h2 className='text-xl font-semibold'>{course.title}</h2>
						<p className='text-sm text-gray-500'>Student Progress Overview</p>
					</div>
					<div className='flex items-center gap-2'>
						<a
							href={`/app/course/${course.id}`}
							className='flex items-center gap-2 px-3 py-1.5 bg-secondary-500 text-white rounded-md hover:bg-secondary-600 transition-colors text-sm font-medium'
						>
							<Play className='w-4 h-4' />
							Preview Course
						</a>
						<button
							onClick={onClose}
							className='text-gray-400 hover:text-gray-600 transition-colors'
						>
							<X className='w-6 h-6' />
						</button>
					</div>
				</div>

				<div className='p-4'>
					<div className='overflow-x-auto'>
						<table className='w-full'>
							<thead>
								<tr className='text-left text-sm text-gray-500 border-b border-gray-200'>
									<th className='pb-2'>Student</th>
									<th className='pb-2'>Last Module</th>
									<th className='pb-2'>Last Login</th>
									<th className='pb-2'>Rating</th>
									<th className='pb-2'>Progress</th>
									<th className='pb-2'>Actions</th>
								</tr>
							</thead>
							<tbody className='divide-y divide-gray-100'>
								{studentProgress.map((studentData) => {
									const { student, lastModule, lastLogin, rating, progress } = studentData;
									return (
										<tr
											key={student?.id}
											className='text-sm'
										>
											<td className='py-3'>
												<div className='flex items-center gap-2'>
													<img
														src={student?.avatar}
														alt={student?.name}
														className='w-8 h-8 rounded-full object-cover'
													/>
													<div>
														<p className='font-medium'>{student?.name}</p>
														<p className='text-gray-500'>{student?.email}</p>
													</div>
												</div>
											</td>
											<td className='py-3'>{lastModule}</td>
											<td className='py-3'>{lastLogin}</td>
											<td className='py-3'>
												<div className='flex items-center gap-1'>
													<Star className='w-4 h-4 text-yellow-400 fill-current' />
													<span>{rating}</span>
												</div>
											</td>
											<td className='py-3'>
												<div className='flex items-center'>
													<div className='w-16 bg-gray-200 rounded-full h-2 mr-2'>
														<div 
															className='bg-secondary-500 h-2 rounded-full'
															style={{ width: `${Math.min(progress, 100)}%` }}
														></div>
													</div>
													<span className='text-sm font-medium'>{progress}%</span>
												</div>
											</td>
											<td className='py-3'>
												<button
													onClick={() => handleViewDetails(studentData)}
													className='flex items-center gap-1 px-2 py-1 text-xs bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors'
												>
													<Eye className='w-3 h-3' />
													Details
												</button>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				</div>
			</div>

			{/* Student Details Modal */}
			{showDetailsModal && selectedStudent && (
				<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-60 p-6'>
					<div className='bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto'>
						<div className='sticky top-0 bg-white p-4 border-b border-gray-200 flex items-center justify-between'>
							<h3 className='text-lg font-semibold'>Student Details</h3>
							<button
								onClick={() => setShowDetailsModal(false)}
								className='text-gray-400 hover:text-gray-600 transition-colors'
							>
								<X className='w-5 h-5' />
							</button>
						</div>

						<div className='p-6 space-y-6'>
							{/* Student Info */}
							<div className='flex items-center gap-4'>
								<img
									src={selectedStudent.student.avatar}
									alt={selectedStudent.student.name}
									className='w-16 h-16 rounded-full object-cover'
								/>
								<div>
									<h4 className='text-lg font-medium'>{selectedStudent.student.name}</h4>
									<p className='text-gray-600'>{selectedStudent.student.email}</p>
								</div>
							</div>

							{/* Progress Info */}
							<div className='grid grid-cols-2 gap-4'>
								<div className='p-4 bg-gray-50 rounded-lg'>
									<h5 className='font-medium text-gray-700 mb-1'>Course Progress</h5>
									<div className='flex items-center gap-2'>
										<div className='flex-1 bg-gray-200 rounded-full h-2'>
											<div 
												className='bg-secondary-500 h-2 rounded-full'
												style={{ width: `${Math.min(selectedStudent.progress, 100)}%` }}
											></div>
										</div>
										<span className='text-sm font-medium'>{selectedStudent.progress}%</span>
									</div>
								</div>
								<div className='p-4 bg-gray-50 rounded-lg'>
									<h5 className='font-medium text-gray-700 mb-1'>Last Login</h5>
									<p className='text-sm'>{selectedStudent.lastLogin}</p>
								</div>
							</div>

							{/* Rating & Review */}
							<div className='p-4 border border-gray-200 rounded-lg'>
								<h5 className='font-medium text-gray-700 mb-3'>Course Rating & Review</h5>
								
								{selectedStudent.review ? (
									<div className='space-y-3'>
										<div className='flex items-center gap-2'>
											<div className='flex items-center gap-1'>
												{[1, 2, 3, 4, 5].map((star) => (
													<Star
														key={star}
														className={`w-4 h-4 ${
															star <= selectedStudent.review.rating
																? 'text-yellow-400 fill-current'
																: 'text-gray-300'
														}`}
													/>
												))}
											</div>
											<span className='font-medium'>{selectedStudent.review.rating}/5</span>
											<span className='text-sm text-gray-500'>
												• {new Date(selectedStudent.review.created_at).toLocaleDateString()}
											</span>
										</div>
										
										{selectedStudent.review.review_text && (
											<div>
												<h6 className='font-medium text-gray-700 mb-2'>Review Feedback:</h6>
												<div className='p-3 bg-gray-50 rounded border-l-4 border-secondary-500'>
													<p className='text-gray-700'>{selectedStudent.review.review_text}</p>
												</div>
												<div className='mt-2 text-sm text-gray-600'>
													<span>👍 {selectedStudent.review.helpful_count || 0} people found this helpful</span>
												</div>
											</div>
										)}

										<div className='flex items-center gap-2'>
											{selectedStudent.review.is_verified && (
												<span className='inline-flex items-center px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full'>
													Verified Purchase
												</span>
											)}
										</div>
									</div>
								) : (
									<div className='text-center py-4 text-gray-500'>
										<Star className='w-8 h-8 text-gray-300 mx-auto mb-2' />
										<p>Student hasn't rated this course yet</p>
									</div>
								)}
							</div>

							{/* Enrollment Info */}
							<div className='p-4 bg-gray-50 rounded-lg'>
								<h5 className='font-medium text-gray-700 mb-2'>Enrollment Information</h5>
								<div className='text-sm space-y-1'>
									<p><span className='font-medium'>Enrolled:</span> {selectedStudent.enrollment.start_date ? formatDate(selectedStudent.enrollment.start_date) : 'N/A'}</p>
									<p><span className='font-medium'>Status:</span> Active</p>
								</div>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default CourseProgressView;
