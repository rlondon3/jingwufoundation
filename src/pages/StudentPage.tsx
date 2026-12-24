import { useState, useEffect } from 'react';
import NewsBody from '../components/news/NewsBody';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import CourseCard from '../components/dashboard/CourseCard';
import { FeaturedPlaylistVideo, PlaylistsCard, usePlaylists } from '../components/playlists/DashboardPlaylists';
import ConfirmEmailBanner from '../components/playlists/ConfirmEmailBanner';
import ConsultationCard from '../components/dashboard/ConsultationCard';
import SubscriptionCard from '../components/dashboard/SubscriptionCard';
import MembershipPanel, { useMembership } from '../components/membership/MembershipPanel';
import { PENDING_JOIN_KEY } from '../services/membershipService';
import type { Course } from '../types';
import newsService, { NewsItem } from '../services/newsService';
import quotesData from '../data/quotes.json';
import { useAuth } from '../contexts/AuthContext';
import courseService from '../services/courseService';
import bookingService, { Booking } from '../services/bookingService';
import subscriptionService, {
	SubscriptionInfo,
} from '../services/subscriptionService';
import coursePreviewService, { CoursePreview } from '../services/coursePreviewService';
import VideoFeedback from '../components/membership/VideoFeedback';
import PlatformReviewPrompt from '../components/elearning/PlatformReviewPrompt';
import couponService, { Coupon } from '../services/couponService';
import RichContent from '../components/common/RichContent';

