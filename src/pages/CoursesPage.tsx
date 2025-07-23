import React, { useState, useEffect } from 'react';
import { Clock, Users, Star, X, Check, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import type { Course } from '../types';
import CourseProgressView from '../components/admin/CourseProgressView';
import { useAuth } from '../contexts/AuthContext';
import { useReviews } from '../contexts/ReviewContext';
import courseService from '../services/courseService';
import stripeService from '../services/stripeService';
import ViewReviewsModal from '../components/reviews/ViewReviewsModal';
import { CourseDescription } from '../components/admin/CourseEditor';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const CoursesPage = () => {
	const { user, refreshUserData } = useAuth();
	const { fetchCourseRatingSummary, ratingSummaries } = useReviews();
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const highlightedCourseId = searchParams.get('highlight');
	const isAdmin = user?.isAdmin || false;
	const [courses, setCourses] = useState<Course[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
	const [showProgressView, setShowProgressView] = useState(false);
	const [showReviewsModal, setShowReviewsModal] = useState(false);
	const [reviewModalCourse, setReviewModalCourse] = useState<Course | null>(
		null
	);

	const fetchCourses = async () => {
		try {
			setLoading(true);

			// Refresh user data to get latest enrollment status
			await refreshUserData();

			const coursesData = await courseService.getAllCourses();
			// Filter to show only courses (isSeries = false or undefined)
			const filteredCourses = coursesData.filter(
				(course) => course.isSeries !== true
			);

			setCourses(filteredCourses);
			setError(null);

			// Fetch ratings for each course using ReviewContext
			const ratingsPromises = filteredCourses.map(async (course) => {
				try {
					await fetchCourseRatingSummary(parseInt(course.id));
				} catch (error) {
					console.error(
						`Failed to fetch rating for course ${course.id}:`,
						error
					);
				}
			});

			await Promise.all(ratingsPromises);
			// Ratings are now cached in ReviewContext
		} catch (err) {
			console.error('Failed to fetch courses:', err);
			setError('Failed to load courses. Please try again later.');
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchCourses();
	}, []);

	// Scroll to highlighted course when it loads
	useEffect(() => {
		if (highlightedCourseId && courses.length > 0) {
			const timer = setTimeout(() => {
				const element = document.getElementById(
					`course-${highlightedCourseId}`
				);
				if (element) {
					element.scrollIntoView({ behavior: 'smooth', block: 'center' });
				}
			}, 500); // Wait for animations to complete
			return () => clearTimeout(timer);
		}
	}, [highlightedCourseId, courses]);

	const isEnrolled = (courseId: string) => {
		// Check if user is enrolled by looking at current_courses array
		return (
			user?.current_courses?.some(
				(enrolledCourse: any) =>
					String(
						enrolledCourse.id || enrolledCourse.course_id || enrolledCourse
					) === String(courseId)
			) || false
		);
	};

	const isCompleted = (courseId: string) => {
		return user?.completedCourses?.includes(courseId);
	};

	const handleCourseClick = (course: Course) => {
		if (isAdmin) {
			// Admin users navigate directly to course page
			navigate(`/app/course/${course.id}`);
			return;
		}

		if (isEnrolled(course.id) || isCompleted(course.id)) {
			navigate(`/app/course/${course.id}`);
		}
	};

	const formatPrice = (price: number, currency: string) => {
		if (price === 0 || price === 0.0) {
			return 'Free';
		}
		return new Intl.NumberFormat('en-US', {
			style: 'currency',
			currency: currency,
		}).format(price);
	};

	const isFree = (course: Course) => {
		return course.pricing?.regular === 0;
	};

	const handleEnrollment = async () => {
		if (!selectedCourse || !user?.id) {
			alert('Please log in to enroll in this course.');
			return;
		}

		if (selectedCourse.pricing?.regular === undefined) {
			alert('Course pricing information is not available.');
			return;
		}

		try {
			if (isFree(selectedCourse)) {
				// Free course - direct enrollment
				await courseService.enrollInCourse(String(user.id), selectedCourse.id);
				await refreshUserData();
				setSelectedCourse(null);
				alert('Successfully enrolled in the course!');
			} else {
				// Paid course - Stripe checkout
				await stripeService.purchaseCourse(
					parseInt(selectedCourse.id),
					selectedCourse.pricing.regular
				);
				// Modal will close when user returns from Stripe
			}
		} catch (error) {
			console.error('Error enrolling in course:', error);
			alert('Failed to enroll in course. Please try again.');
		}
	};

	const handleViewReviews = (course: Course) => {
		setReviewModalCourse(course);
		setShowReviewsModal(true);
	};

	const container = {
		hidden: { opacity: 0 },
		show: {
			opacity: 1,
			transition: {
				staggerChildren: 0.1,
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
				<div className='flex items-center justify-between mb-8'>
					<h1 className='text-2xl font-bold'>Available Courses</h1>
					{isAdmin && (
						<button
							onClick={fetchCourses}
							disabled={loading}
							className='px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-sm transition-colors disabled:opacity-50'
						>
							{loading ? 'Refreshing...' : 'Refresh'}
						</button>
					)}
				</div>

				{loading && (
					<div className='flex justify-center items-center h-64'>
						<div className='animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500'></div>
					</div>
				)}

				{error && (
					<div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6'>
						<span className='block sm:inline'>{error}</span>
					</div>
				)}

				{!loading && !error && (
					<>
						{courses.length === 0 ? (
							<div className='flex flex-col items-center justify-center h-64 text-center'>
								<div className='text-gray-400 mb-4'>
									<svg
										className='w-16 h-16 mx-auto'
										fill='none'
										viewBox='0 0 24 24'
										stroke='currentColor'
									>
										<path
											strokeLinecap='round'
											strokeLinejoin='round'
											strokeWidth={1}
											d='M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253'
										/>
									</svg>
								</div>
								<h3 className='text-lg font-medium text-gray-900 mb-2'>
									No courses available
								</h3>
								<p className='text-gray-500 max-w-md'>
									No courses have been published yet. Check back soon for new
									learning opportunities!
								</p>
							</div>
						) : (
							<motion.div
								className='grid grid-cols-1 gap-6'
								variants={container}
								initial='hidden'
								animate='show'
							>
								{courses.map((course) => (
									<motion.div
										key={course.id}
										id={`course-${course.id}`}
										variants={item}
										whileHover={{ scale: 1.02 }}
										onClick={() => handleCourseClick(course)}
										className={`bg-white rounded-lg border overflow-hidden hover:shadow-md transition-all cursor-pointer ${
											highlightedCourseId === course.id
												? 'border-secondary-500 border-2 shadow-lg ring-2 ring-secondary-200 bg-secondary-50'
												: 'border-gray-200'
										}`}
									>
										<div className='flex'>
											<motion.div
												className='w-64 h-48 overflow-hidden'
												whileHover={{ scale: 1.1 }}
											>
												<img
													src={course.thumbnail || logo}
													alt={course.title}
													className='w-full h-full object-cover'
												/>
											</motion.div>
											<motion.div
												className='flex-1 p-6'
												initial={{ opacity: 0.9, y: 5 }}
												whileHover={{ opacity: 1, y: 0 }}
											>
												<div className='flex items-start justify-between'>
													<div className='w-[85%]'>
														<h2 className='text-xl font-semibold mb-2'>
															{course.title}
														</h2>
														<div className='mb-4'>
															<CourseDescription content={course.description} className="text-gray-600" />
														</div>
													</div>
													<div className='flex flex-col items-end'>
														<div className='flex items-center gap-1'>
															<Star className='w-5 h-5 text-yellow-400 fill-current' />
															<span className='font-medium'>
																{ratingSummaries[course.id]?.average_rating
																	? Number(
																			ratingSummaries[course.id].average_rating
																	  ).toFixed(1)
																	: 'No rating'}
															</span>
														</div>
														<button
															onClick={(e) => {
																e.stopPropagation();
																handleViewReviews(course);
															}}
															className='text-secondary-500 hover:text-primary-600 text-sm transition-colors mt-1'
														>
															Reviews
														</button>
													</div>
												</div>

												<div className='flex items-center gap-6 text-sm text-gray-500 mb-6'>
													<div className='flex items-center gap-1'>
														<Clock className='w-4 h-4' />
														<span>{course.duration}</span>
													</div>
													<div className='flex items-center gap-1'>
														<Users className='w-4 h-4' />
														<span>{course.enrolledStudents} students</span>
													</div>
													<div className='px-2 py-1 bg-gray-100 rounded text-gray-700'>
														{course.skillLevel}
													</div>
												</div>

												<div className='flex items-center justify-between'>
													<div className='flex items-center gap-2'>
														{course.instructorAvatar ? (
															<img
																src={course.instructorAvatar}
																alt={course.instructor}
																className='w-8 h-8 rounded-full object-cover'
															/>
														) : (
															<div className='w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center'>
																<span className='text-gray-600 font-semibold text-xs'>
																	{course.instructor
																		?.charAt(0)
																		?.toUpperCase() || '?'}
																</span>
															</div>
														)}
														<span className='text-sm font-medium'>
															{course.instructor}
														</span>
													</div>

													{isAdmin ? (
														<button
															className='px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium'
															onClick={(e) => {
																e.stopPropagation();
																navigate(`/app/course/${course.id}`);
															}}
														>
															Preview Course
														</button>
													) : (
														isCompleted(course.id) ? (
															<span className='px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium'>
																Completed
															</span>
														) : isEnrolled(course.id) ? (
															<span className='px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-medium'>
																Currently Enrolled
															</span>
														) : (
															<div className='text-right'>
																<div className='mb-2'>
																	<span className='text-lg font-bold text-secondary-500'>
																		{formatPrice(
																			course.pricing.regular,
																			course.pricing.currency
																		)}
																	</span>
																</div>
																<button
																	className='px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium'
																	onClick={(e) => {
																		e.stopPropagation();
																		setSelectedCourse(course);
																	}}
																>
																	{isFree(course)
																		? 'Enroll for Free'
																		: 'Enroll Now'}
																</button>
															</div>
														)
													)}
												</div>
											</motion.div>
										</div>
									</motion.div>
								))}
							</motion.div>
						)}
					</>
				)}

				{/* Purchase Modal */}
				<AnimatePresence>
					{selectedCourse && !isAdmin && (
						<motion.div
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-6 overflow-y-auto'
							onClick={(e) => {
								if (e.target === e.currentTarget) {
									setSelectedCourse(null);
								}
							}}
						>
							<motion.div
								initial={{ scale: 0.95, opacity: 0 }}
								animate={{ scale: 1, opacity: 1 }}
								exit={{ scale: 0.95, opacity: 0 }}
								className='bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto'
								onClick={(e) => e.stopPropagation()}
							>
								<div className='sticky top-0 bg-white p-6 border-b border-gray-200 z-10'>
									<div className='flex items-center justify-between'>
										<h2 className='text-2xl font-bold'>
											{selectedCourse && isFree(selectedCourse)
												? 'Enroll in Free Course'
												: 'Enroll in Course'}
										</h2>
										<button
											onClick={() => setSelectedCourse(null)}
											className='text-gray-400 hover:text-gray-600'
										>
											<X className='w-6 h-6' />
										</button>
									</div>
								</div>

								<div className='p-6'>
									<div className='flex items-center gap-4 mb-6'>
										<img
											src={selectedCourse.thumbnail || logo}
											alt={selectedCourse.title}
											className='w-24 h-24 rounded-lg object-cover'
										/>
										<div>
											<h3 className='text-xl font-semibold'>
												{selectedCourse.title}
											</h3>
											<p className='text-gray-600'>
												{selectedCourse.instructor}
											</p>
										</div>
									</div>

									<div className='mb-8'>
										<h4 className='font-medium mb-3'>What's included:</h4>
										<ul className='space-y-2'>
											{selectedCourse.pricing.features.map((feature, index) => (
												<li
													key={index}
													className='flex items-center gap-2 text-gray-600'
												>
													<Check className='w-5 h-5 text-green-500' />
													{typeof feature === 'string' ? feature : feature.name}
												</li>
											))}
										</ul>
									</div>

									{selectedCourse && !isFree(selectedCourse) && (
										<div className='mb-8'>
											<div className='text-center p-6 bg-gray-50 rounded-lg'>
												<div className='mb-4'>
													<span className='text-3xl font-bold text-secondary-500'>
														{formatPrice(
															selectedCourse.pricing.regular,
															selectedCourse.pricing.currency
														)}
													</span>
												</div>
												<p className='text-gray-600'>
													One-time payment, lifetime access
												</p>
											</div>
										</div>
									)}

									<button
										onClick={handleEnrollment}
										className='w-full flex items-center justify-center gap-2 bg-secondary-500 text-white py-3 rounded-lg hover:bg-secondary-600 transition-colors font-medium'
									>
										{selectedCourse && isFree(selectedCourse) ? null : (
											<CreditCard className='w-5 h-5' />
										)}
										{selectedCourse && isFree(selectedCourse)
											? 'Enroll for Free'
											: 'Purchase Course'}
									</button>

									{selectedCourse && !isFree(selectedCourse) && (
										<p className='text-sm text-gray-500 text-center mt-4'>
											30-day money-back guarantee • Secure payment
										</p>
									)}
								</div>
							</motion.div>
						</motion.div>
					)}
				</AnimatePresence>

				{/* Progress View Modal */}
				{showProgressView && selectedCourse && (
					<CourseProgressView
						course={selectedCourse}
						onClose={() => {
							setShowProgressView(false);
							setSelectedCourse(null);
						}}
					/>
				)}

				{/* View Reviews Modal */}
				<ViewReviewsModal
					isOpen={showReviewsModal}
					onClose={() => {
						setShowReviewsModal(false);
						setReviewModalCourse(null);
					}}
					courseId={reviewModalCourse ? parseInt(reviewModalCourse.id) : 0}
					courseTitle={reviewModalCourse?.title || ''}
				/>
			</div>
		</div>
	);
};

export default CoursesPage;
