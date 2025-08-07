import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CourseCard from '../components/dashboard/CourseCard';
import ConsultationCard from '../components/dashboard/ConsultationCard';
import SubscriptionCard from '../components/dashboard/SubscriptionCard';
import type { Course } from '../types';
import newsService, { NewsItem } from '../services/newsService';
import quotesData from '../data/quotes.json';
import { useAuth } from '../contexts/AuthContext';
import courseService from '../services/courseService';
import bookingService, { Booking } from '../services/bookingService';
import subscriptionService, { SubscriptionInfo } from '../services/subscriptionService';

const StudentPage = () => {
	const { user } = useAuth(); // Get user from AuthContext
	const [courses, setCourses] = useState<Course[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [currentQuote, setCurrentQuote] = useState(quotesData.quotes[0]);
	const [loginTime] = useState(new Date());
	
	// Announcements state
	const [currentAnnouncementIndex, setCurrentAnnouncementIndex] = useState(0);
	const announcements = [
		"Be sure to check out resources for supplementary materials such as manuals, videos, and articles",
		"AI Sifu is available in each course. Click the widget and let AI Sifu answer your questions",
		"Enroll in a class today, and start your practice"
	];
	const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
	const [newsData, setNewsData] = useState<NewsItem[]>([]);
	const [loadingNews, setLoadingNews] = useState(true);
	const [currentNewsPage, setCurrentNewsPage] = useState(0);
	const newsPerPage = 3;

	// Q&A Bookings state
	const [userBookings, setUserBookings] = useState<Booking[]>([]);
	const [loadingBookings, setLoadingBookings] = useState(true);

	// User subscriptions state
	const [userSubscriptions, setUserSubscriptions] = useState<SubscriptionInfo[]>([]);
	const [loadingSubscriptions, setLoadingSubscriptions] = useState(true);

	// Fetch user's active subscriptions
	const fetchUserSubscriptions = async () => {
		if (!user?.id) {
			setUserSubscriptions([]);
			setLoadingSubscriptions(false);
			return;
		}

		try {
			setLoadingSubscriptions(true);
			const subscriptions = await subscriptionService.getUserSubscriptions();
			
			// Filter for only active subscriptions
			const activeSubscriptions = subscriptions.filter(sub => sub.status === 'active');
			setUserSubscriptions(activeSubscriptions);
		} catch (error) {
			console.error('Error fetching user subscriptions:', error);
			setUserSubscriptions([]);
		} finally {
			setLoadingSubscriptions(false);
		}
	};

	// Fetch user's Q&A bookings
	const fetchUserBookings = async () => {
		if (!user?.id) {
			setUserBookings([]);
			setLoadingBookings(false);
			return;
		}

		try {
			setLoadingBookings(true);
			const bookings = await bookingService.getUserBookings(parseInt(user.id));
			
			// Filter for Q&A bookings (not workshop/private_class) and future bookings only
			const qaBookings = bookings.filter(booking => {
				const isQABooking = ['written_guidance', 'video_review', 'live_consultation', 'intensive_mentorship'].includes(booking.appointment_type);
				const bookingDate = new Date(booking.start_time);
				const now = new Date();
				const isFuture = bookingDate > now;
				
				return isQABooking && isFuture && booking.status !== 'cancelled';
			});

			setUserBookings(qaBookings);
		} catch (error) {
			console.error('Error fetching user bookings:', error);
			setUserBookings([]);
		} finally {
			setLoadingBookings(false);
		}
	};

	// Fetch courses and news from API
	useEffect(() => {
		const fetchData = async () => {
			try {
				setLoading(true);
				setLoadingNews(true);
				const [coursesData, news] = await Promise.all([
					courseService.getAllCourses(),
					newsService.getAllNews(),
				]);
				setCourses(coursesData);
				setNewsData(news);
				setCurrentNewsPage(0); // Reset to first page when news data updates
				setError(null);
			} catch (err) {
				console.error('Failed to fetch data:', err);
				setError('Failed to load data. Please try again later.');
			} finally {
				setLoading(false);
				setLoadingNews(false);
			}
		};

		fetchData();
		fetchUserBookings(); // Also fetch user bookings
		fetchUserSubscriptions(); // Also fetch user subscriptions
	}, [user?.id]);

	// Get user's current courses from AuthContext user data - fix type mismatch
	const [userCourses, setUserCourses] = useState<Course[]>([]);

	// Update user courses when courses or user data changes
	useEffect(() => {
		const updateUserCoursesWithProgress = async () => {
			if (user?.current_courses && courses.length > 0 && user.id) {
				// Filter enrolled courses
				const enrolledCourses = courses.filter((course) =>
					user.current_courses!.some(
						(userCourseId) => String(userCourseId) === String(course.id)
					)
				);

				// Fetch progress data for each enrolled course
				const coursesWithProgress = await Promise.all(
					enrolledCourses.map(async (course) => {
						try {
							// Get user's lesson progress for this course
							const completedLessons =
								await courseService.getUserLessonProgress(
									user.id!.toString(),
									course.id
								);
							const totalLessons = course.totalLessons;

							// Update course with real progress data
							return {
								...course,
								completedLessons: completedLessons.length,
								totalLessons: totalLessons,
							};
						} catch (error) {
							console.error(
								`Error fetching progress for course ${course.id}:`,
								error
							);
							// Return course with default progress if API fails
							return course;
						}
					})
				);

				setUserCourses(coursesWithProgress);
			} else {
				setUserCourses([]);
			}
		};

		updateUserCoursesWithProgress();
	}, [courses, user?.current_courses, user?.id]);

	useEffect(() => {
		const randomQuote =
			quotesData.quotes[Math.floor(Math.random() * quotesData.quotes.length)];
		setCurrentQuote(randomQuote);
	}, []);

	// Rotate announcements every 5 seconds
	useEffect(() => {
		const interval = setInterval(() => {
			setCurrentAnnouncementIndex((prevIndex) => 
				(prevIndex + 1) % announcements.length
			);
		}, 5000);

		return () => clearInterval(interval);
	}, [announcements.length]);

	const formatDate = (date: Date) => {
		return new Intl.DateTimeFormat('en-US', {
			weekday: 'long',
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		}).format(date);
	};


	// Calculate pagination for news
	const totalNewsPages = Math.ceil(newsData.length / newsPerPage);
	const startIndex = currentNewsPage * newsPerPage;
	const endIndex = startIndex + newsPerPage;
	const currentNewsItems = newsData.slice(startIndex, endIndex);

	const goToNextNewsPage = () => {
		if (currentNewsPage < totalNewsPages - 1) {
			setCurrentNewsPage(currentNewsPage + 1);
		}
	};

	const goToPrevNewsPage = () => {
		if (currentNewsPage > 0) {
			setCurrentNewsPage(currentNewsPage - 1);
		}
	};

	return (
		<div className='p-6'>
			<div className='max-w-6xl mx-auto'>
				<div className='mb-8'>
					<h1 className='text-3xl font-bold mb-2'>Welcome, {user?.name}</h1>
					<p className='text-gray-600'>Logged in at {formatDate(loginTime)}</p>
				</div>

				<div className='border-2 border-primary-200 rounded-lg p-8 mb-8'>
					<div className='max-w-3xl'>
						<p className='text-lg font-medium mb-3 text-primary-800'>
							{currentQuote.text}
						</p>
						<p className='chinese-quote text-primary-600'>
							{currentQuote.chinese}
						</p>
						<p className='text-sm text-primary-700 mt-4'>
							— {currentQuote.author},{' '}
							<span className='italic'>{currentQuote.source}</span>
						</p>
					</div>
				</div>

				<div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
					<div className='lg:col-span-2'>
						{/* Active Subscriptions Section */}
						{userSubscriptions.length > 0 && (
							<div className='mb-8'>
								<div className='flex items-center justify-between mb-6'>
									<h2 className='text-xl font-semibold'>
										{userSubscriptions.length === 1 ? 'Active Subscription' : 'Active Subscriptions'}
									</h2>
								</div>

								{loadingSubscriptions && (
									<div className='flex justify-center items-center h-32'>
										<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500'></div>
									</div>
								)}

								{!loadingSubscriptions && (
									<div className='space-y-4'>
										{userSubscriptions.map((subscription) => (
											<SubscriptionCard
												key={subscription.id}
												subscription={subscription}
												onSubscriptionUpdated={fetchUserSubscriptions}
											/>
										))}
									</div>
								)}
							</div>
						)}

						{/* Q&A Bookings Section */}
						{userBookings.length > 0 && (
							<div className='mb-8'>
								<div className='flex items-center justify-between mb-6'>
									<h2 className='text-xl font-semibold'>
										{userBookings.length === 1 ? 'Upcoming Q&A Session' : 'Upcoming Q&A Sessions'}
									</h2>
								</div>

								{loadingBookings && (
									<div className='flex justify-center items-center h-32'>
										<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500'></div>
									</div>
								)}

								{!loadingBookings && (
									<div className='space-y-4'>
										{userBookings.map((booking) => (
											<ConsultationCard
												key={booking.id}
												booking={booking}
												onBookingUpdated={fetchUserBookings}
											/>
										))}
									</div>
								)}
							</div>
						)}

						<div className='mb-8'>
							<div className='flex items-center justify-between mb-6'>
								<h2 className='text-xl font-semibold'>
									{userCourses.length === 0
										? 'Currently Not Enrolled'
										: userCourses.length === 1
										? 'Current Course'
										: 'Current Courses'}
								</h2>
							</div>

							{loading && (
								<div className='flex justify-center items-center h-32'>
									<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500'></div>
								</div>
							)}

							{error && (
								<div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6'>
									<span className='block sm:inline'>{error}</span>
								</div>
							)}

							{!loading && !error && userCourses.length === 0 ? (
								<div className='bg-white rounded-lg border border-gray-200 p-6 text-center'>
									<p className='text-gray-500 mb-4'>
										You are not currently enrolled in any courses.
									</p>
									<p className='text-sm text-gray-600'>
										Explore our course catalog to start your journey.
									</p>
								</div>
							) : (
								!loading &&
								!error && (
									<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
										{userCourses.map((course) => (
											<CourseCard
												key={course.id}
												course={course}
											/>
										))}
									</div>
								)
							)}
						</div>
					</div>

					<div>
						{/* Announcements Section */}
						<div className='mb-8'>
							<div className='flex items-center justify-between mb-6'>
								<h2 className='text-xl font-semibold'>Announcements</h2>
							</div>
							<AnimatePresence mode="wait">
								<motion.div
									key={currentAnnouncementIndex}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, y: -20 }}
									transition={{ duration: 0.5 }}
									className='bg-white border border-primary-300 rounded-lg p-4 shadow-sm'
								>
									<div className='flex items-center justify-center'>
										<p className='text-center text-gray-900 font-medium'>
											{announcements[currentAnnouncementIndex]}
										</p>
									</div>
								</motion.div>
							</AnimatePresence>
						</div>

						<div className='flex items-center justify-between mb-6'>
							<h2 className='text-xl font-semibold'>News & Updates</h2>
							{newsData.length > newsPerPage && (
								<div className='flex items-center gap-2 text-sm text-gray-600'>
									<span>
										{startIndex + 1}-{Math.min(endIndex, newsData.length)} of{' '}
										{newsData.length}
									</span>
									<div className='flex gap-1'>
										<button
											onClick={goToPrevNewsPage}
											disabled={currentNewsPage === 0}
											className='p-1 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed'
											title='Previous news'
										>
											<svg
												className='w-4 h-4'
												fill='none'
												stroke='currentColor'
												viewBox='0 0 24 24'
											>
												<path
													strokeLinecap='round'
													strokeLinejoin='round'
													strokeWidth={2}
													d='M15 19l-7-7 7-7'
												/>
											</svg>
										</button>
										<button
											onClick={goToNextNewsPage}
											disabled={currentNewsPage >= totalNewsPages - 1}
											className='p-1 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed'
											title='Next news'
										>
											<svg
												className='w-4 h-4'
												fill='none'
												stroke='currentColor'
												viewBox='0 0 24 24'
											>
												<path
													strokeLinecap='round'
													strokeLinejoin='round'
													strokeWidth={2}
													d='M9 5l7 7-7 7'
												/>
											</svg>
										</button>
									</div>
								</div>
							)}
						</div>
						{loadingNews ? (
							<div className='bg-white rounded-lg border border-gray-200 p-4'>
								<div className='flex justify-center items-center h-16'>
									<div className='animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-primary-500'></div>
								</div>
							</div>
						) : (
							<div className='bg-white rounded-lg border border-gray-200 divide-y divide-gray-200'>
								{currentNewsItems.map((update) => (
									<motion.button
										key={update.id}
										className='p-4 w-full text-left hover:bg-gray-50 transition-colors'
										onClick={() => setSelectedNews(update)}
										whileHover={{ scale: 1.02 }}
										whileTap={{ scale: 0.98 }}
									>
										<div className='flex items-center gap-2 mb-2'>
											<span className='text-sm text-gray-500'>
												{new Date(update.created_at).toLocaleDateString()}
											</span>
											{update.is_important && (
												<span className='px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full'>
													Important
												</span>
											)}
										</div>
										<div className='flex gap-3'>
											{update.thumbnail_url && (
												<img
													src={update.thumbnail_url}
													alt={update.title}
													className='w-12 h-12 object-cover rounded border flex-shrink-0'
												/>
											)}
											<div className='flex-1'>
												<h3 className='font-medium mb-1'>{update.title}</h3>
												<p className='text-sm text-gray-600'>
													{update.description.length > 100
														? update.description.substring(0, 100) + '...'
														: update.description}
												</p>
												<p className='text-sm text-gray-500 mt-2'>
													By {update.author_name}
												</p>
											</div>
										</div>
									</motion.button>
								))}
							</div>
						)}
					</div>
				</div>
			</div>

			<AnimatePresence>
				{selectedNews && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-6'
						onClick={(e) => {
							if (e.target === e.currentTarget) {
								setSelectedNews(null);
							}
						}}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className='bg-white rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col'
						>
							<div className='flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0'>
								<div>
									<div className='flex items-center gap-2 mb-1'>
										<span className='text-sm text-gray-500'>
											{new Date(selectedNews.created_at).toLocaleDateString()}
										</span>
										{selectedNews.is_important && (
											<span className='px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full'>
												Important
											</span>
										)}
									</div>
									<h2 className='text-xl font-semibold'>
										{selectedNews.title}
									</h2>
								</div>
								<button
									onClick={() => setSelectedNews(null)}
									className='text-gray-400 hover:text-gray-600 transition-colors'
								>
									<X className='w-6 h-6' />
								</button>
							</div>
							<div className='p-6 overflow-y-auto'>
								{selectedNews.thumbnail_url && (
									<div className='mb-4'>
										<img
											src={selectedNews.thumbnail_url}
											alt={selectedNews.title}
											className='w-full max-w-sm h-48 object-cover mx-auto rounded-lg border'
										/>
									</div>
								)}
								<div className='mb-4'>
									<p className='text-gray-700 mb-3'>
										{selectedNews.description}
									</p>
									<div className='text-gray-600 whitespace-pre-wrap'>
										{selectedNews.body}
									</div>
								</div>
								{selectedNews.tags && selectedNews.tags.length > 0 && (
									<div className='mb-4'>
										<div className='flex flex-wrap gap-2'>
											{selectedNews.tags.map((tag, index) => (
												<span
													key={index}
													className='px-2 py-1 bg-primary-100 text-primary-800 text-xs rounded-full'
												>
													{tag}
												</span>
											))}
										</div>
									</div>
								)}
								<p className='text-sm text-gray-500'>
									Posted by {selectedNews.author_name}
								</p>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
};

export default StudentPage;
