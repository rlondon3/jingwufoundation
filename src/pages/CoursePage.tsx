import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Clock, Users, Star, CheckCircle, Play } from 'lucide-react';
import courseService from '../services/courseService';
import stripeService from '../services/stripeService';
import { useAuth } from '../contexts/AuthContext';
import { useReviews } from '../contexts/ReviewContext';
import { useToast } from '../contexts/ToastContext';
import LessonViewer from '../components/course/LessonViewer';
import StarRating from '../components/ui/StarRating';
import LeaveReviewModal from '../components/reviews/LeaveReviewModal';
import AiSifu from '../components/ai/AiSifu';
import { CourseDescription } from '../components/admin/CourseEditor';
import type { Lesson } from '../types';
import type { RatingSummary } from '../services/ratingService';
import logo from '../assets/logo.png';

const CoursePage = () => {
	const { courseId } = useParams();
	const [searchParams, setSearchParams] = useSearchParams();
	const navigate = useNavigate();
	const { user, refreshUserData } = useAuth();
	const { showToast } = useToast();
	const {
		fetchCourseReviews,
		fetchCourseRatingSummary,
		createReview,
		updateReview,
	} = useReviews();
	const [course, setCourse] = useState<any>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
	const [allLessons, setAllLessons] = useState<Lesson[]>([]);
	const [isEnrolled, setIsEnrolled] = useState<boolean>(false);
	const [checkingEnrollment, setCheckingEnrollment] = useState<boolean>(true);
	const [userRating, setUserRating] = useState<number>(0);
	const [overallRating, setOverallRating] = useState<RatingSummary | null>(
		null
	);
	const [hasUserReviewed, setHasUserReviewed] = useState<boolean>(false);
	const [showReviewModal, setShowReviewModal] = useState<boolean>(false);
	const [userReviewText, setUserReviewText] = useState<string>('');

	// Fetch course data from API
	useEffect(() => {
		fetchCourse();
	}, [courseId, user?.id]);


	// Fetch rating data using ReviewContext
	const fetchRatingData = async () => {
		if (!courseId) return;

		try {
			// Get overall course rating summary
			const ratingSummary = await fetchCourseRatingSummary(parseInt(courseId));
			setOverallRating(ratingSummary);

			// Get user's specific rating if logged in
			if (user?.id) {
				const reviews = await fetchCourseReviews(parseInt(courseId));
				const userReview = reviews.find((review) => review.user_id === user.id);
				if (userReview) {
					setUserRating(userReview.rating);
					setUserReviewText(userReview.review_text || '');
					setHasUserReviewed(true);
				} else {
					setUserRating(0);
					setUserReviewText('');
					setHasUserReviewed(false);
				}
			}
		} catch (error) {
			console.error('Error fetching rating data:', error);
			// Don't set error state for rating data, just log it
		}
	};

	// Handle user rating change using ReviewContext
	const handleRatingChange = async (newRating: number) => {
		if (!user?.id || !courseId || !isEnrolled) return;

		try {
			if (hasUserReviewed) {
				// Update existing review - need to find the review ID first
				const reviews = await fetchCourseReviews(parseInt(courseId));
				const userReview = reviews.find((review) => review.user_id === user.id);
				if (userReview) {
					await updateReview(userReview.id, {
						rating: newRating,
						review_text: userReview.review_text,
						is_published: userReview.is_published,
					});
				}
			} else {
				// Create new review using context
				await createReview({
					course_id: parseInt(courseId),
					rating: newRating,
					is_published: true,
				});
				setHasUserReviewed(true);
			}

			setUserRating(newRating);
			// Data will be automatically updated in context
			await fetchRatingData();
		} catch (error) {
			console.error('Error updating rating:', error);
			showToast('Failed to update rating. Please try again.', 'error');
		}
	};

	// Handle review modal submission using ReviewContext
	const handleReviewSubmit = async (rating: number, reviewText: string) => {
		if (!user?.id || !courseId) return;

		try {
			if (hasUserReviewed) {
				// Update existing review - need to find the review ID first
				const reviews = await fetchCourseReviews(parseInt(courseId));
				const userReview = reviews.find((review) => review.user_id === user.id);
				if (userReview) {
					await updateReview(userReview.id, {
						rating: rating,
						review_text: reviewText,
						is_published: userReview.is_published,
					});
				}
			} else {
				// Create new review using context
				await createReview({
					course_id: parseInt(courseId),
					rating: rating,
					review_text: reviewText,
					is_published: true,
				});
				setHasUserReviewed(true);
			}

			setUserRating(rating);
			setUserReviewText(reviewText);
			// Data will be automatically updated in context
			await fetchRatingData();
		} catch (error) {
			console.error('Error submitting review:', error);
			throw error; // Re-throw to let the modal handle the error
		}
	};

	const fetchCourse = async () => {
		try {
			setLoading(true);

			// Get the course details
			const courseData = await courseService.getCourse(courseId!);

			// We'll check access after enrollment check - need to get enrollment status first

			// Get enrollment data using the dedicated enrollments endpoint
			try {
				const allEnrollments = await courseService.getAllEnrollments();
				// Filter enrollments for this specific course
				const courseEnrollments = allEnrollments.filter(
					(enrollment: any) => String(enrollment.course_id) === String(courseId)
				);

				// Add enrollment data to course
				courseData.enrolledStudents = courseEnrollments.length;
				courseData.enrollmentData = courseEnrollments;
			} catch (enrollmentError) {
				console.error('Error fetching enrollment data:', enrollmentError);
				courseData.enrolledStudents = 0;
				courseData.enrollmentData = [];
			}

			// Fetch user's lesson completion status if enrolled
			if (user?.id && courseId) {
				try {
					const completedLessons = await courseService.getUserLessonProgress(
						user.id.toString(),
						courseId
					);
					const completedLessonIds = new Set(
						completedLessons.map((cl) => cl.lesson_id.toString())
					);

					// Update course data with completion status
					courseData.modules = courseData.modules.map((module: any) => ({
						...module,
						lessons: module.lessons.map((lesson: any) => ({
							...lesson,
							completed: completedLessonIds.has(lesson.id.toString()),
						})),
					}));
				} catch (error) {
					console.error('Error fetching lesson progress:', error);
				}
			}

			setCourse(courseData);
			setError(null);

			// Build flattened lessons array for navigation
			if (courseData && courseData.modules) {
				const lessons: Lesson[] = [];
				courseData.modules.forEach((module: any) => {
					if (module.lessons) {
						lessons.push(...module.lessons);
					}
				});
				setAllLessons(lessons);

				// Check if there's a lesson parameter in the URL
				const lessonParam = searchParams.get('lesson');
				if (lessonParam) {
					const targetLesson = lessons.find(
						(lesson) => lesson.id === lessonParam
					);
					if (targetLesson) {
						setCurrentLesson(targetLesson);
					}
				}
			}

			// Check if current user is enrolled in this course
			let userIsEnrolled = false;
			if (user?.id && courseId) {
				try {
					setCheckingEnrollment(true);

					// Refresh user data to get latest enrollment status
					await refreshUserData();

					const enrollmentStatus = await courseService.checkUserEnrollment(
						user.id.toString(),
						courseId
					);
					setIsEnrolled(enrollmentStatus);
					userIsEnrolled = enrollmentStatus;
				} catch (enrollmentError) {
					console.error('Error checking user enrollment:', enrollmentError);
					setIsEnrolled(false);
					userIsEnrolled = false;
				} finally {
					setCheckingEnrollment(false);
				}
			}

			// Allow access to all courses - unpublished courses will show "Under Construction"

			// Fetch rating data
			await fetchRatingData();
		} catch (error) {
			console.error('Error fetching course:', error);
			setError('Failed to load course data. Please try again later.');
		} finally {
			setLoading(false);
		}
	};

	const handleLessonClick = (lesson: Lesson) => {
		setCurrentLesson(lesson);
		// Update URL with lesson parameter
		const newSearchParams = new URLSearchParams(searchParams);
		newSearchParams.set('lesson', lesson.id);
		setSearchParams(newSearchParams);
	};

	const handleLessonClose = () => {
		setCurrentLesson(null);
		// Remove lesson parameter from URL
		const newSearchParams = new URLSearchParams(searchParams);
		newSearchParams.delete('lesson');
		setSearchParams(newSearchParams);
	};

	const handleNextLesson = () => {
		if (!currentLesson) return;
		const currentIndex = allLessons.findIndex((l) => l.id === currentLesson.id);
		if (currentIndex < allLessons.length - 1) {
			const nextLesson = allLessons[currentIndex + 1];
			setCurrentLesson(nextLesson);
			// Update URL with next lesson parameter
			const newSearchParams = new URLSearchParams(searchParams);
			newSearchParams.set('lesson', nextLesson.id);
			setSearchParams(newSearchParams);
		}
	};

	const handlePreviousLesson = () => {
		if (!currentLesson) return;
		const currentIndex = allLessons.findIndex((l) => l.id === currentLesson.id);
		if (currentIndex > 0) {
			const previousLesson = allLessons[currentIndex - 1];
			setCurrentLesson(previousLesson);
			// Update URL with previous lesson parameter
			const newSearchParams = new URLSearchParams(searchParams);
			newSearchParams.set('lesson', previousLesson.id);
			setSearchParams(newSearchParams);
		}
	};


	const handleMarkComplete = async (lessonId: string) => {
		// Update local state first (for UI experience)
		let updatedCourse: any;
		setCourse((prevCourse: any) => {
			updatedCourse = {
				...prevCourse,
				modules: prevCourse.modules.map((module: any) => ({
					...module,
					lessons: module.lessons.map((lesson: any) =>
						lesson.id === lessonId ? { ...lesson, completed: true } : lesson
					),
				})),
			};
			return updatedCourse;
		});

		// Update allLessons array
		setAllLessons((prevLessons) =>
			prevLessons.map((lesson) =>
				lesson.id === lessonId ? { ...lesson, completed: true } : lesson
			)
		);

		// Update current lesson if it's the one being marked complete
		if (currentLesson && currentLesson.id === lessonId) {
			setCurrentLesson({ ...currentLesson, completed: true });
		}

		// For admin users, stop here - don't save to database
		if (isAdmin) {
			showToast('Lesson marked complete (Admin Preview - not saved)', 'info');
			return;
		}

		// For regular users, save to database
		try {
			// Call API to mark lesson complete
			await courseService.markLessonComplete(
				user?.id?.toString() || '',
				lessonId
			);

			// Calculate and update course progress
			if (updatedCourse && user?.id && courseId) {
				const totalLessons = updatedCourse.modules.reduce(
					(acc: number, module: any) =>
						acc + (module.lessons ? module.lessons.length : 0),
					0
				);
				const completedLessons = updatedCourse.modules.reduce(
					(acc: number, module: any) =>
						acc +
						(module.lessons
							? module.lessons.filter((lesson: any) => lesson.completed).length
							: 0),
					0
				);

				if (totalLessons > 0) {
					const progressPercentage = Math.round(
						(completedLessons / totalLessons) * 100
					);
					// Update course progress
					await courseService.updateCourseProgress(
						user.id.toString(),
						courseId,
						progressPercentage
					);
				}
			}
			showToast('Lesson completed successfully!', 'success');
		} catch (error) {
			console.error('Error marking lesson complete:', error);
			showToast('Failed to mark lesson as complete. Please try again.', 'error');
		}
	};

	const getCurrentLessonIndex = () => {
		if (!currentLesson) return -1;
		return allLessons.findIndex((l) => l.id === currentLesson.id);
	};

	const handleEnrollment = async () => {
		if (!user?.id || !courseId) {
			showToast('Please log in to enroll in this course.', 'error');
			return;
		}

		if (!course?.pricing?.regular) {
			showToast('Course pricing information is not available.', 'error');
			return;
		}

		try {
			// Redirect to Stripe checkout for payment
			await stripeService.purchaseCourse(
				parseInt(courseId),
				course.pricing.regular
			);
		} catch (error) {
			console.error('Error initiating course purchase:', error);
			showToast('Failed to start payment process. Please try again.', 'error');
		}
	};

	if (loading) {
		return (
			<div className='ml-0 pt-16 p-6'>
				<div className='max-w-6xl mx-auto flex justify-center items-center h-64'>
					<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500'></div>
				</div>
			</div>
		);
	}

	if (error || !course) {
		return (
			<div className='ml-0 pt-16 p-6'>
				<div className='max-w-6xl mx-auto'>
					<div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative'>
						<span className='block sm:inline'>
							{error || 'Course not found'}
						</span>
					</div>
				</div>
			</div>
		);
	}

	// Use the actual authenticated user instead of a hardcoded one
	const isCompleted = user?.completedCourses?.includes(course.id);
	const isAdmin = user?.isAdmin || false;
	const hasModules = course.modules && course.modules.length > 0;
	const totalLessons = hasModules
		? course.modules.reduce(
				(acc: number, module: any) =>
					acc + (module.lessons ? module.lessons.length : 0),
				0
		  )
		: 0;
	const completedLessons = hasModules
		? course.modules.reduce(
				(acc: number, module: any) =>
					acc +
					(module.lessons
						? module.lessons.filter((lesson: any) => lesson.completed).length
						: 0),
				0
		  )
		: 0;

	return (
		<div className='ml-0 pt-16 p-6'>
			<div className='max-w-6xl mx-auto'>
				<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
					<div className='h-64 relative'>
						<img
							src={course.thumbnail || logo}
							alt={course.title}
							className='w-full h-full object-cover'
						/>
						<div className='absolute inset-0 bg-gradient-to-t from-black/60 to-transparent' />
						<div className='absolute bottom-6 left-6 right-6 text-white'>
							<h1 className='text-3xl font-bold mb-2'>{course.title}</h1>
							<div className='flex items-center gap-6'>
								<div className='flex items-center gap-2'>
									{isEnrolled && hasModules && totalLessons > 0 ? (
										<StarRating
											rating={userRating}
											onRatingChange={handleRatingChange}
											interactive={true}
											size='md'
											showValue={false}
										/>
									) : (
										<StarRating
											rating={overallRating?.average_rating || 0}
											interactive={false}
											size='md'
											showValue={true}
										/>
									)}
									{isEnrolled && hasModules && totalLessons > 0 && (
										<span className='text-sm ml-1'>
											{userRating > 0
												? `Your rating: ${userRating}`
												: 'Rate this course'}
										</span>
									)}
								</div>
								<div className='flex items-center gap-2'>
									<Clock className='w-5 h-5' />
									<span>{course.duration}</span>
								</div>
								<div className='flex items-center gap-2'>
									<Users className='w-5 h-5' />
									<span>{course.enrolledStudents} students</span>
								</div>
							</div>
						</div>
					</div>

					<div className='p-6'>
						<div className='flex items-center justify-between mb-8'>
							<div className='flex items-center gap-4 flex-1'>
								{course.instructorAvatar ? (
									<img
										src={course.instructorAvatar}
										alt={course.instructor}
										className='w-16 h-16 rounded-full object-cover'
									/>
								) : (
									<div className='w-16 h-16 rounded-full bg-gray-300 flex items-center justify-center'>
										<span className='text-gray-600 font-semibold text-lg'>
											{course.instructor?.charAt(0)?.toUpperCase() || '?'}
										</span>
									</div>
								)}
								<div className='flex-1'>
									<div className='flex items-center justify-between'>
										<div>
											<h3 className='font-medium text-lg'>
												{course.instructor}
											</h3>
											<p className='text-gray-500'>Lead Instructor</p>
										</div>
										{isEnrolled && course.isPublished && !isAdmin && hasModules && totalLessons > 0 && (
											<button
												onClick={() => setShowReviewModal(true)}
												className='text-secondary-500 hover:text-secondary-600 italic text-sm transition-colors'
											>
												Leave Review
											</button>
										)}
									</div>
								</div>
							</div>
							{!course.isPublished && !isAdmin ? (
								<div className='text-center'>
									<div className='px-6 py-3 bg-gray-400 text-white rounded-lg cursor-not-allowed font-medium'>
										Under Construction
									</div>
								</div>
							) : isAdmin ? (
								<div className='text-center'>
									<button
										onClick={() => {
											localStorage.setItem('editCourseId', course.id);
											window.location.href = '/app/admin';
										}}
										className='px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium'
									>
										Edit Course
									</button>
								</div>
							) : isEnrolled ? (
								<div className='text-center'></div>
							) : (
								<div className='text-center'>
									<div className='mb-2'>
										<span className='text-2xl font-bold text-secondary-600'>
											${course.regular_price || 'N/A'}
										</span>
									</div>
									<button
										onClick={handleEnrollment}
										className='px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium'
										disabled={checkingEnrollment}
									>
										{checkingEnrollment ? 'Checking...' : 'Purchase Course'}
									</button>
								</div>
							)}
						</div>

						<div className='grid grid-cols-3 gap-6 mb-8'>
							<div className='p-4 bg-gray-50 rounded-lg'>
								<h4 className='font-medium mb-1'>Skill Level</h4>
								<p className='text-gray-600'>{course.skillLevel}</p>
							</div>
							<div className='p-4 bg-gray-50 rounded-lg'>
								<h4 className='font-medium mb-1'>Language</h4>
								<p className='text-gray-600'>{course.language}</p>
							</div>
							<div className='p-4 bg-gray-50 rounded-lg'>
								<h4 className='font-medium mb-1'>Last Updated</h4>
								<p className='text-gray-600'>{course.lastUpdated}</p>
							</div>
						</div>

						<div className='mb-8'>
							<h2 className='text-xl font-semibold mb-4'>Course Description</h2>
							<CourseDescription content={course.description} className="text-gray-600" />
						</div>

						<div className='mb-8'>
							<h2 className='text-xl font-semibold mb-4'>Prerequisites</h2>
							<ul className='list-disc list-inside space-y-2 text-gray-600'>
								{course.prerequisites.map((prereq, index) => (
									<li key={index}>{prereq}</li>
								))}
							</ul>
						</div>

						<div className='mb-8'>
							<h2 className='text-xl font-semibold mb-4'>
								Learning Objectives
							</h2>
							<ul className='list-disc list-inside space-y-2 text-gray-600'>
								{course.learningObjectives.map((objective, index) => (
									<li key={index}>{objective}</li>
								))}
							</ul>
						</div>

						<div>
							<h2 className='text-xl font-semibold mb-4'>Course Content</h2>
							{!course.isPublished && !isAdmin ? (
								<div className='bg-gray-50 border border-gray-200 rounded-lg p-8 text-center'>
									<div className='text-gray-400 mb-4'>
										<Play className='w-16 h-16 mx-auto' />
									</div>
									<h3 className='text-lg font-medium text-gray-600 mb-2'>
										Course Under Construction
									</h3>
									<p className='text-gray-500'>
										This course content is currently being developed. Please
										check back later for updates.
									</p>
								</div>
							) : (
								<div className='space-y-4'>
								{course.modules.map((module: any, index: number) => (
									<div
										key={module.id}
										className='border border-gray-200 rounded-lg overflow-hidden'
									>
										<div className='p-4 bg-gray-50 flex items-center justify-between'>
											<h3 className='font-medium'>
												Module {index + 1}: {module.title}
											</h3>
											<span className='text-sm text-gray-500'>
												{module.lessons
													? module.lessons.filter((l: any) => l.completed)
															.length
													: 0}{' '}
												/ {module.lessons ? module.lessons.length : 0} lessons
											</span>
										</div>
										{module.lessons && module.lessons.length > 0 && (
											<div className='divide-y divide-gray-200'>
												{module.lessons.map((lesson: any) => (
													<div
														key={lesson.id}
														onClick={() => handleLessonClick(lesson)}
														className='p-4 flex items-center gap-4 hover:bg-gray-50 cursor-pointer transition-colors'
													>
														{lesson.completed ? (
															<CheckCircle className='w-5 h-5 text-green-500' />
														) : (
															<Play className='w-5 h-5 text-gray-400' />
														)}
														<div className='flex-1'>
															<h4 className='font-medium'>{lesson.title}</h4>
															<p className='text-sm text-gray-500'>
																{lesson.type === 'video' && lesson.duration ? `${lesson.duration} • ` : ''}{lesson.type}
															</p>
														</div>
													</div>
												))}
											</div>
										)}
									</div>
								))}
								</div>
							)}
							{!course.isPublished && isAdmin && (
								<div className='mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg'>
									<p className='text-yellow-700 text-sm'>
										<strong>Admin Preview:</strong> This course is unpublished. Students will see "Under Construction" instead of this content.
									</p>
								</div>
							)}
						</div>
					</div>
				</div>
			</div>

			{/* Lesson Viewer Modal */}
			{currentLesson && user?.id && (
				<LessonViewer
					lesson={currentLesson}
					userId={user.id.toString()}
					onClose={handleLessonClose}
					onNext={handleNextLesson}
					onPrevious={handlePreviousLesson}
					onMarkComplete={handleMarkComplete}
					hasNext={getCurrentLessonIndex() < allLessons.length - 1}
					hasPrevious={getCurrentLessonIndex() > 0}
					isAdmin={isAdmin}
				/>
			)}

			{/* Leave Review Modal */}
			{(course?.isPublished || isAdmin) && (
				<LeaveReviewModal
					isOpen={showReviewModal}
					onClose={() => setShowReviewModal(false)}
					onSubmit={handleReviewSubmit}
					courseTitle={course?.title || ''}
				currentRating={userRating}
				currentReviewText={userReviewText}
				isEditing={hasUserReviewed}
			/>
			)}

			{/* AI Sifu - Course-specific guidance */}
			{user && !user.isAdmin && isEnrolled && <AiSifu />}
		</div>
	);
};

export default CoursePage;