// Utility functions for video URL handling
const getYouTubeVideoId = (url: string): string | null => {
	const patterns = [
		/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
		/youtube\.com\/v\/([^&\n?#]+)/,
		/youtube\.com\/.*[?&]v=([^&\n?#]+)/
	];
	
	for (const pattern of patterns) {
		const match = url.match(pattern);
		if (match) {
			return match[1];
		}
	}
	return null;
};

const isDirectVideoUrl = (url: string): boolean => {
	// Check for direct video file extensions
	const videoExtensions = ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.ogg'];
	const lowerUrl = url.toLowerCase();
	
	// Check if URL ends with video extension or contains Cloudinary video patterns
	return videoExtensions.some(ext => lowerUrl.includes(ext)) || 
		   lowerUrl.includes('cloudinary.com') ||
		   lowerUrl.includes('video/upload');
};

const getVideoType = (url: string): 'youtube' | 'direct' | 'link' => {
	if (getYouTubeVideoId(url)) return 'youtube';
	if (isDirectVideoUrl(url)) return 'direct';
	return 'link';
};

/** When a news item went out: its publish date, or when it was written */
const newsDate = (n: NewsItem) => n.publish_at || n.created_at;
const newsTime = (n: NewsItem) => new Date(newsDate(n)).getTime() || 0;

const StudentPage = () => {
	const { user } = useAuth(); // Get user from AuthContext
	const navigate = useNavigate();
	const [courses, setCourses] = useState<Course[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const membership = useMembership();
	// The Series Pass has its own page: old /app#series-pass links, and a plan
	// picked before signing up (PENDING_JOIN_KEY), open it
	useEffect(() => {
		let pending = false;
		try {
			pending = !!localStorage.getItem(PENDING_JOIN_KEY);
		} catch {
			pending = false;
		}
		if (window.location.hash === '#series-pass' || pending) navigate('/app/series-pass', { replace: true });
	}, [navigate]);
	const [currentQuote, setCurrentQuote] = useState(quotesData.quotes[0]);
	const [loginTime] = useState(new Date());

	const playlists = usePlaylists();

	// Announcements state
	const [currentAnnouncementIndex, setCurrentAnnouncementIndex] = useState(0);
	const announcements = [
		'Be sure to check out resources for supplementary materials such as manuals, videos, and articles.',
		'Enroll in a class today, and start your practice!',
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
	const [userSubscriptions, setUserSubscriptions] = useState<
		SubscriptionInfo[]
	>([]);
	const [loadingSubscriptions, setLoadingSubscriptions] = useState(true);

	// Course preview state
	const [coursePreviews, setCoursePreviews] = useState<CoursePreview[]>([]);
	const [loadingPreviews, setLoadingPreviews] = useState(true);

	// Coupon state
	const [activeCoupons, setActiveCoupons] = useState<Coupon[]>([]);
	const [, setLoadingCoupons] = useState(true);

	// Fetch active course previews
	const fetchCoursePreviews = async () => {
		try {
			setLoadingPreviews(true);
			const previews = await coursePreviewService.getActivePreviews();
			setCoursePreviews(previews);
		} catch (error) {
			console.error('Error fetching course previews:', error);
			setCoursePreviews([]);
		} finally {
			setLoadingPreviews(false);
		}
	};

	// Fetch active coupons
	const fetchActiveCoupons = async () => {
		try {
			setLoadingCoupons(true);
			const coupons = await couponService.getActiveCoupons();
			setActiveCoupons(coupons);
		} catch (error) {
			console.error('Error fetching active coupons:', error);
			setActiveCoupons([]);
		} finally {
			setLoadingCoupons(false);
		}
	};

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
			const activeSubscriptions = subscriptions.filter(
				(sub) => sub.status === 'active'
			);
			setUserSubscriptions(activeSubscriptions);
			
			// Refresh bookings after subscriptions are updated to prevent duplication
			await fetchUserBookings(activeSubscriptions);
		} catch (error) {
			console.error('Error fetching user subscriptions:', error);
			setUserSubscriptions([]);
		} finally {
			setLoadingSubscriptions(false);
		}
	};

	// Fetch user's Q&A bookings
	const fetchUserBookings = async (subscriptions?: SubscriptionInfo[]) => {
		// Use provided subscriptions or current state
		const currentSubscriptions = subscriptions || userSubscriptions;
		if (!user?.id) {
			setUserBookings([]);
			setLoadingBookings(false);
			return;
		}

		try {
			setLoadingBookings(true);
			const bookings = await bookingService.getUserBookings(parseInt(String(user.id)));

			// Filter for Q&A bookings (not workshop/private_class)
			const qaBookings = bookings.filter((booking) => {
				const isQABooking = [
					'written_guidance',
					'video_review',
					'live_consultation',
					'intensive_mentorship',
				].includes(booking.appointment_type);
				
				// For intensive mentorship, only show if no active subscription exists
				// This prevents dashboard duplication
				if (booking.appointment_type === 'intensive_mentorship') {
					const hasActiveIntensiveSub = currentSubscriptions.some(
						sub => sub.subscription_type === 'intensive_mentorship' && sub.status === 'active'
					);
					// Only show booking if no active subscription (prevents duplication)
					return isQABooking && booking.status !== 'cancelled' && !hasActiveIntensiveSub;
				}
				
				// For other bookings, only show future ones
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
				// Newest first, by the date each item shows
				setNewsData([...news].sort((a, b) => newsTime(b) - newsTime(a)));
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
		fetchUserSubscriptions(); // Fetch subscriptions first (this will also fetch bookings)
		fetchCoursePreviews(); // Also fetch course previews
		fetchActiveCoupons(); // Fetch active coupons
	}, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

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
			setCurrentAnnouncementIndex(
				(prevIndex) => (prevIndex + 1) % announcements.length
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

	// Function to handle course enrollment navigation
	const handleEnrollClick = (courseId: number) => {
		// Navigate to courses page with courseId as URL parameter to auto-open purchase modal
		navigate(`/app/courses?enroll=${courseId}`);
	};

	return (
		<div className='p-6'>
			<div className='max-w-6xl mx-auto'>
				<div className='mb-8'>
					<h1 className='text-3xl font-bold mb-2'>Welcome, {user?.name}</h1>
					<p className='text-gray-600 mb-1'>Logged in at {formatDate(loginTime)}</p>
					<p className='text-sm text-gray-500'>
						Having issues?{' '}
						<Link to='/app/support' className='font-medium text-primary-700 hover:underline'>
							Contact us
						</Link>
					</p>
				</div>

				<ConfirmEmailBanner />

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
						{/* Series Pass: the member's Pass, or the offer to join (under the quote) */}
						{membership.info?.membership?.has_access ? (
							<div className='mb-8'>
								<MembershipPanel info={membership.info} onMembership={membership.setMembership} variant='dashboard' />
							</div>
						) : (
							// Not a member: the plans are on their own page
							(membership.info?.available || membership.info?.yearly_available) && (
								<Link
									to='/app/series-pass'
									className='mb-8 flex items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm no-underline hover:border-secondary-400'
								>
									<span>
										<span className='block text-sm font-semibold uppercase tracking-wide text-secondary-700'>Series Pass</span>
										<span className='mt-1 block text-gray-700'>Every playlist and Series, Q&amp;A with the instructor, ebooks and courses.</span>
									</span>
									<span className='shrink-0 rounded-lg bg-secondary-600 px-4 py-2 text-sm font-medium text-white'>See the plans</span>
								</Link>
							)
						)}
						{/* Yearly Series Pass: video feedback (nothing for others) */}
						<VideoFeedback />
						{/* Asked for a review of the platform (trigger or admin request) */}
						<PlatformReviewPrompt />

						{/* Active Subscriptions Section */}
						{userSubscriptions.length > 0 && (
							<div className='mb-8'>
								<div className='flex items-center justify-between mb-6'>
									<h2 className='text-xl font-semibold'>
										{userSubscriptions.length === 1
											? 'Active Subscription'
											: 'Active Subscriptions'}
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
										{userBookings.length === 1
											? 'Upcoming Q&A Session'
											: 'Upcoming Q&A Sessions'}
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
										? 'Enroll Today'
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
								<div className='space-y-6'>
									{loadingPreviews ? (
										<div className='bg-white rounded-lg border border-gray-200 p-6 text-center'>
											<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mx-auto mb-4'></div>
											<p className='text-gray-500'>Loading course previews...</p>
										</div>
									) : coursePreviews.length > 0 ? (
										coursePreviews.map((preview) => {
											const videoType = getVideoType(preview.url);
											const youtubeId = videoType === 'youtube' ? getYouTubeVideoId(preview.url) : null;
											
											return (
												<div key={preview.id} className='bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm'>
													{/* Video Embed Section */}
													{videoType === 'youtube' && youtubeId && (
														<div className='relative' style={{ paddingBottom: '56.25%', height: 0 }}>
															<iframe
																src={`https://www.youtube.com/embed/${youtubeId}`}
																title={preview.name}
																style={{ border: 0 }}
																allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
																allowFullScreen
																className='absolute top-0 left-0 w-full h-full'
															/>
														</div>
													)}
													
													{videoType === 'direct' && (
														<div className='relative'>
															<video
																controls
																className='w-full h-auto max-h-96'
																preload='metadata'
															>
																<source src={preview.url} type="video/mp4" />
																<source src={preview.url} type="video/webm" />
																<source src={preview.url} type="video/ogg" />
																Your browser does not support the video tag.
															</video>
														</div>
													)}
													
													<div className='p-6'>
														<div className='flex items-start justify-between mb-4'>
															<div className='flex-1'>
																<h3 className='text-lg font-semibold text-gray-900 mb-2'>
																	{preview.name}
																</h3>
																{preview.description && (
																	<RichContent html={preview.description} className='text-gray-600 mb-4' />
																)}
															</div>
														</div>
														
														{/* Not published yet: an ad only, nothing to open or buy */}
														{preview.course_published && (
														<div className='flex flex-col sm:flex-row gap-4 items-start sm:items-center'>
															{activeCoupons.length > 0 && (
																<div className='bg-primary-50 text-primary-700 px-3 py-1 rounded-full text-sm font-medium'>
																	Use code: {activeCoupons[0].code}
																</div>
															)}
															{/* CTA Button - Navigate to course enrollment */}
															<button
																onClick={() => handleEnrollClick(preview.course_id)}
																className='inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium'
															>
																{preview.cta || 'View the course'}
															</button>
														</div>
														)}
													</div>
												</div>
											);
										})
									) : (
										<div className='bg-white rounded-lg border border-gray-200 p-6 text-center'>
											<p className='text-gray-500 mb-4'>
												You are not currently enrolled in any courses.
											</p>
											<p className='text-sm text-gray-600'>
												Explore our course catalog to start your journey.
											</p>
										</div>
									)}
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

						<FeaturedPlaylistVideo state={playlists} membership={membership.info} />
					</div>

					<div>
						<PlaylistsCard state={playlists} membership={membership.info} />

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
												{new Date(newsDate(update)).toLocaleDateString()}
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

						{/* Announcements Section */}
						<div className='mt-8 mb-8'>
							<div className='flex items-center justify-between mb-6'>
								<h2 className='text-xl font-semibold'>Announcements</h2>
							</div>
							<AnimatePresence mode='wait'>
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
											{new Date(newsDate(selectedNews)).toLocaleDateString()}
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
									<NewsBody
										body={selectedNews.body}
										className='text-gray-700'
										plain={(body) => <div className='text-gray-600 whitespace-pre-wrap'>{body}</div>}
									/>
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
