import { useState, useEffect, Fragment } from 'react';
import FocusImage from '../components/common/FocusImage';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Clock, Users, CheckCircle, Play, ExternalLink, Lock, Crown } from 'lucide-react';
import courseService from '../services/courseService';
import stripeService from '../services/stripeService';
import guidedFeedbackService, {
	type FeaturedFeedback,
} from '../services/guidedFeedbackService';
import FeaturedFeedbackSection from '../components/courses/FeaturedFeedback';
import resourceService from '../services/resourceService';
import { useAuth } from '../contexts/AuthContext';
import { useReviews } from '../contexts/ReviewContext';
import { useToast } from '../contexts/ToastContext';
import CoursePlayer from '../components/course/CoursePlayer';
import CourseCompletionModal from '../components/course/CourseCompletionModal';
import StarRating from '../components/ui/StarRating';
import LeaveReviewModal from '../components/reviews/LeaveReviewModal';
import AiSifu from '../components/ai/AiSifu';
import { AI_SIFU_ENABLED } from '../constants/features';
import { CourseDescription } from '../components/admin/CourseEditor';
import PassQAButton from '../components/membership/PassQA';
import ArticleReader from '../components/blog/ArticleReader';
import { lessonDate, placeArticles, SeriesArticleRow, WeeklyNote } from '../components/course/SeriesArticles';
import { blogService, type LinkedArticle } from '../services/blogService';
import { useMembership } from '../components/membership/MembershipPanel';
import { recordOpened } from '../components/membership/ContinueLearning';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import SeriesPickButton from '../components/membership/SeriesPick';
import { passOpen } from '../components/playlists/DashboardPlaylists';
import { formatDate, formatPrice, membershipError, membershipService } from '../services/membershipService';
import type { Lesson } from '../types';
import type { RatingSummary } from '../services/ratingService';
import type {
	GuidedFeedbackResponse,
	FeedbackSession,
} from '../services/guidedFeedbackService';
import { trackEvent } from '../utils/analytics';
import InstructorAvatar from '../components/courses/InstructorAvatar';
import FeedbackNotice from '../components/feedbackLicense/FeedbackNotice';
import LazyRichTextEditor from '../components/common/LazyRichTextEditor';
const logo =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

