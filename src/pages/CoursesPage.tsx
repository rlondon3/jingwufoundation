import React, { useState, useEffect } from 'react';
import { Clock, Users, Star, X, Check, CreditCard, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import type { Course } from '../types';
import CourseProgressView from '../components/admin/CourseProgressView';
import { useAuth } from '../contexts/AuthContext';
import { useReviews } from '../contexts/ReviewContext';
import { useToast } from '../contexts/ToastContext';
import courseService from '../services/courseService';
import stripeService from '../services/stripeService';
import paypalService from '../services/paypalService';
import ViewReviewsModal from '../components/reviews/ViewReviewsModal';
import { CourseDescription } from '../components/admin/CourseEditor';
import CouponInput from '../components/payment/CouponInput';
import type { CouponData } from '../services/stripeService';
import couponService from '../services/couponService';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const CoursesPage = () => {
	const { user, refreshUserData } = useAuth();
	const { fetchCourseRatingSummary, ratingSummaries } = useReviews();
	const { showToast } = useToast();
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const highlightedCourseId = searchParams.get('highlight');
	const enrollCourseId = searchParams.get('enroll');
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
	const [showCourseModal, setShowCourseModal] = useState(false);
	const [currentPage, setCurrentPage] = useState(1);
	const [coursesPerPage] = useState(9);
	const [appliedCoupon, setAppliedCoupon] = useState<CouponData | null>(null);
	const [purchasing, setPurchasing] = useState<string | null>(null);
	const [paypalCouponApplied, setPaypalCouponApplied] = useState(false);
	const [userCouponCode, setUserCouponCode] = useState<string>('');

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

	// Auto-open enrollment modal when enroll parameter is present
	useEffect(() => {
		if (enrollCourseId && courses.length > 0 && !showCourseModal && !selectedCourse) {
			const course = courses.find(c => c.id === enrollCourseId);
			if (course && !isEnrolled(course.id) && !isAdmin) {
				setSelectedCourse(course);
				setShowCourseModal(true);
				// Remove the enroll parameter from URL to prevent re-triggering
				const newSearchParams = new URLSearchParams(searchParams);
				newSearchParams.delete('enroll');
				navigate(`/app/courses?${newSearchParams.toString()}`, { replace: true });
				// Scroll to the course as well
				const timer = setTimeout(() => {
					const element = document.getElementById(`course-${enrollCourseId}`);
					if (element) {
						element.scrollIntoView({ behavior: 'smooth', block: 'center' });
					}
				}, 500);
				return () => clearTimeout(timer);
			}
		}
	}, [enrollCourseId, courses, showCourseModal, selectedCourse, isAdmin, navigate, searchParams]);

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
		} else {
			// Show course modal for non-enrolled users
			setSelectedCourse(course);
			setShowCourseModal(true);
		}
	};

	const closeCourseModal = () => {
		setSelectedCourse(null);
		setShowCourseModal(false);
		setAppliedCoupon(null);
		setPaypalCouponApplied(false);
		setUserCouponCode('');
	};

	// Pagination calculations
	const indexOfLastCourse = currentPage * coursesPerPage;
	const indexOfFirstCourse = indexOfLastCourse - coursesPerPage;
	const currentCourses = courses.slice(indexOfFirstCourse, indexOfLastCourse);
	const totalPages = Math.ceil(courses.length / coursesPerPage);

	// Pagination handlers
	const handleNextPage = () => {
		if (currentPage < totalPages) {
			setCurrentPage(currentPage + 1);
		}
	};

	const handlePrevPage = () => {
		if (currentPage > 1) {
			setCurrentPage(currentPage - 1);
		}
	};

	const handlePageClick = (pageNumber: number) => {
		setCurrentPage(pageNumber);
	};

	const truncateText = (text: string, maxLength: number = 100) => {
		if (text.length <= maxLength) return text;
		return text.substring(0, maxLength).trimEnd() + '...';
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
				await stripeService.purchaseCourse(
					parseInt(selectedCourse.id),
					selectedCourse.pricing.regular,
					appliedCoupon?.id
				);
				// Modal will close when user returns from Stripe
			}
		} catch (error) {
			console.error('Error enrolling in course:', error);
			alert('Failed to enroll in course. Please try again.');
		}
	};

	const handlePurchase = async (paymentMethod: 'stripe' | 'paypal') => {
		if (!selectedCourse || !user?.id) {
			alert('Please log in to enroll in this course.');
			return;
		}

		if (selectedCourse.pricing?.regular === undefined) {
			alert('Course pricing information is not available.');
			return;
		}

		try {
			setPurchasing(paymentMethod);

			if (paymentMethod === 'paypal') {
				let finalPrice = parseFloat(selectedCourse.pricing.regular.toString());
				
				if (paypalCouponApplied && appliedCoupon) {
					const originalPrice = parseFloat(selectedCourse.pricing.regular.toString());
					
					if (appliedCoupon.percent_off) {
						finalPrice = originalPrice * (1 - appliedCoupon.percent_off / 100);
					} else if (appliedCoupon.amount_off) {
						finalPrice = Math.max(0, originalPrice - (appliedCoupon.amount_off / 100));
					}
					
					finalPrice = parseFloat(finalPrice.toFixed(2));
				}
				
				await paypalService.purchaseCourse(
					parseInt(selectedCourse.id),
					finalPrice
				);
			} else {
				await stripeService.purchaseCourse(
					parseInt(selectedCourse.id),
					selectedCourse.pricing.regular,
					appliedCoupon?.id
				);
			}
		} catch (error) {
			console.error(`Error initiating ${paymentMethod} purchase:`, error);
			alert(`Failed to start ${paymentMethod.toUpperCase()} payment. Please try again.`);
		} finally {
			setPurchasing(null);
		}
	};

	const handleViewReviews = (course: Course) => {
		setReviewModalCourse(course);
		setShowReviewsModal(true);
	};

	const handleCouponApply = (couponData: CouponData | null, userInput?: string) => {
		setAppliedCoupon(couponData);
		
		if (userInput) {
			setUserCouponCode(userInput);
		}
		
		if (couponData && couponData.valid && userInput) {
			couponService.validateCoupon(userInput)
				.then(validation => {
					if (validation.valid) {
						setPaypalCouponApplied(true);
					} else {
						setPaypalCouponApplied(false);
						showToast('Invalid coupon code detected.', 'error');
					}
				})
				.catch(() => {
					setPaypalCouponApplied(false);
				});
		} else {
			setPaypalCouponApplied(false);
			setUserCouponCode('');
		}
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
								className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
								variants={container}
								initial='hidden'
								animate='show'
							>
								{currentCourses.map((course) => (
									<motion.div
										key={course.id}
										id={`course-${course.id}`}
										variants={item}
										whileHover={{ scale: 1.05 }}
										onClick={() => handleCourseClick(course)}
										className={`bg-white rounded-lg border overflow-hidden cursor-pointer group ${
											highlightedCourseId === course.id
												? 'border-secondary-500 border-2 shadow-lg ring-2 ring-secondary-200 bg-secondary-50'
												: 'border-gray-200 hover:shadow-lg'
										}`}
									>
										{/* Thumbnail section */}
										<div className='h-40 overflow-hidden relative'>
											<img
												src={course.thumbnail || logo}
												alt={course.title}
												className='w-full h-full object-cover group-hover:scale-110 transition-transform duration-300'
											/>
											<div className='absolute top-2 right-2'>
												<div className='flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1'>
													<Star className='w-3 h-3 text-yellow-400 fill-current' />
													<span className='text-xs font-medium'>
														{ratingSummaries[course.id]?.average_rating
															? Number(ratingSummaries[course.id].average_rating).toFixed(1)
															: 'N/A'}
													</span>
												</div>
											</div>
											{/* Status badge */}
											{isAdmin ? (
												<div className='absolute top-2 left-2 bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-xs font-medium'>
													Admin
												</div>
											) : isCompleted(course.id) ? (
												<div className='absolute top-2 left-2 bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium'>
													✓ Completed
												</div>
											) : isEnrolled(course.id) ? (
												<div className='absolute top-2 left-2 bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium'>
													📚 Enrolled
												</div>
											) : null}
										</div>

										<div className='p-4'>
											<h3 className='font-semibold text-lg mb-2 line-clamp-2 group-hover:text-secondary-600 transition-colors'>
												{course.title}
											</h3>
											
											<div className='text-sm text-gray-600 mb-3 line-clamp-2'>
												{course.description && course.description.length > 100 
													? (course.learningObjectives && course.learningObjectives.length > 0 
														? <p>{course.learningObjectives[0]}</p>
														: <CourseDescription content={truncateText(course.description)} className="text-gray-600" />)
													: <CourseDescription content={truncateText(course.description)} className="text-gray-600" />}
											</div>

											<div className='flex items-center gap-4 text-xs text-gray-500 mb-3'>
												<div className='flex items-center gap-1'>
													<Clock className='w-3 h-3' />
													<span>{course.duration}</span>
												</div>
												<div className='flex items-center gap-1'>
													<Users className='w-3 h-3' />
													<span>{course.enrolledStudents}</span>
												</div>
											</div>

											<div className='flex items-center justify-between'>
												<div className='flex items-center gap-2'>
													{course.instructorAvatar ? (
														<img
															src={course.instructorAvatar}
															alt={course.instructor}
															className='w-6 h-6 rounded-full object-cover'
														/>
													) : (
														<div className='w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center'>
															<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-gray-600">
																<path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
															</svg>
														</div>
													)}
													<span className='text-xs text-gray-600'>{course.instructor}</span>
												</div>
												<div className='text-right'>
													<div className='text-sm font-bold text-secondary-600'>
														{isEnrolled(course.id) || isCompleted(course.id) 
															? 'Purchased' 
															: formatPrice(course.pricing.regular, course.pricing.currency)}
													</div>
													<div className='text-xs text-gray-500 px-2 py-1 bg-gray-100 rounded'>
														{course.skillLevel}
													</div>
												</div>
											</div>
										</div>
									</motion.div>
								))}
							</motion.div>
						)}

						{/* Pagination Controls */}
						{totalPages > 1 && (
							<motion.div 
								className="flex items-center justify-between mt-8 px-4 py-3 bg-white border border-gray-200 rounded-lg"
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ delay: 0.3 }}
							>
								<div className="flex items-center text-sm text-gray-500">
									<span>
										Showing {indexOfFirstCourse + 1} to {Math.min(indexOfLastCourse, courses.length)} of {courses.length} courses
									</span>
								</div>
								
								<div className="flex items-center gap-2">
									{/* Previous Button */}
									<motion.button
										onClick={handlePrevPage}
										disabled={currentPage === 1}
										className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
											currentPage === 1
												? 'text-gray-400 cursor-not-allowed'
												: 'text-gray-600 hover:bg-gray-100'
										}`}
										whileHover={currentPage === 1 ? {} : { scale: 1.05 }}
										whileTap={currentPage === 1 ? {} : { scale: 0.95 }}
									>
										<ChevronLeft className="w-4 h-4" />
										Previous
									</motion.button>

									{/* Page Numbers */}
									<div className="flex items-center gap-1">
										{Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => (
											<motion.button
												key={pageNumber}
												onClick={() => handlePageClick(pageNumber)}
												className={`w-10 h-10 rounded-lg transition-colors ${
													pageNumber === currentPage
														? 'bg-secondary-500 text-white'
														: 'text-gray-600 hover:bg-gray-100'
												}`}
												whileHover={{ scale: 1.1 }}
												whileTap={{ scale: 0.9 }}
											>
												{pageNumber}
											</motion.button>
										))}
									</div>

									{/* Next Button */}
									<motion.button
										onClick={handleNextPage}
										disabled={currentPage === totalPages}
										className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
											currentPage === totalPages
												? 'text-gray-400 cursor-not-allowed'
												: 'text-gray-600 hover:bg-gray-100'
										}`}
										whileHover={currentPage === totalPages ? {} : { scale: 1.05 }}
										whileTap={currentPage === totalPages ? {} : { scale: 0.95 }}
									>
										Next
										<ChevronRight className="w-4 h-4" />
									</motion.button>
								</div>
							</motion.div>
						)}
					</>
				)}

				{/* Course Details Modal */}
				<AnimatePresence>
					{showCourseModal && selectedCourse && (
						<motion.div
							className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							onClick={closeCourseModal}
						>
							<motion.div
								className="bg-white rounded-lg max-w-4xl max-h-[90vh] overflow-hidden w-full"
								initial={{ scale: 0.9, opacity: 0 }}
								animate={{ scale: 1, opacity: 1 }}
								exit={{ scale: 0.9, opacity: 0 }}
								onClick={(e) => e.stopPropagation()}
							>
								{/* Modal Header */}
								<div className="flex items-center justify-between p-6 border-b border-gray-200">
									<div className="flex items-center gap-4">
										<img
											src={selectedCourse.thumbnail || logo}
											alt={selectedCourse.title}
											className="w-16 h-16 rounded-lg object-cover"
										/>
										<div>
											<h2 className="text-2xl font-bold">{selectedCourse.title}</h2>
											<div className="flex items-center gap-2 mt-1">
												<span className="text-sm text-gray-500">By {selectedCourse.instructor}</span>
												<span className="text-sm text-gray-400">•</span>
												<div className="flex items-center gap-1">
													<Star className="w-4 h-4 text-yellow-400 fill-current" />
													<span className="text-sm text-gray-600">
														{ratingSummaries[selectedCourse.id]?.average_rating
															? Number(ratingSummaries[selectedCourse.id].average_rating).toFixed(1)
															: 'No rating'}
													</span>
												</div>
											</div>
										</div>
									</div>
									<button
										onClick={closeCourseModal}
										className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
									>
										<X className="w-6 h-6" />
									</button>
								</div>

								{/* Modal Body */}
								<div className="p-6 overflow-y-auto max-h-[70vh]">
									<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
										<div className="lg:col-span-2">
											<div className="mb-6">
												<h3 className="font-semibold text-gray-800 mb-2">Course Description</h3>
												<CourseDescription content={selectedCourse.description} className="text-gray-600 leading-relaxed" />
											</div>

											<div className="grid grid-cols-2 gap-4 mb-6">
												<div className="p-4 bg-gray-50 rounded-lg">
													<div className="flex items-center gap-2 mb-2">
														<Clock className="w-4 h-4 text-gray-600" />
														<span className="font-medium text-gray-800">Duration</span>
													</div>
													<span className="text-gray-600">{selectedCourse.duration}</span>
												</div>
												<div className="p-4 bg-gray-50 rounded-lg">
													<div className="flex items-center gap-2 mb-2">
														<Users className="w-4 h-4 text-gray-600" />
														<span className="font-medium text-gray-800">Students</span>
													</div>
													<span className="text-gray-600">{selectedCourse.enrolledStudents} enrolled</span>
												</div>
											</div>
										</div>

										<div className="lg:col-span-1">
											<div className="p-6 bg-gray-50 rounded-lg">
												<div className="text-center mb-4">
													<div className="text-3xl font-bold text-secondary-600 mb-2">
														{formatPrice(selectedCourse.pricing.regular, selectedCourse.pricing.currency)}
													</div>
													<div className="text-sm text-gray-600 mb-4">
														{selectedCourse.skillLevel} Level
													</div>
												</div>
												
												<button
													onClick={(e) => {
														e.stopPropagation();
														setShowCourseModal(false);
														// Keep selectedCourse set so Purchase Modal opens
													}}
													className="w-full px-6 py-3 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium"
												>
													{isFree(selectedCourse) ? 'Enroll for Free' : 'Enroll Now'}
												</button>

												<button
													onClick={(e) => {
														e.stopPropagation();
														handleViewReviews(selectedCourse);
														closeCourseModal();
													}}
													className="w-full mt-3 px-6 py-2 text-secondary-500 border border-secondary-500 rounded-lg hover:bg-secondary-50 transition-colors"
												>
													View Reviews
												</button>
											</div>
										</div>
									</div>
								</div>
							</motion.div>
						</motion.div>
					)}
				</AnimatePresence>

				{/* Purchase Modal */}
				<AnimatePresence>
					{selectedCourse && !isAdmin && !showCourseModal && (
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
													{appliedCoupon && appliedCoupon.valid ? (
														<div className="space-y-2">
															<div className='text-lg text-gray-500 line-through'>
																{formatPrice(
																	selectedCourse.pricing.regular,
																	selectedCourse.pricing.currency
																)}
															</div>
															<span className='text-3xl font-bold text-green-600'>
																{(() => {
																	const originalPrice = parseFloat(selectedCourse.pricing.regular.toString());
																	let discountedPrice = originalPrice;
																	
																	if (appliedCoupon.percent_off) {
																		discountedPrice = originalPrice * (1 - appliedCoupon.percent_off / 100);
																	} else if (appliedCoupon.amount_off) {
																		discountedPrice = Math.max(0, originalPrice - (appliedCoupon.amount_off / 100));
																	}
																	
																	return formatPrice(
																		discountedPrice,
																		selectedCourse.pricing.currency
																	);
																})()}
															</span>
															<div className='text-sm text-green-600 font-medium'>
																Coupon applied!
															</div>
														</div>
													) : (
														<span className='text-3xl font-bold text-secondary-500'>
															{formatPrice(
																selectedCourse.pricing.regular,
																selectedCourse.pricing.currency
															)}
														</span>
													)}
												</div>
												<p className='text-gray-600'>
													One-time payment, lifetime access
												</p>
											</div>
											
											{/* Original Stripe Coupon Input - RESTORED */}
											{selectedCourse.pricing?.regular && (
												<div className='mt-6'>
													<div ref={(el) => {
														if (el) {
															const input = el.querySelector('input');
															if (input) {
																input.addEventListener('input', (e) => {
																	setUserCouponCode((e.target as HTMLInputElement).value);
																});
															}
														}
													}}>
														<CouponInput
															onCouponApply={handleCouponApply}
															originalPrice={selectedCourse.pricing.regular}
															className="max-w-md mx-auto"
														/>
													</div>
												</div>
											)}
										</div>
									)}

									{selectedCourse && isFree(selectedCourse) ? (
										<button
											onClick={handleEnrollment}
											className='w-full flex items-center justify-center gap-2 bg-secondary-500 text-white py-3 rounded-lg hover:bg-secondary-600 transition-colors font-medium'
										>
											Enroll for Free
										</button>
									) : (
										<div className='flex gap-3'>
											<button
												onClick={() => handlePurchase('stripe')}
												disabled={purchasing !== null}
												className='flex-1 flex items-center justify-center gap-2 bg-secondary-500 text-white py-3 rounded-lg hover:bg-secondary-600 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed'
											>
												{purchasing === 'stripe' ? (
													<div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
												) : (
													<CreditCard className='w-5 h-5' />
												)}
												{purchasing === 'stripe' ? 'Processing...' : 'Credit Card'}
											</button>
											
											<button
												onClick={() => handlePurchase('paypal')}
												disabled={purchasing !== null}
												className='flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed'
											>
												{purchasing === 'paypal' ? (
													<div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
												) : (
													<div className='w-5 h-5 bg-white rounded flex items-center justify-center'>
														<span className='text-blue-600 font-bold text-xs'>PP</span>
													</div>
												)}
												{purchasing === 'paypal' ? 'Processing...' : 'PayPal'}
											</button>
										</div>
									)}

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
