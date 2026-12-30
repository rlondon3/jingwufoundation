import { useState, useEffect } from 'react';
import { Clock, Users, Star, X, Check, CreditCard } from 'lucide-react';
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
import InstructorAvatar from '../components/courses/InstructorAvatar';
import { useMembership } from '../components/membership/MembershipPanel';
import SeriesPickButton from '../components/membership/SeriesPick';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const SeriesPage = () => {
	const { user, refreshUserData } = useAuth();
	const { fetchCourseRatingSummary, ratingSummaries } = useReviews();
	const { showToast } = useToast();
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
	const [, setShowCourseModal] = useState(false);
	const [currentPage] = useState(1);
	const [coursesPerPage] = useState(9);
	const [appliedCoupon, setAppliedCoupon] = useState<CouponData | null>(null);
	const [purchasing, setPurchasing] = useState<string | null>(null);
	const [paypalCouponApplied, setPaypalCouponApplied] = useState(false);
	const [, setUserCouponCode] = useState<string>('');
	const membership = useMembership();

	/** Admin: mark a Series as the one being taught now, or not */
	const toggleCurrent = async (course: Course) => {
		try {
			await courseService.setCurrentSeries(course.id, !course.isCurrent);
			setCourses((cs) => cs.map((c) => (c.id === course.id ? { ...c, isCurrent: !course.isCurrent } : c)));
		} catch {
			showToast('Could not update the Series.', 'error');
		}
	};

	const fetchCourses = async () => {
		try {
			setLoading(true);

			// Refresh user data to get latest enrollment status
			await refreshUserData();

			const coursesData = await courseService.getAllCourses();
			// Filter to show only series (isSeries = true)
			const seriesData = coursesData.filter(
				(course) => course.isSeries === true
			);

			setCourses(seriesData);
			setError(null);

			// Fetch ratings for each series using ReviewContext
			const ratingsPromises = seriesData.map(async (course) => {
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
			navigate(`/app/course/${course.id}?from=series`);
			return;
		}

		if (isEnrolled(course.id) || isCompleted(course.id)) {
			navigate(`/app/course/${course.id}?from=series`);
		} else {
			// Show course modal for non-enrolled users
			setSelectedCourse(course);
			setShowCourseModal(true);
		}
	};

	// Pagination calculations
	const indexOfLastCourse = currentPage * coursesPerPage;
	const indexOfFirstCourse = indexOfLastCourse - coursesPerPage;
	const currentCourses = courses.slice(indexOfFirstCourse, indexOfLastCourse);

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
			alert('Please log in to enroll in this series.');
			return;
		}

		if (selectedCourse.pricing?.regular === undefined) {
			alert('Series pricing information is not available.');
			return;
		}

		try {
			if (isFree(selectedCourse)) {
				// Free series - direct enrollment
				await courseService.enrollInCourse(String(user.id), selectedCourse.id);
				await refreshUserData();
				setSelectedCourse(null);
				alert('Successfully enrolled in the series!');
			} else {
				await stripeService.purchaseCourse(
					parseInt(selectedCourse.id),
					selectedCourse.pricing.regular,
					appliedCoupon?.id
				);
				// Modal will close when user returns from Stripe
			}
		} catch (error) {
			console.error('Error enrolling in series:', error);
			alert('Failed to enroll in series. Please try again.');
		}
	};

	const handlePurchase = async (paymentMethod: 'stripe' | 'paypal') => {
		if (!selectedCourse || !user?.id) {
			alert('Please log in to enroll in this series.');
			return;
		}

		if (selectedCourse.pricing?.regular === undefined) {
			alert('Series pricing information is not available.');
			return;
		}

		try {
			setPurchasing(paymentMethod);

			if (paymentMethod === 'paypal') {
				// The server applies the coupon to the course's own price
				await paypalService.purchaseCourse(
					parseInt(selectedCourse.id),
					selectedCourse.pricing.regular,
					paypalCouponApplied && appliedCoupon ? appliedCoupon.id : undefined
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
					<h1 className='text-2xl font-bold'>Available Series</h1>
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
											d='M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10'
										/>
									</svg>
								</div>
								<h3 className='text-lg font-medium text-gray-900 mb-2'>
									No series available
								</h3>
								<p className='text-gray-500 max-w-md'>
									No course series have been published yet. Check back soon for
									new learning series!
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
										whileHover={{ scale: 1.02 }}
										onClick={() => handleCourseClick(course)}
										className={`bg-white rounded-lg border overflow-hidden hover:shadow-md transition-all cursor-pointer ${
											highlightedCourseId === course.id
												? 'border-secondary-500 border-2 shadow-lg ring-2 ring-secondary-200 bg-secondary-50'
												: 'border-gray-200'
										}`}
									>
										<div className='flex flex-col'>
											<motion.div
												className='w-full h-44 shrink-0 overflow-hidden'
												whileHover={{ scale: 1.1 }}
											>
												<img
													src={course.thumbnail || logo}
													alt={course.title}
													className='w-full h-full object-cover'
												/>
											</motion.div>
											<motion.div
												className='flex-1 min-w-0 p-4 sm:p-6'
												initial={{ opacity: 0.9, y: 5 }}
												whileHover={{ opacity: 1, y: 0 }}
											>
												<div className='flex items-start justify-between'>
													<div className='flex-1 min-w-0 pr-3'>
														<p className='m-0 mb-1'>
															{course.isCurrent ? (
																<span className='inline-block px-2.5 py-0.5 rounded-full bg-secondary-500 text-white text-xs font-semibold uppercase tracking-wide'>
																	Now teaching
																</span>
															) : (
																<span className='inline-block px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold uppercase tracking-wide'>
																	Released
																</span>
															)}
														</p>
														<h2 className='text-xl font-semibold mb-2'>
															{course.title}
														</h2>
														<div className='mb-4'>
															{course.description && course.description.length > 100 
																? (course.learningObjectives && course.learningObjectives.length > 0 
																	? <p className="text-gray-600">{course.learningObjectives[0]}</p>
																	: <CourseDescription content={course.description} className="text-gray-600" />)
																: <CourseDescription content={course.description} className="text-gray-600" />}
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

												<div className='flex flex-wrap items-end justify-between gap-3'>
													<div className='flex items-center gap-2'>
														<InstructorAvatar src={course.instructorAvatar} alt={course.instructor} className='w-8 h-8 shrink-0' />
														<span className='text-sm font-medium'>
															{course.instructor}
														</span>
													</div>

													{isAdmin ? (
														<div className='flex flex-wrap justify-end gap-2'>
															<button
																type='button'
																aria-pressed={!!course.isCurrent}
																className={`px-4 py-2 rounded-lg border font-medium transition-colors ${
																	course.isCurrent
																		? 'border-secondary-500 bg-secondary-50 text-secondary-800 hover:bg-secondary-100'
																		: 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
																}`}
																onClick={(e) => {
																	e.stopPropagation();
																	toggleCurrent(course);
																}}
															>
																{course.isCurrent ? 'Now teaching ✓' : 'Mark as now teaching'}
															</button>
															<button
																className='px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium'
																onClick={(e) => {
																	e.stopPropagation();
																	navigate(`/app/course/${course.id}?from=series`);
																}}
															>
																Preview Course
															</button>
														</div>
													) : (
														isCompleted(course.id) || isEnrolled(course.id) ? (
															<div className='text-right'>
																{/* A Series they left: picking it again opens what came out since */}
																{membership.info?.series?.kept?.includes(Number(course.id)) && (
																	<SeriesPickButton
																		className='mb-3'
																		series={course}
																		info={membership.info}
																		onPicked={() => {
																			membership.reload();
																			fetchCourses();
																		}}
																	/>
																)}
																{isCompleted(course.id) ? (
																	<span className='px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium'>
																		Completed
																	</span>
																) : (
																	<span className='px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-medium'>
																		Currently Enrolled
																	</span>
																)}
															</div>
														) : (
															<div className='text-right'>
																<SeriesPickButton
																	className='mb-3'
																	series={course}
																	info={membership.info}
																	onPicked={() => {
																		membership.reload();
																		fetchCourses();
																	}}
																/>
																<div className='mb-2'>
																	<span className='text-lg font-bold text-secondary-500'>
																		{isEnrolled(course.id) || isCompleted(course.id) 
																			? 'Purchased' 
																			: formatPrice(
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
												? 'Enroll in Free Series'
												: 'Enroll in Series'}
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
																	const originalPrice = selectedCourse.pricing.regular;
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
													<CouponInput
														onCouponApply={handleCouponApply}
														originalPrice={selectedCourse.pricing.regular}
														className="max-w-md mx-auto"
													/>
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

export default SeriesPage;