/** Characters a reader sees in an answer (tags and spacing not counted) */
const visibleLength = (html?: string | null) =>
	(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim().length;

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
	const [courseResources, setCourseResources] = useState<any[]>([]);
	// A Series' articles, in place among its lessons, and the one being read on this page
	const [seriesArticles, setSeriesArticles] = useState<LinkedArticle[]>([]);
	const [readingArticle, setReadingArticle] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
	const [allLessons, setAllLessons] = useState<Lesson[]>([]);
	const [isEnrolled, setIsEnrolled] = useState<boolean>(false);
	const [checkingEnrollment, setCheckingEnrollment] = useState<boolean>(true);
	const [featuredFeedback, setFeaturedFeedback] = useState<FeaturedFeedback | null>(null);

	useEffect(() => {
		if (!courseId) return;
		guidedFeedbackService
			.getFeaturedFeedback(parseInt(courseId))
			.then(setFeaturedFeedback)
			.catch(() => setFeaturedFeedback(null));
	}, [courseId]);
	const [userRating, setUserRating] = useState<number>(0);
	const [overallRating, setOverallRating] = useState<RatingSummary | null>(
		null
	);
	const [hasUserReviewed, setHasUserReviewed] = useState<boolean>(false);
	const [showReviewModal, setShowReviewModal] = useState<boolean>(false);
	const [userReviewText, setUserReviewText] = useState<string>('');
	const [showCongratulationsModal, setShowCongratulationsModal] = useState<boolean>(false);

	// Guided feedback state
	const [showFeedbackModal, setShowFeedbackModal] = useState<boolean>(false);
	const [feedbackSession, setFeedbackSession] =
		useState<FeedbackSession | null>(null);
	const [feedbackResponses, setFeedbackResponses] = useState<
		GuidedFeedbackResponse[]
	>([]);
	const [submittingFeedback, setSubmittingFeedback] = useState<boolean>(false);
	const [feedbackRating, setFeedbackRating] = useState<number>(0);
	// Blocking feedback ("Block course progression"): the window can't be closed and lessons wait for it
	const [feedbackBlocking, setFeedbackBlocking] = useState<boolean>(false);
	// Blocking feedback whose form didn't load: show a retry instead of the course
	const [feedbackRetry, setFeedbackRetry] = useState<number | null>(null);

	// "Not now" on feedback that doesn't block: not asked again this browser session
	const laterKey = (pct: number) => `feedback-later-${courseId}-${pct}`;

	const openFeedback = async (pct: number, blocking: boolean) => {
		try {
			const session = await guidedFeedbackService.initiateFeedback(parseInt(courseId!), pct);
			setFeedbackSession({ ...session, trigger_percentage: pct });
			setFeedbackResponses([]);
			setFeedbackRating(0);
			setFeedbackBlocking(blocking);
			setFeedbackRetry(null);
			setShowFeedbackModal(true);
		} catch (error) {
			console.error('Could not open the course feedback:', error);
			if (blocking) {
				setFeedbackBlocking(true);
				setFeedbackRetry(pct);
			}
		}
	};

	/** Blocking feedback reached mid-session: lessons not done yet close until it's given (as the server does) */
	const lockForFeedback = (data: any) => ({
		...data,
		feedbackRequired: true,
		modules: data.modules.map((m: any) => ({
			...m,
			lessons: m.lessons.map((l: any) =>
				l.completed || l.locked ? l : { ...l, locked: true, feedbackRequired: true, content: { ...l.content, videoUrl: '', playUrl: undefined, description: '', text: '', questions: [] } }
			),
		})),
	});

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

			// Guided feedback: blocking feedback the server says is due opens a
			// window that can't be closed (lessons stay locked until it's given);
			// other feedback that's due can be put off for this session
			if (user?.id && courseId && !user.isAdmin) {
				if (courseData.feedbackRequired != null) {
					await openFeedback(courseData.feedbackRequired, true);
				} else {
					try {
						const lessonsAll = (courseData.modules || []).flatMap((m: any) => m.lessons || []);
						const done = lessonsAll.filter((l: any) => l.completed).length;
						const currentProgress = lessonsAll.length ? Math.round((done / lessonsAll.length) * 100) : 0;
						const trigger = currentProgress
							? await guidedFeedbackService.shouldTriggerFeedback(parseInt(String(user.id)), parseInt(courseId), currentProgress)
							: null;
						if (trigger && !sessionStorage.getItem(laterKey(trigger.trigger_percentage))) {
							await openFeedback(trigger.trigger_percentage, false);
						}
					} catch (error) {
						console.error('Error checking for feedback triggers on course entry:', error);
					}
				}
			}

			// Build flattened lessons array for navigation
			if (courseData && courseData.modules) {
				const lessons: Lesson[] = [];
				courseData.modules.forEach((module: any) => {
					if (module.lessons) {
						// Lessons not released yet (monthly Pass) can't be opened
						lessons.push(...module.lessons.filter((l: Lesson) => !l.locked));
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
				} catch (enrollmentError) {
					console.error('Error checking user enrollment:', enrollmentError);
					setIsEnrolled(false);
				} finally {
					setCheckingEnrollment(false);
				}
			}

			// Allow access to all courses - unpublished courses will show "Under Construction"

			// Fetch course resources
			try {
				const resources = await resourceService.getResourcesByCourse(parseInt(courseId!));
				setCourseResources(resources);
			} catch (resourceError) {
				console.error('Error fetching course resources:', resourceError);
				setCourseResources([]);
			}

			// Fetch rating data
			await fetchRatingData();
		} catch (error) {
			console.error('Error fetching course:', error);
			setError('Failed to load course data. Please try again later.');
		} finally {
			setLoading(false);
		}
	};

	// Remember the lesson they opened (the Series Pass card's "pick up where you left off")
	useEffect(() => {
		if (currentLesson && !currentLesson.locked && user?.id && !user?.isAdmin) recordOpened('lesson', currentLesson.id);
	}, [currentLesson?.id]); // eslint-disable-line react-hooks/exhaustive-deps

	// Monthly Series Pass: take this course as the member's chosen course
	const membership = useMembership();
	const passCourses = membership.info?.courses;
	const currentChoice = passCourses?.choices.find((c) => c.is_current);
	const [choosing, setChoosing] = useState(false);
	const [confirmSwitch, setConfirmSwitch] = useState(false);
	const chooseWithPass = async () => {
		if (!courseId) return;
		setChoosing(true);
		try {
			await membershipService.chooseCourse(Number(courseId));
			showToast('Your first module is open. A new one opens each month.', 'success');
			membership.reload();
			await fetchCourse();
		} catch (err) {
			showToast(membershipError(err, 'Could not choose this course.'), 'error');
		} finally {
			setChoosing(false);
			setConfirmSwitch(false);
		}
	};

	const thisChoice = passCourses?.choices.find((c) => String(c.course_id) === String(courseId));
	const passChooser = course?.isSeries ? (
		course?.isPublished && !course?.comingSoon && (
			<SeriesPickButton
				className='mt-3'
				series={{ id: courseId!, title: course.title }}
				info={membership.info}
				onPicked={() => {
					membership.reload();
					fetchCourse();
				}}
			/>
		)
	) : passCourses && course?.isPublished && !course?.comingSoon && (
										<div className='mt-3'>
											<button
												type='button'
												onClick={() => (currentChoice ? setConfirmSwitch(true) : chooseWithPass())}
												disabled={choosing || (!!currentChoice && passCourses.switches_left <= 0)}
												className='inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-primary-300 bg-white text-primary-800 font-medium hover:bg-primary-50 disabled:opacity-60'
											>
												<Crown className='w-4 h-4 text-secondary-600' />
												{currentChoice
													? thisChoice
														? 'Continue this course with my Pass'
														: 'Switch to this course with my Pass'
													: 'Take this course with my Pass'}
											</button>
											<p className='m-0 mt-1 text-xs text-gray-500'>
												{currentChoice
													? passCourses.switches_left > 0
														? `${passCourses.switches_left} of 3 switches left this year`
														: `No switches left until ${passCourses.next_switch_at ? formatDate(passCourses.next_switch_at) : 'later'}`
													: 'One module now, a new one each month'}
											</p>
											<ConfirmDialog
												isOpen={confirmSwitch}
												title='Switch your Pass course?'
												message={`${currentChoice?.title} keeps the ${currentChoice?.released_modules} module${currentChoice?.released_modules === 1 ? '' : 's'} you have, but stops opening new ones. ${thisChoice ? `This course picks up at its ${thisChoice.released_modules} released modules.` : 'This course starts with its first module.'} You have ${passCourses.switches_left} of 3 switches left this year.`}
												confirmText={choosing ? 'Switching…' : 'Switch course'}
												cancelText='Keep my course'
												onConfirm={chooseWithPass}
												onCancel={() => setConfirmSwitch(false)}
											/>
										</div>
	);

	// Members the course (or Series) is open to, and the admin
	const canOpenLessons = !!(user?.isAdmin || isEnrolled) && !!(course?.isPublished || user?.isAdmin);
	// A Series' free videos open for every signed-in member too
	const mayOpen = (lesson: Lesson) => !lesson.locked && (canOpenLessons || (!!lesson.free && !!course?.isPublished && !!user?.id));
	// The lessons the player moves between: all of them, or just the free videos
	const playerLessons = canOpenLessons ? allLessons : allLessons.filter((l) => l.free);

	const handleLessonClick = (lesson: Lesson) => {
		if (!mayOpen(lesson)) return;
		setCurrentLesson(lesson);
		// Update URL with lesson parameter
		const newSearchParams = new URLSearchParams(searchParams);
		newSearchParams.set('lesson', lesson.id);
		setSearchParams(newSearchParams);
		
		// Track lesson start
		trackEvent('lesson_start', {
			course_id: courseId,
			course_title: course?.title,
			lesson_id: lesson.id,
			lesson_title: lesson.title
		});
	};

	// Leave the player for the full course page (and stay there)
	const handleLessonClose = () => {
		setCurrentLesson(null);
		const newSearchParams = new URLSearchParams(searchParams);
		newSearchParams.delete('lesson');
		newSearchParams.set('view', 'overview');
		setSearchParams(newSearchParams);
		window.scrollTo({ top: 0 });
	};

	// The lesson to pick up at: the first one not done yet
	const nextLessonToTake = () => allLessons.find((l) => !l.completed) || allLessons[0];

	// Enrolled members (and admins, previewing) go straight into the player
	useEffect(() => {
		if (loading || checkingEnrollment || !course || currentLesson) return;
		if (searchParams.get('lesson') || searchParams.get('view') === 'overview') return;
		if (!(user?.isAdmin || isEnrolled) || !(course.isPublished || user?.isAdmin)) return;
		const target = nextLessonToTake();
		if (!target) return;
		setCurrentLesson(target);
		const params = new URLSearchParams(searchParams);
		params.set('lesson', target.id);
		setSearchParams(params, { replace: true });
	}, [loading, checkingEnrollment, course, isEnrolled, allLessons]); // eslint-disable-line react-hooks/exhaustive-deps

	// Browser back/forward between lessons
	useEffect(() => {
		const id = searchParams.get('lesson');
		if (!id) {
			if (currentLesson) setCurrentLesson(null);
			return;
		}
		if (loading || checkingEnrollment || !course) return;
		// A lesson link opens only for those the lesson is open to (a Series' free
		// videos: every signed-in member); others get the course or Series page
		const target = allLessons.find((l) => l.id === id);
		if (!target || !mayOpen(target)) {
			setCurrentLesson(null);
			const params = new URLSearchParams(searchParams);
			params.delete('lesson');
			setSearchParams(params, { replace: true });
			return;
		}
		if (currentLesson?.id === id) return;
		setCurrentLesson(target);
	}, [searchParams, loading, checkingEnrollment, course, isEnrolled]); // eslint-disable-line react-hooks/exhaustive-deps

	// A Series' articles (signed-in members; a Series Pass one comes marked locked)
	useEffect(() => {
		setReadingArticle(null);
		if (!course?.isSeries || !user?.id) {
			setSeriesArticles([]);
			return;
		}
		let live = true;
		blogService
			.getLinkedArticles({ series: Number(courseId) })
			.then((a) => live && setSeriesArticles(a))
			.catch(() => live && setSeriesArticles([]));
		return () => {
			live = false;
		};
	}, [course?.id, course?.isSeries, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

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

			// Track lesson completion
			const lesson = allLessons.find(l => l.id === lessonId);
			trackEvent('lesson_complete', {
				course_id: courseId,
				course_title: course?.title,
				lesson_id: lessonId,
				lesson_title: lesson?.title,
				user_id: user?.id
			});

			// Use integrated backend progress calculation with feedback trigger checking
			if (user?.id && courseId) {
				try {
					const progressResult = await courseService.calculateCourseProgress(
						user.id.toString(),
						courseId
					);

					// Check if feedback was triggered by the progress calculation
					const trigger = progressResult.feedbackTrigger;
					if (trigger?.is_blocking) {
						// Lessons not done yet close until the feedback is given
						const locked = lockForFeedback(updatedCourse);
						setCourse(locked);
						setAllLessons(locked.modules.flatMap((m: any) => (m.lessons || []).filter((l: Lesson) => !l.locked)));
						await openFeedback(trigger.trigger_percentage, true);
						showToast('Please share your feedback to continue the course.', 'info');
						return false; // stay on this lesson
					}
					if (trigger && !sessionStorage.getItem(laterKey(trigger.trigger_percentage))) {
						await openFeedback(trigger.trigger_percentage, false);
						return;
					}

					// Check for course completion after marking lesson complete
					const shouldShowCongratulations = checkCourseCompletion(lessonId, updatedCourse);
					if (shouldShowCongratulations) {
						setShowCongratulationsModal(true);
						return; // Don't show regular success toast
					}
				} catch (progressError) {
					console.error('Error calculating progress and checking feedback triggers:', progressError);
					// Continue without blocking the user if progress calculation fails
				}
			}
			showToast('Lesson completed successfully!', 'success');
		} catch (error: any) {
			// Course feedback is due first (the server checks): reload to show it and lock what waits
			if (error?.response?.data?.feedback_required) {
				await fetchCourse();
				return false;
			}
			console.error('Error marking lesson complete:', error);
			showToast(
				'Failed to mark lesson as complete. Please try again.',
				'error'
			);
		}
	};

	const handleFeedbackSubmit = async () => {
		if (!feedbackSession || !user?.id || feedbackRating === 0) return;

		// Required questions answered; written answers at least 10 characters (formatting not counted)
		for (const question of feedbackSession.questions) {
			const response = feedbackResponses.find(
				(r) => r.question_id === question.id
			);
			const answered =
				question.question_type === 'text'
					? visibleLength(response?.response_text) > 0
					: typeof response?.response_boolean === 'boolean';
			if (question.is_required && !answered) {
				showToast(`Please answer: "${question.question_text}"`, 'error');
				return;
			}
			if (question.question_type === 'text' && response?.response_text) {
				if (visibleLength(response.response_text) < 10) {
					showToast(
						`Please provide at least 10 characters for: "${question.question_text}"`,
						'error'
					);
					return;
				}
			}
		}

		try {
			setSubmittingFeedback(true);

			// Submit feedback responses
			await guidedFeedbackService.submitFeedbackResponses(
				feedbackSession.review_id,
				feedbackResponses,
				feedbackRating
			);

			const wasBlocking = feedbackBlocking;
			setShowFeedbackModal(false);
			setFeedbackSession(null);
			setFeedbackResponses([]);
			setFeedbackRating(0);
			setFeedbackBlocking(false);
			showToast('Thank you for your feedback!', 'success');
			// The lessons that waited for it open again
			if (wasBlocking) await fetchCourse();
		} catch (error: any) {
			console.error('Error submitting feedback:', error);
			showToast(error?.response?.data?.error || 'Failed to submit feedback. Please try again.', 'error');
		} finally {
			setSubmittingFeedback(false);
		}
	};

	const handleFeedbackResponseChange = (
		questionId: number,
		response: string | boolean
	) => {
		setFeedbackResponses((prev) => {
			const existing = prev.find((r) => r.question_id === questionId);
			if (existing) {
				return prev.map((r) =>
					r.question_id === questionId
						? {
								...r,
								response_text:
									typeof response === 'string' ? response : undefined,
								response_boolean:
									typeof response === 'boolean' ? response : undefined,
						  }
						: r
				);
			} else {
				return [
					...prev,
					{
						question_id: questionId,
						response_text: typeof response === 'string' ? response : undefined,
						response_boolean:
							typeof response === 'boolean' ? response : undefined,
					},
				];
			}
		});
	};

	// Check if course is completed after marking a lesson complete
	const checkCourseCompletion = (completedLessonId: string, courseData: any): boolean => {
		if (!courseData?.modules || courseData.modules.length === 0) return false;

		// Find the final module (last module in the array)
		const finalModule = courseData.modules[courseData.modules.length - 1];
		if (!finalModule?.lessons || finalModule.lessons.length === 0) return false;

		// Find the final lesson of the final module
		const finalLesson = finalModule.lessons[finalModule.lessons.length - 1];
		if (!finalLesson) return false;

		// Check if the lesson being completed is the final lesson
		if (completedLessonId !== finalLesson.id) return false;

		// Calculate total progress to ensure 100% completion
		const totalLessons = courseData.modules.reduce(
			(acc: number, module: any) => acc + (module.lessons ? module.lessons.length : 0),
			0
		);
		const completedLessons = courseData.modules.reduce(
			(acc: number, module: any) =>
				acc + (module.lessons ? module.lessons.filter((lesson: any) => lesson.completed).length : 0),
			0
		);

		// Only trigger if we have 100% completion
		return totalLessons > 0 && completedLessons === totalLessons;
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

		// Track course enrollment attempt
		trackEvent('course_enrollment_attempt', {
			course_id: courseId,
			course_title: course?.title,
			course_price: course.pricing.regular,
			user_id: user.id
		});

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
				<div className='max-w-screen-2xl mx-auto flex justify-center items-center h-64'>
					<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500'></div>
				</div>
			</div>
		);
	}

	if (error || !course) {
		return (
			<div className='ml-0 pt-16 p-6'>
				<div className='max-w-screen-2xl mx-auto'>
					<div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative'>
						<span className='block sm:inline'>
							{error || 'Course not found'}
						</span>
					</div>
				</div>
			</div>
		);
	}

	const isAdmin = user?.isAdmin || false;
	// Student quotes are for people deciding whether to enroll; admins see them to preview
	const showFeaturedFeedback =
		!checkingEnrollment &&
		(!isEnrolled || isAdmin) &&
		(featuredFeedback?.questions.length ?? 0) > 0;
	const hasModules = course.modules && course.modules.length > 0;
	const totalLessons = hasModules
		? course.modules.reduce(
				(acc: number, module: any) =>
					acc + (module.lessons ? module.lessons.length : 0),
				0
		  )
		: 0;

	const canReview = course.isPublished && !isAdmin && isEnrolled && hasModules && totalLessons > 0;
	const editCourse = () => {
		localStorage.setItem('editCourseId', course.id);
		navigate('/app/admin');
	};
	const continueLesson = allLessons.length > 0 && (isEnrolled || isAdmin) ? nextLessonToTake() : null;
	// In the player, lessons this member can't open show their lock (a Series past its free videos)
	const playerCourse = canOpenLessons
		? course
		: {
				...course,
				modules: course.modules.map((m: any) => ({
					...m,
					lessons: (m.lessons || []).map((l: Lesson) => (mayOpen(l) ? l : { ...l, locked: true })),
				})),
			};
	const articlesAt = placeArticles(
		course.modules.flatMap((m: any) => (m.lessons || []).map((l: Lesson) => l.id)),
		seriesArticles
	);
	const openArticle = (slug: string) => {
		setReadingArticle(slug);
		requestAnimationFrame(() => document.getElementById('course-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
	};
	const pageArticleRow = (a: LinkedArticle) => (
		<SeriesArticleRow key={`a${a.id}`} article={a} onOpen={openArticle} className='p-4 gap-4 hover:bg-gray-50' />
	);
	// A Series still being taught: more videos are coming every week
	const weekly = !!course.isSeries && !!course.isCurrent;

	return (
		<div className={currentLesson && user?.id ? '' : 'ml-0 px-3 pt-4 pb-6 md:p-6 md:pt-16'}>
			{currentLesson && user?.id ? (
				<CoursePlayer
					course={playerCourse}
					lessons={playerLessons}
					lesson={currentLesson}
					userId={user.id.toString()}
					isAdmin={isAdmin}
					resources={courseResources}
					onSelect={handleLessonClick}
					onMarkComplete={handleMarkComplete}
					onCoursePage={handleLessonClose}
					onEdit={isAdmin ? editCourse : undefined}
					onReview={canReview ? () => setShowReviewModal(true) : undefined}
					articles={seriesArticles}
					weeklyNote={weekly}
					showDates={!!course.isSeries}
					startOnOverview={searchParams.get('start') === 'overview'}
				/>
			) : (
			<div className='max-w-screen-2xl mx-auto'>
				<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
					<div className='h-56 md:h-64 relative'>
						<FocusImage
							src={course.thumbnail || logo}
							alt={course.title}
							className='w-full h-full object-cover'
							focus={course.thumbnailFocus}
						/>
						<div className='absolute inset-0 bg-gradient-to-t from-black/60 to-transparent' />
						<div className='absolute bottom-4 left-4 right-4 md:bottom-6 md:left-6 md:right-6 text-white'>
							{course.isSeries && course.isCurrent && (
								<span className='inline-block mb-2 px-2.5 py-0.5 rounded-full bg-secondary-500 text-white text-xs font-semibold uppercase tracking-wide'>
									Now teaching
								</span>
							)}
							<h1 className='text-2xl md:text-3xl font-bold mb-2'>{course.title}</h1>
							<div className='flex flex-wrap items-center gap-x-6 gap-y-2'>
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
										<span className='text-sm ml-1 whitespace-nowrap'>
											{userRating > 0
												? `Your rating: ${userRating}`
												: 'Rate this course'}
										</span>
									)}
								</div>
								{course.duration && (
									<div className='flex items-center gap-2'>
										<Clock className='w-5 h-5' />
										<span>{course.duration}</span>
									</div>
								)}
								<div className='flex items-center gap-2'>
									<Users className='w-5 h-5' />
									<span>{course.enrolledStudents} students</span>
								</div>
							</div>
						</div>
					</div>

					<div className='p-4 md:p-6'>
						<div className='flex items-center justify-between mb-8'>
							<div className='flex items-center gap-4 flex-1'>
								<InstructorAvatar src={course.instructorAvatar} alt={course.instructor} className='w-16 h-16 shrink-0' />
								<div className='flex-1'>
									<div>
										<h3 className='font-medium text-lg'>{course.instructor}</h3>
										<p className='text-gray-500'>Lead Instructor</p>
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
										onClick={editCourse}
										className='px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium'
									>
										Edit Course
									</button>
								</div>
							) : isEnrolled ? (
								<div className='text-center space-y-3'>
									{thisChoice && !thisChoice.is_current && passChooser}
									{/* A Series they left: picking it again opens what came out since */}
									{course.isSeries && membership.info?.series?.kept?.includes(Number(course.id)) && passChooser}
									{/* Partly open with the monthly Pass: buy the whole course now */}
									{course.membershipModules != null && (
										<div>
											<button
												onClick={handleEnrollment}
												className='px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium'
											>
												Buy the whole course · ${course.regular_price || ''}
											</button>
											<p className='m-0 mt-1 text-xs text-gray-500'>Every module opens at once, and it's yours to keep.</p>
										</div>
									)}
									{/* Series Pass members: the monthly Q&A session */}
									<PassQAButton className='px-6 py-3' />
									{course.isPublished &&
										!isAdmin &&
										hasModules &&
										totalLessons > 0 && (
											<div>
												<button
													onClick={() => setShowReviewModal(true)}
													className='text-secondary-500 hover:text-secondary-600 text-sm transition-colors'
												>
													Leave Review
												</button>
											</div>
										)}
								</div>
							) : (
								<div className='text-center'>
									{course.isSeries ? (
										// A Series has no price of its own: it opens with the Series Pass
										!membership.info?.membership?.has_access && (
											<div className='mb-3'>
												<p className='m-0 mb-2 text-gray-700'>This Series opens with the Series Pass.</p>
												{passOpen(membership.info) && (
													<Link
														to='/app/series-pass'
														className='inline-flex items-center gap-2 px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium no-underline'
													>
														<Crown className='w-5 h-5' />
														Get the Series Pass
													</Link>
												)}
											</div>
										)
									) : (
										<>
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
										</>
									)}
									{/* No Pass: the yearly Pass opens every course (admin switch in the Series Pass settings) */}
									{!course.isSeries && membership.info?.yearly_on_courses && !membership.info.membership?.has_access && (
										<p className='m-0 text-sm text-gray-700'>
											or{' '}
											<Link to='/app/series-pass' className='font-medium text-primary-700 hover:underline'>
												get the yearly Series Pass
											</Link>
											{' '}for every course, in full ({formatPrice(membership.info.yearly_price_cents)} a year)
										</p>
									)}
									{(course.isSeries || !thisChoice) && passChooser}
									<div className='mt-3'>
										<PassQAButton />
									</div>
								</div>
							)}
						</div>

						<div className='grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-6 mb-8'>
							<div className='px-4 py-2 sm:p-4 bg-gray-50 rounded-lg flex items-baseline justify-between gap-3 sm:block'>
								<h4 className='font-medium mb-1'>Skill Level</h4>
								<p className='text-gray-600'>{course.skillLevel}</p>
							</div>
							<div className='px-4 py-2 sm:p-4 bg-gray-50 rounded-lg flex items-baseline justify-between gap-3 sm:block'>
								<h4 className='font-medium mb-1'>Language</h4>
								<p className='text-gray-600'>{course.language}</p>
							</div>
							<div className='px-4 py-2 sm:p-4 bg-gray-50 rounded-lg flex items-baseline justify-between gap-3 sm:block'>
								<h4 className='font-medium mb-1'>Last Updated</h4>
								<p className='text-gray-600'>{course.lastUpdated}</p>
							</div>
						</div>

						{/* Course Resources Section */}
						{courseResources.length > 0 && (
							<div className='mb-8'>
								<h2 className='text-xl font-semibold mb-4'>Resources</h2>
								<div className='space-y-2'>
									{courseResources.map((resource) => (
										<div key={resource.id} className='p-2'>
											<button
												onClick={() => navigate(`/app/resources?resource=${resource.id}`)}
												className='text-lg font-medium text-primary-600 hover:text-primary-700 flex items-center gap-2 mb-2'
											>
												{resource.title}
												<ExternalLink className='w-4 h-4' />
											</button>
											{resource.description && (
												<p className='text-gray-600 text-sm leading-relaxed'>
													{resource.description}
												</p>
											)}
										</div>
									))}
								</div>
							</div>
						)}

						<div className='mb-8'>
							<h2 className='text-xl font-semibold mb-4'>Course Description</h2>
							<CourseDescription
								content={course.description}
								className='text-gray-600'
							/>
						</div>

						<div className='mb-8'>
							<h2 className='text-xl font-semibold mb-4'>Prerequisites</h2>
							<ul className='list-disc list-inside space-y-2 text-gray-600'>
								{course.prerequisites.map((prereq: string, index: number) => (
									<li key={index}>{prereq}</li>
								))}
							</ul>
						</div>

						<div className='mb-8'>
							<h2 className='text-xl font-semibold mb-4'>
								Learning Objectives
							</h2>
							<ul className='list-disc list-inside space-y-2 text-gray-600'>
								{course.learningObjectives.map((objective: string, index: number) => (
									<li key={index}>{objective}</li>
								))}
							</ul>
						</div>

						<div id='course-content' className='scroll-mt-20'>
							<div className='flex flex-wrap items-center justify-between gap-3 mb-4'>
								<h2 className='text-xl font-semibold m-0'>{course.isSeries ? 'Series Content' : 'Course Content'}</h2>
								{continueLesson && (course.isPublished || isAdmin) && (
									<button
										onClick={() => handleLessonClick(continueLesson)}
										className='inline-flex items-center gap-2 px-5 min-h-[44px] rounded-lg bg-primary-600 text-white font-medium hover:bg-primary-700'
									>
										<Play className='w-4 h-4' />
										{allLessons.some((l) => l.completed) ? 'Continue learning' : 'Start the course'}
									</button>
								)}
							</div>
							{!course.isPublished && !isAdmin ? (
								<div className='bg-gray-50 border border-gray-200 rounded-lg p-8 text-center'>
									<div className='text-gray-400 mb-4'>
										<Play className='w-16 h-16 mx-auto' />
									</div>
									<h3 className='text-lg font-medium text-gray-600 mb-2'>
										{course.isSeries ? 'Series Under Construction' : 'Course Under Construction'}
									</h3>
									<p className='text-gray-500'>
										This course content is currently being developed. Please
										check back later for updates.
									</p>
								</div>
							) : readingArticle ? (
								// A Series article, read right here
								<div className='border border-gray-200 rounded-lg p-5 md:p-8'>
									<ArticleReader key={readingArticle} slug={readingArticle} onBack={() => setReadingArticle(null)} />
								</div>
							) : (
								<div className='space-y-4'>
									{course.modules.map((module: any, index: number) => (
										<div
											key={module.id}
											className='border border-gray-200 rounded-lg overflow-hidden'
										>
											<div className='p-4 bg-gray-50 flex items-center justify-between'>
												<h3 className='font-medium flex items-center gap-2'>
													{module.locked && <Lock className='w-4 h-4 text-gray-400' aria-label='Not open yet' />}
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
													{index === 0 && articlesAt('start').map(pageArticleRow)}
													{module.lessons.map((lesson: any) => {
														// Locked: not released yet, or the course/Series isn't open to this member
														const shut = !mayOpen(lesson);
														return (
														<Fragment key={lesson.id}>
														<div
															onClick={shut ? undefined : () => handleLessonClick(lesson)}
															aria-disabled={shut || undefined}
															className={`p-4 flex items-center gap-4 transition-colors ${
																shut ? 'opacity-60 cursor-default' : 'hover:bg-gray-50 cursor-pointer'
															}`}
														>
															{shut ? (
																<Lock className='w-5 h-5 text-gray-400' />
															) : lesson.completed ? (
																<CheckCircle className='w-5 h-5 text-green-500' />
															) : (
																<Play className='w-5 h-5 text-gray-400' />
															)}
															<div className='flex-1'>
																<h4 className='font-medium'>{lesson.title}</h4>
																<p className='text-sm text-gray-500'>
																	{course.isSeries && lessonDate(lesson) ? `${lessonDate(lesson)} • ` : ''}
																	{lesson.type === 'video' && lesson.duration
																		? `${lesson.duration} • `
																		: ''}
																	{lesson.type}
																	{lesson.locked && lesson.opensAt
																		? ` • Opens ${new Date(lesson.opensAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
																		: ''}
																	{lesson.locked && lesson.afterSwitch ? ' • New since you switched' : ''}
																	{lesson.locked && lesson.feedbackRequired ? ' • After your course feedback' : ''}
																</p>
															</div>
														</div>
														{articlesAt(lesson.id).map(pageArticleRow)}
														</Fragment>
														);
													})}
												</div>
											)}
										</div>
									))}
									{articlesAt('end').length > 0 && (
										<div className='border border-gray-200 rounded-lg overflow-hidden divide-y divide-gray-200'>
											{articlesAt('end').map(pageArticleRow)}
										</div>
									)}
									{weekly && <WeeklyNote className='px-1' />}
								</div>
							)}
							{!course.isPublished && isAdmin && (
								<div className='mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg'>
									<p className='text-yellow-700 text-sm'>
										<strong>Admin Preview:</strong>{' '}
										{course.isSeries
											? 'This Series is unpublished. Members don\'t see it on the Series page until you publish it.'
											: 'This course is unpublished. Students will see "Under Construction" instead of this content.'}
									</p>
								</div>
							)}
						</div>

						{showFeaturedFeedback && featuredFeedback && (
							<div className='mt-10 pt-8 border-t border-gray-200'>
								<FeaturedFeedbackSection
									feedback={featuredFeedback}
									note={
										isAdmin &&
										isEnrolled && (
											<p className='mb-4 text-sm text-gray-500'>
												Admin preview: students who haven't enrolled see this
												section.
											</p>
										)
									}
								/>
							</div>
						)}
					</div>
				</div>
			</div>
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

			{/* Guided Feedback Modal */}
			{feedbackRetry !== null && !showFeedbackModal && (
				<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg w-full max-w-md p-6 text-center'>
						<h2 className='text-xl font-semibold text-gray-900 m-0'>Course feedback</h2>
						<p className='text-gray-600 mt-2'>
							Please share your feedback to continue this course. The form didn't load.
						</p>
						<button
							type='button'
							onClick={() => openFeedback(feedbackRetry, true)}
							className='mt-4 px-5 py-2 rounded-lg bg-primary-600 text-white hover:bg-primary-700'
						>
							Try again
						</button>
					</div>
				</div>
			)}
			{showFeedbackModal && feedbackSession && (
				<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden'>
						{/* Header */}
						<div className='px-6 py-4 border-b border-gray-200'>
							<h2 className='text-xl font-semibold text-gray-900'>
								Course Feedback
							</h2>
							<p className='text-gray-600 mt-1'>
								{feedbackBlocking
									? 'Please share your thoughts to continue the course.'
									: 'Please share your thoughts to help us improve this course.'}
							</p>
						</div>

						{/* Content */}
						<div className='p-6 overflow-y-auto max-h-[calc(90vh-180px)]'>
							<div className='space-y-6'>
								{/* Star Rating Section */}
								<div className='space-y-3 pb-4 border-b border-gray-200'>
									<label className='block text-sm font-medium text-gray-700'>
										Rate this course{' '}
										<span className='text-red-500 text-sm'>*</span>
									</label>
									<StarRating
										rating={feedbackRating}
										onRatingChange={setFeedbackRating}
										interactive={true}
										size='lg'
										showValue={false}
									/>
									{feedbackRating > 0 && (
										<p className='text-sm text-gray-600'>
											{feedbackRating} out of 5 stars
										</p>
									)}
								</div>

								{/* Questions Section */}
								{feedbackSession.questions.map((question) => (
									<div
										key={question.id}
										className='space-y-3'
									>
										<div className='flex items-start gap-2'>
											<label className='block text-sm font-medium text-gray-700 flex-1'>
												{question.question_text}
											</label>
											{question.is_required && (
												<span className='text-red-500 text-sm'>*</span>
											)}
										</div>

										{question.question_type === 'text' ? (
											<div className='space-y-1'>
												<LazyRichTextEditor
													simple
													label={question.question_text}
													placeholder='Your answer (at least 10 characters)…'
													value={feedbackResponses.find((r) => r.question_id === question.id)?.response_text || ''}
													onChange={(html) => handleFeedbackResponseChange(question.id, html)}
												/>
												<FeedbackNotice className='mt-1' />
												{(() => {
													const response = feedbackResponses.find(
														(r) => r.question_id === question.id
													);
													const charCount = visibleLength(response?.response_text);
													return (
														<div
															className={`text-xs ${
																charCount < 10
																	? 'text-red-500'
																	: 'text-gray-500'
															}`}
														>
															{charCount}/10 characters minimum
														</div>
													);
												})()}
											</div>
										) : (
											<div className='flex gap-4'>
												<label className='flex items-center gap-2'>
													<input
														type='radio'
														name={`question-${question.id}`}
														className='text-primary-600 focus:ring-primary-500'
														onChange={() =>
															handleFeedbackResponseChange(question.id, true)
														}
													/>
													<span className='text-sm text-gray-700'>Yes</span>
												</label>
												<label className='flex items-center gap-2'>
													<input
														type='radio'
														name={`question-${question.id}`}
														className='text-primary-600 focus:ring-primary-500'
														onChange={() =>
															handleFeedbackResponseChange(question.id, false)
														}
													/>
													<span className='text-sm text-gray-700'>No</span>
												</label>
											</div>
										)}
									</div>
								))}
							</div>
						</div>

						{/* Footer */}
						<div className='px-6 py-4 border-t border-gray-200 flex gap-3'>
							<button
								onClick={handleFeedbackSubmit}
								disabled={submittingFeedback || feedbackRating === 0}
								className='flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
							>
								{submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
							</button>
							{!feedbackBlocking && (
								<button
									type='button'
									onClick={() => {
										sessionStorage.setItem(laterKey(feedbackSession.trigger_percentage ?? 0), '1');
										setShowFeedbackModal(false);
										setFeedbackSession(null);
									}}
									disabled={submittingFeedback}
									className='px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50'
								>
									Not now
								</button>
							)}
						</div>
					</div>
				</div>
			)}

			{/* AI Sifu - Course-specific guidance */}
			{AI_SIFU_ENABLED &&
				user &&
				!user.isAdmin &&
				isEnrolled &&
				course.isPublished &&
				hasModules &&
				totalLessons > 0 && <AiSifu />}

			{/* Course Completion Congratulations Modal */}
			<CourseCompletionModal
				isOpen={showCongratulationsModal}
				onClose={() => setShowCongratulationsModal(false)}
				courseTitle={course?.title || ''}
				studentName={user?.name || user?.email || 'Student'}
			/>
		</div>
	);
};

export default CoursePage;
