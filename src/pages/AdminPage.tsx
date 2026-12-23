import React, { useState, useEffect } from 'react';
import {
	DndContext,
	DragOverlay,
	closestCenter,
	pointerWithin,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
} from '@dnd-kit/core';
import type {
	Active,
	CollisionDetection,
	DragEndEvent,
	DragMoveEvent,
	DragStartEvent,
	Over,
} from '@dnd-kit/core';
import {
	arrayMove,
	SortableContext,
	sortableKeyboardCoordinates,
	verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
	Plus,
	Pencil,
	Trash2,
	GripVertical,
	X,
	Star,
	Clock,
	CheckCircle,
	Image,
	UserCheck,
	ChevronDown,
	ChevronUp,
	MessageSquare,
	Settings,
	UserMinus,
	UserX,
	UserPlus,
	Bot,
	Trophy,
	BookOpen,
	Database,
	Tag,
	Mail,
} from 'lucide-react';
import SortableModule, { moduleDragId, type DragData } from '../components/admin/SortableModule';
import CourseEditor from '../components/admin/CourseEditor';
import CoursePreviewManager from '../components/admin/CoursePreviewManager';
import type { Course, Module, Lesson } from '../types';
import courseService from '../services/courseService';
import coursePreviewService from '../services/coursePreviewService';
import { userService } from '../services/userService';
import newsService, { NewsItem } from '../services/newsService';
import RichTextEditor from '../components/common/LazyRichTextEditor';
import { toRichHtml, isEmptyRichHtml } from '../utils/richText';
import { formatScheduled } from '../utils/schedule';
import NewsletterDialog from '../components/admin/NewsletterDialog';
import ratingService from '../services/ratingService';
import backupService from '../services/backupService';
import aiSifuService from '../services/aiSifuService';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Alert from '../components/ui/Alert';
import LeaveReviewModal from '../components/reviews/LeaveReviewModal';
import { useReviews } from '../contexts/ReviewContext';
// NOTE: AI Sifu Analytics is switched off on the dashboard, not removed.
// The component (components/admin/AiSifuAnalytics.tsx), its service calls and
// the backend endpoints are all kept for future use. To bring it back, uncomment
// this import and the "AI Sifu Analytics Section" block in the dashboard below.
// import AiSifuAnalyticsComponent from '../components/admin/AiSifuAnalytics';
import BookingManagement from '../components/admin/BookingManagement';
import ClassManagement from '../components/admin/ClassManagement';
import ShopPurchases from '../components/admin/ShopPurchases';
import NewsletterGiftSettings from '../components/admin/NewsletterGiftSettings';
import SeriesPassSettings from '../components/admin/SeriesPassSettings';
import VideoFeedbackCard from '../components/admin/VideoFeedbackCard';
import PlatformReviewsCard from '../components/admin/PlatformReviewsCard';
import LearningInterestCard from '../components/admin/LearningInterestCard';
import { ReaderFeedbackHost } from '../components/admin/ReaderFeedbackModal';
import CurriculumCard from '../components/admin/CurriculumCard';
import GuidedFeedbackManager from '../components/admin/GuidedFeedbackManager';
import CouponManagement from '../components/admin/CouponManagement';
import testimonialService from '../services/testimonialService';
import guidedFeedbackService from '../services/guidedFeedbackService';
import { playlistError, playlistService } from '../services/playlistService';
import { useToast } from '../contexts/ToastContext';
import { signUploadForm } from '../utils/cloudinaryUpload';
const logo =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const AdminPage = () => {
	const { showToast } = useToast();
	const {
		allReviews,
		fetchAllReviews,
		updateReview,
		deleteReview,
	} = useReviews();
	const [courses, setCourses] = useState<Course[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
	const [showCourseModal, setShowCourseModal] = useState(false);
	const [editingCourse, setEditingCourse] = useState<Course | null>(null);
	const [showPreviewManager, setShowPreviewManager] = useState(false);
	const [studentRatings, setStudentRatings] = useState<{
		[courseId: string]: { [userId: number]: any };
	}>({});
	const [showNewsModal, setShowNewsModal] = useState(false);
	const [editingNews, setEditingNews] = useState<any>(null);
	const [news, setNews] = useState<NewsItem[]>([]);
	const [newsletterNews, setNewsletterNews] = useState<NewsItem | null>(null);
	const [newsletterChecked, setNewsletterChecked] = useState(false);
	const [uploadingThumbnail, setUploadingThumbnail] = useState(false);
	const [currentThumbnail, setCurrentThumbnail] = useState<string>('');
	const [selectedQuiz, setSelectedQuiz] = useState<any>(null);
	const [completedLessons, setCompletedLessons] = useState<any[]>([]);
	const [loadingLessons, setLoadingLessons] = useState(false);
	const [quizResults, setQuizResults] = useState<any[]>([]);
	const [loadingQuizResults, setLoadingQuizResults] = useState(false);
	const [confirmDialog, setConfirmDialog] = useState({
		isOpen: false,
		course: null as Course | null,
	});
	const [userDeleteDialog, setUserDeleteDialog] = useState({
		isOpen: false,
		user: null as any,
	});
	const [enrollUserDialog, setEnrollUserDialog] = useState({
		isOpen: false,
		course: null as Course | null,
		selectedUserId: '',
		availableUsers: [] as any[],
		loading: false,
	});
	const [newsDeleteDialog, setNewsDeleteDialog] = useState({
		isOpen: false,
		newsId: 0,
		newsTitle: '',
	});
	const [moduleDeleteDialog, setModuleDeleteDialog] = useState({
		isOpen: false,
		moduleId: '',
		moduleTitle: '',
	});
	const [lessonDeleteDialog, setLessonDeleteDialog] = useState({
		isOpen: false,
		moduleId: '',
		lessonId: '',
		lessonTitle: '',
	});
	const [reviewDeleteDialog, setReviewDeleteDialog] = useState({
		isOpen: false,
		reviewId: 0,
		reviewText: '',
	});
	const [studentActionDialog, setStudentActionDialog] = useState({
		isOpen: false,
		action: '' as 'unenroll' | 'remove' | 'reactivate',
		studentId: '',
		studentName: '',
		courseId: '',
		courseName: '',
	});
	const [editingReview, setEditingReview] = useState<any>(null);
	const [showReviewModal, setShowReviewModal] = useState(false);
	const [alert, setAlert] = useState({
		isOpen: false,
		type: 'info' as 'success' | 'error' | 'warning' | 'info',
		title: '',
		message: '',
	});
	// `alert` above shadows window.alert, so errors go through the page's dialog
	const showError = (title: string, message: string) =>
		setAlert({ isOpen: true, type: 'error', title, message });
	const [expandedCourses, setExpandedCourses] = useState<Set<string>>(
		new Set()
	);
	const [reactivatingUsers, setReactivatingUsers] = useState<Set<string>>(
		new Set()
	);
	const [aiSifuTogglingUsers, setAiSifuTogglingUsers] = useState<Set<string>>(
		new Set()
	);
	const [userAiSifuStatus, setUserAiSifuStatus] = useState<
		Record<string, boolean>
	>({});
	const [recentEnrollments, setRecentEnrollments] = useState<any[]>([]);
	const [reviewsPage, setReviewsPage] = useState(0);
	const [enrollmentsPage, setEnrollmentsPage] = useState(0);
	const [newsPage, setNewsPage] = useState(0);
	const itemsPerPage = 3; // For News & Updates
	const reviewsPerPage = 1; // For Reviews - one per page
	const enrollmentsPerPage = 5;

	// Testimonials state
	const [showTestimonialsModal, setShowTestimonialsModal] = useState(false);
	
	// Coupons state
	const [showCouponModal, setShowCouponModal] = useState(false);
	const [testimonials, setTestimonials] = useState<any[]>([]);
	const [testimonialsView, setTestimonialsView] = useState<
		'list' | 'add' | 'edit'
	>('list');
	const [editingTestimonial, setEditingTestimonial] = useState<any>(null);
	const [testimonialsLoading, setTestimonialsLoading] = useState(false);
	const [testimonialDeleteDialog, setTestimonialDeleteDialog] = useState({
		isOpen: false,
		testimonialId: 0,
		testimonialTitle: '',
	});
	const [testimonialFormData, setTestimonialFormData] = useState({
		student_name: '',
		student_email: '',
		student_location: '',
		instructor_context: '',
		testimonial_text: '',
		photo_url: '',
		video_url: '',
	});

	// Guided feedback state
	const [showGuidedFeedbackModal, setShowGuidedFeedbackModal] = useState(false);
	const [selectedFeedbackCourse, setSelectedFeedbackCourse] =
		useState<Course | null>(null);
	const [coursesWithGuidedFeedback, setCoursesWithGuidedFeedback] = useState<
		Set<string>
	>(new Set());

	// Course preview state
	const [coursesWithActivePreviews, setCoursesWithActivePreviews] = useState<
		Set<string>
	>(new Set());

	// Sort reviews by most recent first
	const sortedReviews = allReviews.slice().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

	const toggleCourseExpansion = (courseId: string) => {
		setExpandedCourses((prev) => {
			const newSet = new Set(prev);
			if (newSet.has(courseId)) {
				newSet.delete(courseId);
			} else {
				newSet.add(courseId);
			}
			return newSet;
		});
	};

	// Handle review deletion
	const handleDeleteReview = (reviewId: number, reviewText: string) => {
		setReviewDeleteDialog({
			isOpen: true,
			reviewId,
			reviewText: reviewText
				? reviewText.substring(0, 50) + '...'
				: 'No review text',
		});
	};

	const confirmDeleteReview = async () => {
		if (!reviewDeleteDialog.reviewId) return;

		try {
			// Delete review using context method
			await deleteReview(reviewDeleteDialog.reviewId);

			setAlert({
				isOpen: true,
				type: 'success',
				title: 'Review Deleted',
				message: 'The review has been successfully deleted.',
			});
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);
		} catch (error) {
			console.error('Error deleting review:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Delete Failed',
				message: 'Failed to delete review. Please try again.',
			});
		} finally {
			setReviewDeleteDialog({ isOpen: false, reviewId: 0, reviewText: '' });
		}
	};

	const handleStudentUnenroll = (
		studentId: string,
		studentName: string,
		courseId: string,
		courseName: string
	) => {
		setStudentActionDialog({
			isOpen: true,
			action: 'unenroll',
			studentId,
			studentName,
			courseId,
			courseName,
		});
	};

	const handleStudentRemove = (
		studentId: string,
		studentName: string,
		courseId: string,
		courseName: string
	) => {
		setStudentActionDialog({
			isOpen: true,
			action: 'remove',
			studentId,
			studentName,
			courseId,
			courseName,
		});
	};

	const handleStudentReactivate = (
		studentId: string,
		studentName: string,
		courseId: string,
		courseName: string
	) => {
		setStudentActionDialog({
			isOpen: true,
			action: 'reactivate',
			studentId,
			studentName,
			courseId,
			courseName,
		});
	};

	// User Account Management Methods
	const handleReactivateAccount = async (student: any) => {
		if (!student.id) return;

		setReactivatingUsers((prev) => new Set(prev).add(student.id));
		try {
			await userService.reactivateAccount(student.id);
			showToast(
				`Account for ${student.name} has been reactivated successfully`,
				'success'
			);
			// Update student status locally
			student.is_active = true;
			// Refresh data to get updated user status
			await fetchData();
		} catch (error: any) {
			console.error('Error reactivating account:', error);
			showToast(
				error.response?.data?.error || 'Failed to reactivate account',
				'error'
			);
		} finally {
			setReactivatingUsers((prev) => {
				const newSet = new Set(prev);
				newSet.delete(student.id);
				return newSet;
			});
		}
	};

	// AI Sifu Toggle Handler
	const handleToggleAiSifu = async (student: any) => {
		if (!student.id) return;

		setAiSifuTogglingUsers((prev) => new Set(prev).add(student.id));
		try {
			const currentStatus = userAiSifuStatus[student.id] ?? true; // Default to enabled
			const newStatus = !currentStatus;

			await aiSifuService.toggleUserAiSifuEnabled(student.id, newStatus);

			// Update local state
			setUserAiSifuStatus((prev) => ({
				...prev,
				[student.id]: newStatus,
			}));

			showToast(
				`AI Sifu ${newStatus ? 'enabled' : 'disabled'} for ${student.name}`,
				'success'
			);
		} catch (error: any) {
			console.error('Error toggling AI Sifu:', error);
			showToast(
				error.response?.data?.error || 'Failed to toggle AI Sifu',
				'error'
			);
		} finally {
			setAiSifuTogglingUsers((prev) => {
				const newSet = new Set(prev);
				newSet.delete(student.id);
				return newSet;
			});
		}
	};

	const handleDeleteUser = (student: any) => {
		setUserDeleteDialog({
			isOpen: true,
			user: student,
		});
	};

	const confirmDeleteUser = async () => {
		if (!userDeleteDialog.user?.id) return;

		try {
			await userService.deleteUser(userDeleteDialog.user.id);
			showToast(
				`User ${userDeleteDialog.user.name} has been permanently deleted`,
				'success'
			);
			// Refresh data to remove deleted user from lists
			await fetchData();
		} catch (error: any) {
			console.error('Error deleting user:', error);
			showToast(
				error.response?.data?.error || 'Failed to delete user',
				'error'
			);
		} finally {
			setUserDeleteDialog({ isOpen: false, user: null });
		}
	};

	const handleEnrollUser = async (course: Course) => {
		setEnrollUserDialog({
			isOpen: true,
			course,
			selectedUserId: '',
			availableUsers: [],
			loading: true,
		});

		try {
			// Fetch all users
			const allUsers = await userService.getAllUsers();

			// Get current enrolled users for this course
			const enrolledUserIds =
				course.enrollmentData?.map((e: any) => e.user_id) || [];

			// Filter out already enrolled users AND admin users
			const availableUsers = allUsers.filter(
				(user: any) => !enrolledUserIds.includes(user.id) && !user.is_admin
			);

			setEnrollUserDialog((prev) => ({
				...prev,
				availableUsers,
				loading: false,
			}));
		} catch (error: any) {
			console.error('Error fetching users:', error);
			showToast('Failed to load users', 'error');
			setEnrollUserDialog({
				isOpen: false,
				course: null,
				selectedUserId: '',
				availableUsers: [],
				loading: false,
			});
		}
	};

	const confirmEnrollUser = async () => {
		if (!enrollUserDialog.course?.id || !enrollUserDialog.selectedUserId)
			return;

		try {
			const result = await courseService.adminEnrollUser(
				enrollUserDialog.selectedUserId,
				enrollUserDialog.course.id
			);

			showToast(
				`Successfully enrolled ${result.user_name} in ${result.course_title}`,
				'success'
			);

			// Refresh course data
			await fetchData();
		} catch (error: any) {
			console.error('Error enrolling user:', error);
			showToast(
				error.response?.data?.error || 'Failed to enroll user',
				'error'
			);
		} finally {
			setEnrollUserDialog({
				isOpen: false,
				course: null,
				selectedUserId: '',
				availableUsers: [],
				loading: false,
			});
		}
	};

	const handleManualBackup = async () => {
		try {
			showToast('Starting database backup...', 'info');
			const result = await backupService.triggerManualBackup();
			showToast(
				result.message || 'Database backup completed successfully!',
				'success'
			);
		} catch (error: any) {
			console.error('Backup failed:', error);
			showToast(
				error.response?.data?.error || 'Database backup failed',
				'error'
			);
		}
	};

	const confirmStudentAction = async () => {
		if (!studentActionDialog.studentId || !studentActionDialog.courseId) return;

		try {
			if (studentActionDialog.action === 'unenroll') {
				// Suspend access by setting is_active to false
				await courseService.toggleEnrollmentStatus(
					studentActionDialog.studentId,
					studentActionDialog.courseId,
					false
				);
				setAlert({
					isOpen: true,
					type: 'success',
					title: 'Student Access Suspended',
					message: `${studentActionDialog.studentName}'s access to "${studentActionDialog.courseName}" has been suspended. Their progress data is preserved.`,
				});
				setTimeout(() => {
					setAlert((prev) => ({ ...prev, isOpen: false }));
				}, 3000);
			} else if (studentActionDialog.action === 'reactivate') {
				// Reactivate access by setting is_active to true
				await courseService.toggleEnrollmentStatus(
					studentActionDialog.studentId,
					studentActionDialog.courseId,
					true
				);
				setAlert({
					isOpen: true,
					type: 'success',
					title: 'Student Access Reactivated',
					message: `${studentActionDialog.studentName}'s access to "${studentActionDialog.courseName}" has been reactivated.`,
				});
				setTimeout(() => {
					setAlert((prev) => ({ ...prev, isOpen: false }));
				}, 3000);
			} else if (studentActionDialog.action === 'remove') {
				// Remove completely (delete enrollment and all course data)
				await courseService.unenrollFromCourse(
					studentActionDialog.studentId,
					studentActionDialog.courseId
				);
				setAlert({
					isOpen: true,
					type: 'success',
					title: 'Student Removed',
					message: `${studentActionDialog.studentName} has been completely removed from "${studentActionDialog.courseName}".`,
				});
				setTimeout(() => {
					setAlert((prev) => ({ ...prev, isOpen: false }));
				}, 3000);
			}

			// Refresh the data to update the student lists
			await fetchData();
		} catch (error) {
			console.error('Error managing student:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Action Failed',
				message: `Failed to ${studentActionDialog.action} student. Please try again.`,
			});
		} finally {
			setStudentActionDialog({
				isOpen: false,
				action: '' as 'unenroll' | 'remove',
				studentId: '',
				studentName: '',
				courseId: '',
				courseName: '',
			});
		}
	};

	const handleEditReview = (review: any) => {
		setEditingReview(review);
		setShowReviewModal(true);
	};

	const handleUpdateReview = async (rating: number, reviewText: string) => {
		if (!editingReview) return;

		try {
			// Update review using context method
			await updateReview(editingReview.id, {
				rating: rating,
				review_text: reviewText,
				is_published: true, // Keep reviews published by default for admin updates
			});

			setAlert({
				isOpen: true,
				type: 'success',
				title: 'Review Updated',
				message: 'The review has been successfully updated.',
			});
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);

			setShowReviewModal(false);
			setEditingReview(null);
		} catch (error) {
			console.error('Error updating review:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Update Failed',
				message: 'Failed to update review. Please try again.',
			});
		}
	};

	// Pagination logic
	const getPaginatedItems = (items: any[], page: number) => {
		const start = page * itemsPerPage;
		const end = start + itemsPerPage;
		return items.slice(start, end);
	};

	const getPaginatedEnrollments = (items: any[], page: number) => {
		const start = page * enrollmentsPerPage;
		const end = start + enrollmentsPerPage;
		return items.slice(start, end);
	};

	const getPaginatedReviews = (items: any[], page: number) => {
		const start = page * reviewsPerPage;
		const end = start + reviewsPerPage;
		return items.slice(start, end);
	};
	const getTotalPages = (items: any[]) => {
		return Math.ceil(items.length / itemsPerPage);
	};
	const getTotalReviewPages = (items: any[]) => {
		return Math.ceil(items.length / reviewsPerPage);
	};

	const getTotalEnrollmentPages = (items: any[]) => {
		return Math.ceil(items.length / enrollmentsPerPage);
	};

	// Fetch courses and news from API
	const fetchData = async () => {
		try {
			setLoading(true);
			const [coursesData, newsData, allEnrollments, userAiSifuPrefs] =
				await Promise.all([
					courseService.getAllCourses(),
					newsService.getAllAdminNews(),
					courseService.getAllEnrollments(),
					aiSifuService.getAllUserAiSifuPreferences().catch(() => []), // Don't fail if AI Sifu not available
				]);

			// Fetch reviews through context to keep everything in sync
			await fetchAllReviews();

			// Add enrollment data to each course
			const coursesWithEnrollments = coursesData.map((course: any) => {
				const courseEnrollments = allEnrollments.filter(
					(enrollment: any) =>
						String(enrollment.course_id) === String(course.id)
				);

				return {
					...course,
					enrolledStudents: courseEnrollments.length,
					enrollmentData: courseEnrollments,
				};
			});

			// Sort enrollments by date (most recent first) and get course/price info
			const enrollmentsWithDetails = allEnrollments
				.sort(
					(a: any, b: any) =>
						new Date(b.start_date).getTime() - new Date(a.start_date).getTime()
				)
				.map((enrollment: any) => {
					const course = coursesData.find(
						(c: any) => String(c.id) === String(enrollment.course_id)
					);
					return {
						...enrollment,
						course_title: course?.title || 'Unknown Course',
						course_price:
							course?.pricing?.regular ||
							(course as (Course & { regular_price?: number }) | undefined)?.regular_price ||
							0,
					};
				});

			setCourses(coursesWithEnrollments);
			setNews(newsData);
			setRecentEnrollments(enrollmentsWithDetails);

			// Initialize user AI Sifu status
			const aiSifuStatusMap: Record<string, boolean> = {};
			userAiSifuPrefs.forEach((user: any) => {
				aiSifuStatusMap[user.id] = user.ai_sifu_enabled;
			});
			setUserAiSifuStatus(aiSifuStatusMap);

			setError(null);

			// Check for guided feedback after courses are loaded
			await checkCoursesForGuidedFeedback(coursesWithEnrollments);

			// Fetch course preview data
			await fetchCoursePreviewData();
		} catch (err) {
			console.error('Failed to fetch data:', err);
			setError('Failed to load data. Please try again later.');
		} finally {
			setLoading(false);
		}
	};

	const checkCoursesForGuidedFeedback = async (courseList: Course[]) => {
		const coursesWithFeedback = new Set<string>();

		for (const course of courseList) {
			try {
				const triggers = await guidedFeedbackService.getCourseTriggers(
					parseInt(course.id)
				);
				if (triggers.length > 0) {
					coursesWithFeedback.add(course.id);
				}
			} catch (error) {
				console.error(
					`Error checking guided feedback for course ${course.id}:`,
					error
				);
			}
		}

		setCoursesWithGuidedFeedback(coursesWithFeedback);
	};

	// Fetch course preview data
	const fetchCoursePreviewData = async () => {
		try {
			const activePreviews = await coursePreviewService.getActivePreviews();
			const courseIdsWithPreviews = new Set<string>();

			activePreviews.forEach((preview) => {
				courseIdsWithPreviews.add(preview.course_id.toString());
			});

			setCoursesWithActivePreviews(courseIdsWithPreviews);
		} catch (error) {
			console.error('Error fetching course preview data:', error);
		}
	};

	useEffect(() => {
		fetchData();
	}, []);

	// Check for course content management request from localStorage
	useEffect(() => {
		const editCourseId = localStorage.getItem('editCourseId');
		if (editCourseId && courses.length > 0) {
			// Clear the localStorage item
			localStorage.removeItem('editCourseId');

			// Find the course to manage content for
			const courseToEdit = courses.find((course) => course.id === editCourseId);
			if (courseToEdit) {
				setSelectedCourse(courseToEdit); // This shows the content management interface
			}
		}
	}, [courses]); // Run when courses are loaded

	// Fetch student ratings when courses are loaded
	useEffect(() => {
		if (courses.length > 0) {
			fetchStudentRatings();
		}
	}, [courses]);

	// Fetch completed lessons when student details modal opens
	useEffect(() => {
		const fetchCompletedLessons = async () => {
			if (!selectedQuiz?.student?.id || !selectedQuiz?.courseId) return;

			try {
				setLoadingLessons(true);
				const token = localStorage.getItem('authToken');

				const response = await fetch(
					`${import.meta.env.VITE_API_BASE_URL}/user/${
						selectedQuiz.student.id
					}/course/${selectedQuiz.courseId}/lessons/progress`,
					{
						headers: {
							Authorization: `Bearer ${token}`,
							'Content-Type': 'application/json',
						},
					}
				);

				if (response.ok) {
					const lessons = await response.json();

					setCompletedLessons(lessons);
				} else {
					const errorText = await response.text();
					console.error(
						'Failed to fetch completed lessons:',
						response.status,
						errorText
					);
					setCompletedLessons([]);
				}
			} catch (error) {
				console.error('Error fetching completed lessons:', error);
				setCompletedLessons([]);
			} finally {
				setLoadingLessons(false);
			}
		};

		const fetchQuizResults = async () => {
			if (!selectedQuiz?.student?.id || !selectedQuiz?.courseId) return;
			try {
				setLoadingQuizResults(true);
				const results = await courseService.getStudentQuizResults(
					selectedQuiz.student.id.toString(),
					selectedQuiz.courseId.toString()
				);
				setQuizResults(results);
			} catch (error) {
				console.error('Error fetching quiz results:', error);
				setQuizResults([]);
			} finally {
				setLoadingQuizResults(false);
			}
		};

		fetchCompletedLessons();
		fetchQuizResults();
	}, [selectedQuiz]);

	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		})
	);

	// Where a lesson dragged out of its module would land: { moduleId, index }.
	// Within its own module the sortable list handles the preview itself.
	const [lessonDrop, setLessonDrop] = useState<{ moduleId: string; index: number } | null>(null);
	// The lesson being dragged, shown floating under the pointer
	const [draggedLesson, setDraggedLesson] = useState<Lesson | null>(null);

	const handleDragStart = ({ active }: DragStartEvent) => {
		const d = dragData(active);
		if (d?.type !== 'lesson' || !selectedCourse) return;
		const lesson = selectedCourse.modules
			.find((m) => m.id === d.moduleId)
			?.lessons.find((l) => l.id === d.lessonId);
		setDraggedLesson(lesson ?? null);
	};

	const dragData = (x: Active | Over | null) => x?.data.current as DragData | undefined;

	const lessonTarget = (active: Active, over: Over | null) => {
		const from = dragData(active);
		const to = dragData(over);
		if (!selectedCourse || !over || from?.type !== 'lesson' || !to) return null;
		const target = selectedCourse.modules.find((m) => m.id === to.moduleId);
		if (!target) return null;
		if (to.type === 'module') return { moduleId: target.id, index: target.lessons.length, sameModule: target.id === from.moduleId };
		let index = target.lessons.findIndex((l) => l.id === to.lessonId);
		// Below the middle of the lesson it's over: land after it
		const dragged = active.rect.current.translated;
		if (dragged && dragged.top + dragged.height / 2 > over.rect.top + over.rect.height / 2) index += 1;
		return { moduleId: target.id, index, sameModule: target.id === from.moduleId };
	};

	// Modules only collide with modules. Lessons prefer the lesson under the
	// pointer, then the nearest lesson in the module under the pointer, then
	// that module itself (empty or collapsed: add at the end).
	const courseCollision: CollisionDetection = (args) => {
		const containers = args.droppableContainers;
		const ofType = (type: DragData['type']) =>
			containers.filter((c) => (c.data.current as DragData | undefined)?.type === type);
		if (dragData(args.active)?.type === 'module') {
			return closestCenter({ ...args, droppableContainers: ofType('module') });
		}
		const lessons = ofType('lesson');
		const onLesson = pointerWithin({ ...args, droppableContainers: lessons });
		if (onLesson.length) return onLesson;
		const onModule = pointerWithin({ ...args, droppableContainers: ofType('module') });
		if (onModule.length) {
			const moduleId = (containers.find((c) => c.id === onModule[0].id)?.data.current as DragData).moduleId;
			const inModule = lessons.filter((c) => (c.data.current as DragData).moduleId === moduleId);
			return inModule.length
				? closestCenter({ ...args, droppableContainers: inModule })
				: onModule;
		}
		return closestCenter({ ...args, droppableContainers: lessons });
	};

	const handleDragMove = ({ active, over }: DragMoveEvent) => {
		const t = lessonTarget(active, over);
		const next = t && !t.sameModule ? { moduleId: t.moduleId, index: t.index } : null;
		setLessonDrop((prev) =>
			prev?.moduleId === next?.moduleId && prev?.index === next?.index ? prev : next
		);
	};

	const handleDragEnd = async ({ active, over }: DragEndEvent) => {
		setLessonDrop(null);
		setDraggedLesson(null);
		if (!over || !selectedCourse) return;
		const from = dragData(active);

		if (from?.type === 'lesson') {
			const t = lessonTarget(active, over);
			if (!t) return;
			if (t.sameModule) {
				const module = selectedCourse.modules.find((m) => m.id === t.moduleId)!;
				const oldIndex = module.lessons.findIndex((l) => l.id === from.lessonId);
				const to = dragData(over);
				const newIndex =
					to?.type === 'lesson'
						? module.lessons.findIndex((l) => l.id === to.lessonId)
						: module.lessons.length - 1;
				if (oldIndex !== newIndex) {
					reorderLessons(module.id, arrayMove(module.lessons, oldIndex, newIndex));
				}
				return;
			}
			moveLesson(from.lessonId, from.moduleId, t.moduleId, t.index);
			return;
		}

		if (active.id !== over.id) {
			const previousCourse = selectedCourse;
			const modules = [...selectedCourse.modules];
			const oldIndex = modules.findIndex((m) => moduleDragId(m.id) === active.id);
			const newIndex = modules.findIndex((m) => moduleDragId(m.id) === over.id);
			if (oldIndex < 0 || newIndex < 0) return;
			const newModules = arrayMove(modules, oldIndex, newIndex);

			const updatedCourse = { ...selectedCourse, modules: newModules };
			setSelectedCourse(updatedCourse);
			setCourses(
				courses.map((c) => (c.id === updatedCourse.id ? updatedCourse : c))
			);

			try {
				await courseService.reorderModules(
					selectedCourse.id,
					newModules.map((m) => m.id)
				);
			} catch (error) {
				console.error('Error saving module order:', error);
				showToast('Failed to save module order. Please try again.', 'error');
				setSelectedCourse(previousCourse);
				setCourses(
					courses.map((c) => (c.id === previousCourse.id ? previousCourse : c))
				);
			}
		}
	};

	// Move a lesson into another module of this course at `index`
	const moveLesson = async (
		lessonId: string,
		fromModuleId: string,
		toModuleId: string,
		index: number
	) => {
		if (!selectedCourse) return;
		const previousCourse = selectedCourse;
		const source = selectedCourse.modules.find((m) => m.id === fromModuleId);
		const target = selectedCourse.modules.find((m) => m.id === toModuleId);
		const lesson = source?.lessons.find((l) => l.id === lessonId);
		if (!source || !target || !lesson) return;

		const renumber = (lessons: Lesson[]) =>
			lessons.map((l, i) => ({ ...l, order_sequence: i + 1 }));
		const targetLessons = [...target.lessons];
		targetLessons.splice(index, 0, { ...lesson, module_id: toModuleId } as Lesson);
		const updatedCourse = {
			...selectedCourse,
			modules: selectedCourse.modules.map((m) =>
				m.id === fromModuleId
					? { ...m, lessons: renumber(m.lessons.filter((l) => l.id !== lessonId)) }
					: m.id === toModuleId
						? { ...m, lessons: renumber(targetLessons) }
						: m
			),
		};
		setSelectedCourse(updatedCourse);
		setCourses(courses.map((c) => (c.id === updatedCourse.id ? updatedCourse : c)));

		try {
			await courseService.moveLesson(lessonId, toModuleId, index);
			showToast(`Moved "${lesson.title}" to ${target.title}`, 'success');
		} catch (error) {
			console.error('Error moving lesson:', error);
			showToast('Failed to move the lesson. Please try again.', 'error');
			setSelectedCourse(previousCourse);
			setCourses(courses.map((c) => (c.id === previousCourse.id ? previousCourse : c)));
		}
	};

	const reorderLessons = async (moduleId: string, newLessons: Lesson[]) => {
		if (!selectedCourse) return;

		const previousCourse = selectedCourse;
		// Lesson saves send order_sequence, so keep it in step with the new order
		const lessons = newLessons.map((lesson, i) => ({
			...lesson,
			order_sequence: i + 1,
		}));
		const updatedCourse = {
			...selectedCourse,
			modules: selectedCourse.modules.map((module) =>
				module.id === moduleId ? { ...module, lessons } : module
			),
		};
		setSelectedCourse(updatedCourse);
		setCourses(
			courses.map((c) => (c.id === updatedCourse.id ? updatedCourse : c))
		);

		try {
			await courseService.reorderLessons(
				moduleId,
				lessons.map((l) => l.id)
			);
		} catch (error) {
			console.error('Error saving lesson order:', error);
			showToast('Failed to save lesson order. Please try again.', 'error');
			setSelectedCourse(previousCourse);
			setCourses(
				courses.map((c) => (c.id === previousCourse.id ? previousCourse : c))
			);
		}
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleString();
	};

	const getStudentProgress = (course: Course) => {
		// Use the enrollment data from the course
		const enrolledStudents = course.enrollmentData || [];

		return enrolledStudents.map((enrollment: any) => {
			const userReview = studentRatings[course.id]?.[enrollment.user_id];
			const student: {
				id: any;
				name: any;
				email: any;
				avatar: any;
				is_active?: boolean;
			} = {
				id: enrollment.user_id,
				name: enrollment.user_name || 'Unknown User',
				email: enrollment.email || '',
				avatar:
					enrollment.user_avatar ||
					`https://ui-avatars.com/api/?name=${encodeURIComponent(
						enrollment.user_name || 'User'
					)}&background=random&size=64`,
			};
			return {
				student,
				progress: enrollment.progress || 0,
				lastLogin: enrollment.last_login
					? formatDate(enrollment.last_login)
					: 'Never',
				rating: userReview?.rating || 0,
				review: userReview,
			};
		});
	};

	// Fetch student ratings for all courses
	const fetchStudentRatings = async () => {
		const ratingsMap: { [courseId: string]: { [userId: number]: any } } = {};

		for (const course of courses) {
			if (course.enrollmentData && course.enrollmentData.length > 0) {
				const courseRatings: { [userId: number]: any } = {};

				for (const enrollment of course.enrollmentData) {
					try {
						const review = await ratingService.getUserCourseReview(
							enrollment.user_id,
							parseInt(course.id)
						);
						courseRatings[enrollment.user_id] = review;
					} catch (error) {
						console.error(
							`Failed to fetch rating for user ${enrollment.user_id} in course ${course.id}:`,
							error
						);
						courseRatings[enrollment.user_id] = null;
					}
				}

				ratingsMap[course.id] = courseRatings;
			}
		}

		setStudentRatings(ratingsMap);
	};

	const handleSaveCourse = async (course: Course) => {
		try {
			let savedId: string | number = course.id;
			if (editingCourse) {
				// Update existing course via API
				await courseService.updateCourse(course.id, course);
				setEditingCourse(null);
			} else {
				// Create new course via API
				savedId = (await courseService.createCourse(course)).id;
			}
			// "Start from a playlist": its videos become the Series' lessons
			if (course.isSeries && course.fromPlaylistId) {
				try {
					const made = await playlistService.toSeries(course.fromPlaylistId, savedId);
					setAlert({
						isOpen: true,
						type: 'success',
						title: 'Series started from the playlist',
						message: `${made.lessons} ${made.lessons === 1 ? 'video is' : 'videos are'} now lessons of "${course.title}". The playlist follows this Series from now on.`,
					});
				} catch (err) {
					showError('Playlist not added', playlistError(err, 'The Series was saved, but its playlist could not be added.'));
				}
			}

			setShowCourseModal(false);

			// Refetch all courses to ensure fresh data
			const coursesData = await courseService.getAllCourses();
			setCourses(coursesData);
		} catch (err) {
			console.error('Error saving course:', err);
			// Show error message to user
			showError(
				'Course Not Saved',
				`Failed to save course: ${
					err instanceof Error ? err.message : 'Unknown error'
				}`
			);
		}
	};

	const handleEditCourse = async (course: Course) => {
		try {
			// Fetch fresh course data from API
			const freshCourseData = await courseService.getCourse(course.id);
			setEditingCourse(freshCourseData);
			setShowCourseModal(true);
		} catch (error) {
			console.error('Error fetching course for editing:', error);
			// Fallback to existing data if API fails
			setEditingCourse(course);
			setShowCourseModal(true);
		}
	};

	const handleDeleteCourse = (course: Course) => {
		setConfirmDialog({
			isOpen: true,
			course: course,
		});
	};

	const confirmDeleteCourse = async () => {
		if (!confirmDialog.course) return;

		try {
			await courseService.deleteCourse(confirmDialog.course.id);
			setCourses(courses.filter((c) => c.id !== confirmDialog.course!.id));
			setAlert({
				isOpen: true,
				type: 'success',
				title: 'Course Deleted',
				message: `"${confirmDialog.course.title}" has been successfully deleted.`,
			});
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);
		} catch (error) {
			console.error('Error deleting course:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Delete Failed',
				message: 'Failed to delete course. Please try again.',
			});
		} finally {
			setConfirmDialog({ isOpen: false, course: null });
		}
	};

	// Each time the news form opens, start with the newsletter box unticked
	// and the body in the text editor (an older plain-text body becomes paragraphs)
	const [newsBody, setNewsBody] = useState('');
	useEffect(() => {
		if (!showNewsModal) return;
		setNewsletterChecked(false);
		setNewsBody(toRichHtml(editingNews?.body));
	}, [showNewsModal, editingNews]);

	const handleSaveNews = async (e: React.FormEvent) => {
		e.preventDefault();
		const form = e.target as HTMLFormElement;
		const formData = new FormData(form);
		const sendAsNewsletter = formData.get('send_newsletter') === 'true';
		if (isEmptyRichHtml(newsBody)) {
			showError('News Not Saved', 'Write the body of the article.');
			return;
		}
		const alreadyPublished = editingNews?.status === 'published';

		const newsData = {
			title: formData.get('title') as string,
			description: formData.get('description') as string,
			body: newsBody,
			author_name: formData.get('author_name') as string,
			thumbnail_url: currentThumbnail || editingNews?.thumbnail_url || '',
			is_important: formData.get('important') === 'true',
			button_text: ((formData.get('button_text') as string) || '').trim() || null,
			button_url: ((formData.get('button_url') as string) || '').trim() || null,
			// A newsletter stays a draft until it's sent from the preview
			status:
				sendAsNewsletter && !alreadyPublished
					? ('draft' as const)
					: ('published' as const),
			tags:
				(formData.get('tags') as string)
					?.split(',')
					.map((tag) => tag.trim())
					.filter((tag) => tag) || [],
		};

		try {
			let saved: NewsItem;
			if (editingNews) {
				// Update existing news
				saved = await newsService.updateNews(editingNews.id, newsData);
			} else {
				// Create new news
				saved = await newsService.createNews(newsData);
			}

			// Refresh news list
			const updatedNews = await newsService.getAllAdminNews();
			setNews(updatedNews);

			setShowNewsModal(false);
			setEditingNews(null);
			setCurrentThumbnail('');

			// Review the email and send a test before it goes to everyone
			if (sendAsNewsletter) {
				setNewsletterNews(saved);
			}
		} catch (error) {
			console.error('Error saving news:', error);
			showError(
				'News Not Saved',
				(error as { response?: { data?: { error?: string } } })?.response?.data
					?.error || 'Failed to save news. Please try again.'
			);
		}
	};

	const handleDeleteNews = (newsItem: NewsItem) => {
		setNewsDeleteDialog({
			isOpen: true,
			newsId: newsItem.id,
			newsTitle: newsItem.title,
		});
	};

	const confirmDeleteNews = async () => {
		if (!newsDeleteDialog.newsId) return;

		try {
			await newsService.deleteNews(newsDeleteDialog.newsId);
			// Refresh news list
			const updatedNews = await newsService.getAllAdminNews();
			setNews(updatedNews);

			setAlert({
				isOpen: true,
				type: 'success',
				title: 'News Deleted',
				message: `"${newsDeleteDialog.newsTitle}" has been successfully deleted.`,
			});
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);
		} catch (error) {
			console.error('Error deleting news:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Delete Failed',
				message: 'Failed to delete news. Please try again.',
			});
		} finally {
			setNewsDeleteDialog({ isOpen: false, newsId: 0, newsTitle: '' });
		}
	};

	const handleThumbnailUpload = async (
		e: React.ChangeEvent<HTMLInputElement>
	) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// Basic validation
		if (file.size > 5 * 1024 * 1024) {
			// 5MB limit
			showError('Image Too Large', 'Please choose an image smaller than 5MB');
			return;
		}

		if (!file.type.startsWith('image/')) {
			showError('Not an Image', 'Please choose an image file');
			return;
		}

		try {
			setUploadingThumbnail(true);

			// Prepare FormData for Cloudinary
			const uploadData = new FormData();
			uploadData.append('file', file);
			uploadData.append(
				'upload_preset',
				import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
			);
			uploadData.append('folder', 'avatars'); // Use same folder as ProfileEditor that works

			// Upload to Cloudinary
			await signUploadForm(uploadData);
			const response = await fetch(
				`https://api.cloudinary.com/v1_1/${
					import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
				}/image/upload`,
				{
					method: 'POST',
					body: uploadData,
				}
			);

			if (!response.ok) {
				throw new Error('Upload failed');
			}

			const data = await response.json();

			// Update with Cloudinary URL
			const thumbnailUrl = data.secure_url;
			setCurrentThumbnail(thumbnailUrl);

			setAlert({
				isOpen: true,
				type: 'success',
				title: 'Image Uploaded',
				message: 'Thumbnail image has been uploaded successfully.',
			});
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);
		} catch (error) {
			console.error('Upload error:', error);
			showError('Upload Failed', 'Failed to upload image. Please try again.');
			setCurrentThumbnail('');
		} finally {
			setUploadingThumbnail(false);
		}
	};

	// Testimonials management functions
	const fetchTestimonials = async () => {
		try {
			setTestimonialsLoading(true);
			const data = await testimonialService.getAllTestimonials();
			setTestimonials(data);
		} catch (error) {
			console.error('Error fetching testimonials:', error);
			showToast('Failed to load testimonials', 'error');
		} finally {
			setTestimonialsLoading(false);
		}
	};

	const handleDeleteTestimonial = (
		testimonialId: number,
		testimonialTitle: string
	) => {
		setTestimonialDeleteDialog({
			isOpen: true,
			testimonialId,
			testimonialTitle,
		});
	};

	const confirmDeleteTestimonial = async () => {
		try {
			await testimonialService.deleteTestimonial(
				testimonialDeleteDialog.testimonialId
			);
			await fetchTestimonials();
			showToast('Testimonial deleted successfully', 'success');
		} catch (error) {
			console.error('Error deleting testimonial:', error);
			showToast('Failed to delete testimonial', 'error');
		} finally {
			setTestimonialDeleteDialog({
				isOpen: false,
				testimonialId: 0,
				testimonialTitle: '',
			});
		}
	};

	const handleToggleTestimonialFeatured = async (testimonialId: number) => {
		try {
			await testimonialService.toggleFeatured(testimonialId);
			await fetchTestimonials();
			showToast('Testimonial featured status updated', 'success');
		} catch (error) {
			console.error('Error updating testimonial featured status:', error);
			showToast('Failed to update testimonial', 'error');
		}
	};

	const handleApproveTestimonial = async (testimonialId: number) => {
		try {
			await testimonialService.approveTestimonial(testimonialId);
			await fetchTestimonials();
			showToast('Testimonial approved successfully', 'success');
		} catch (error) {
			console.error('Error approving testimonial:', error);
			showToast('Failed to approve testimonial', 'error');
		}
	};

	// Course publish/unpublish handler
	const handleToggleCoursePublished = async (courseId: string) => {
		try {
			const updatedCourse = await courseService.togglePublished(courseId);
			setCourses(courses.map((c) => (c.id === courseId ? updatedCourse : c)));
			showToast(
				`Course ${
					updatedCourse.isPublished ? 'published' : 'unpublished'
				} successfully`,
				'success'
			);
		} catch (error) {
			console.error('Error toggling course published status:', error);
			showToast('Failed to update course status', 'error');
		}
	};

	const resetTestimonialForm = () => {
		setTestimonialFormData({
			student_name: '',
			student_email: '',
			student_location: '',
			instructor_context: '',
			testimonial_text: '',
			photo_url: '',
			video_url: '',
		});
	};

	const handleEditTestimonial = (testimonial: any) => {
		setEditingTestimonial(testimonial);
		setTestimonialFormData({
			student_name: testimonial.student_name || '',
			student_email: testimonial.student_email || '',
			student_location: testimonial.student_location || '',
			instructor_context: testimonial.instructor_context || '',
			testimonial_text: testimonial.testimonial_text || '',
			photo_url: testimonial.photo_url || '',
			video_url: testimonial.video_url || '',
		});
		setTestimonialsView('edit');
	};

	const handleSubmitTestimonial = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			setTestimonialsLoading(true);

			if (testimonialsView === 'add') {
				await testimonialService.submitTestimonial(testimonialFormData);
				showToast('Testimonial created successfully', 'success');
			} else if (testimonialsView === 'edit' && editingTestimonial) {
				await testimonialService.updateTestimonial(
					editingTestimonial.id,
					testimonialFormData
				);
				showToast('Testimonial updated successfully', 'success');
			}

			await fetchTestimonials();
			setTestimonialsView('list');
			resetTestimonialForm();
			setEditingTestimonial(null);
		} catch (error) {
			console.error('Error saving testimonial:', error);
			showToast(`Failed to ${testimonialsView} testimonial`, 'error');
		} finally {
			setTestimonialsLoading(false);
		}
	};

	const addModule = async () => {
		if (!selectedCourse) return;

		try {
			// Create placeholder module data
			const placeholderData = {
				title: 'New Module',
				description: 'Add a description',
				order_sequence: selectedCourse.modules.length + 1, // Set order to be last
			};

			// Call API to create the module
			const createdModule = await courseService.createModule(
				selectedCourse.id,
				placeholderData
			);

			// Transform API response to frontend format
			const newModule: Module = {
				id: createdModule.id.toString(),
				title: createdModule.title,
				description: createdModule.description || '',
				lessons: [], // New module starts with no lessons
			};

			// Update local state with the new module
			const updatedCourse = {
				...selectedCourse,
				modules: [...selectedCourse.modules, newModule],
			};

			setSelectedCourse(updatedCourse);
			setCourses(
				courses.map((c) => (c.id === selectedCourse.id ? updatedCourse : c))
			);
			// Bring the new module (added at the bottom) into view
			setTimeout(() => {
				document
					.querySelector(`[data-module-id="${newModule.id}"]`)
					?.scrollIntoView({ behavior: 'smooth', block: 'center' });
			}, 100);
		} catch (error) {
			console.error('Error creating module:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Module Creation Failed',
				message: 'Failed to create module. Please try again.',
			});
		}
	};

	const updateModule = (moduleId: string, updates: Partial<Module>) => {
		if (!selectedCourse) return;

		const updatedCourse = {
			...selectedCourse,
			modules: selectedCourse.modules.map((module) =>
				module.id === moduleId ? { ...module, ...updates } : module
			),
		};

		setSelectedCourse(updatedCourse);
		setCourses(
			courses.map((c) => (c.id === selectedCourse.id ? updatedCourse : c))
		);
	};

	const deleteModule = (moduleId: string) => {
		if (!selectedCourse) return;

		const module = selectedCourse.modules.find((m) => m.id === moduleId);
		if (!module) return;

		setModuleDeleteDialog({
			isOpen: true,
			moduleId,
			moduleTitle: module.title,
		});
	};

	const confirmDeleteModule = async () => {
		if (!selectedCourse || !moduleDeleteDialog.moduleId) return;

		try {
			// Call API to delete the module
			await courseService.deleteModule(moduleDeleteDialog.moduleId);

			// Update local state
			const updatedCourse = {
				...selectedCourse,
				modules: selectedCourse.modules.filter(
					(module) => module.id !== moduleDeleteDialog.moduleId
				),
			};

			setSelectedCourse(updatedCourse);
			setCourses(
				courses.map((c) => (c.id === selectedCourse.id ? updatedCourse : c))
			);

			// Close dialog
			setModuleDeleteDialog({ isOpen: false, moduleId: '', moduleTitle: '' });
		} catch (error) {
			console.error('Error deleting module:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Delete Failed',
				message: 'Failed to delete module. Please try again.',
			});
		}
	};

	const addLesson = async (moduleId: string, type: Lesson['type']) => {
		if (!selectedCourse) return;

		try {
			// Create placeholder lesson data based on type
			const placeholderData = {
				title: 'New Lesson',
				lesson_type: type,
				content_url: type === 'video' ? '' : '',
				content_text:
					type === 'video'
						? ''
						: type === 'article'
						? ''
						: type === 'quiz'
						? JSON.stringify([])
						: '',
				duration_minutes: 0,
				is_required: true,
			};

			// Call API to create the lesson
			const createdLesson = await courseService.createLesson(
				moduleId,
				placeholderData
			);

			// Transform API response to frontend format
			const newLesson: Lesson = {
				id: createdLesson.id.toString(),
				title: createdLesson.title,
				type: createdLesson.lesson_type as Lesson['type'],
				duration: createdLesson.duration_minutes
					? `${createdLesson.duration_minutes} min`
					: '0 min',
				completed: false,
				order_sequence: createdLesson.order_sequence,
				content: {
					videoUrl: createdLesson.content_url || '',
					description: type === 'video' ? createdLesson.content_text || '' : '',
					text: type === 'article' ? createdLesson.content_text || '' : '',
					questions:
						type === 'quiz'
							? (() => {
									try {
										return JSON.parse(createdLesson.content_text || '[]');
									} catch {
										return [];
									}
							  })()
							: [],
				},
			};

			// Update local state with the new lesson
			const updatedCourse = {
				...selectedCourse,
				modules: selectedCourse.modules.map((module) =>
					module.id === moduleId
						? { ...module, lessons: [...module.lessons, newLesson] }
						: module
				),
			};

			setSelectedCourse(updatedCourse);
			setCourses(
				courses.map((c) => (c.id === selectedCourse.id ? updatedCourse : c))
			);
		} catch (error) {
			console.error('Error creating lesson:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Lesson Creation Failed',
				message: 'Failed to create lesson. Please try again.',
			});
		}
	};

	const updateLesson = (
		moduleId: string,
		lessonId: string,
		updates: Partial<Lesson>
	) => {
		if (!selectedCourse) return;

		const updatedCourse = {
			...selectedCourse,
			modules: selectedCourse.modules.map((module) =>
				module.id === moduleId
					? {
							...module,
							lessons: module.lessons.map((lesson) =>
								lesson.id === lessonId ? { ...lesson, ...updates } : lesson
							),
					  }
					: module
			),
		};

		setSelectedCourse(updatedCourse);
		setCourses(
			courses.map((c) => (c.id === selectedCourse.id ? updatedCourse : c))
		);
	};

	const deleteLesson = (moduleId: string, lessonId: string) => {
		if (!selectedCourse) return;

		const module = selectedCourse.modules.find((m) => m.id === moduleId);
		if (!module) return;

		const lesson = module.lessons.find((l) => l.id === lessonId);
		if (!lesson) return;

		setLessonDeleteDialog({
			isOpen: true,
			moduleId,
			lessonId,
			lessonTitle: lesson.title,
		});
	};

	const confirmDeleteLesson = async () => {
		if (
			!selectedCourse ||
			!lessonDeleteDialog.moduleId ||
			!lessonDeleteDialog.lessonId
		)
			return;

		try {
			// Call API to delete the lesson
			await courseService.deleteLesson(lessonDeleteDialog.lessonId);

			// Update local state
			const updatedCourse = {
				...selectedCourse,
				modules: selectedCourse.modules.map((module) =>
					module.id === lessonDeleteDialog.moduleId
						? {
								...module,
								lessons: module.lessons.filter(
									(lesson) => lesson.id !== lessonDeleteDialog.lessonId
								),
						  }
						: module
				),
			};

			setSelectedCourse(updatedCourse);
			setCourses(
				courses.map((c) => (c.id === selectedCourse.id ? updatedCourse : c))
			);

			// Close dialog
			setLessonDeleteDialog({
				isOpen: false,
				moduleId: '',
				lessonId: '',
				lessonTitle: '',
			});
		} catch (error) {
			console.error('Error deleting lesson:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Delete Failed',
				message: 'Failed to delete lesson. Please try again.',
			});
		}
	};

	return (
		<div className='p-6'>
			<div className='max-w-6xl mx-auto'>
				{!selectedCourse ? (
					<>
						<div className='flex items-center justify-between'>
							<h1 className='text-2xl font-bold mb-4'>Admin Dashboard</h1>
						</div>
						<div className='flex justify-end mb-2 mt-4 gap-2'>
							{/* Coupon Management */}
							<button
								onClick={() => setShowCouponModal(true)}
								className='p-2 text-gray-500 hover:text-secondary-500 transition-colors'
								title='Manage Coupons'
								aria-label='Manage Discount Coupons'
							>
								<Tag className='w-5 h-5' />
							</button>
							
							{/* Database Backup */}
							<button
								onClick={handleManualBackup}
								className='p-2 text-gray-500 hover:text-secondary-500 transition-colors'
								title='Trigger Manual Database Backup'
								aria-label='Trigger Manual Database Backup'
							>
								<Database className='w-5 h-5' />
							</button>
						</div>

						<div className='flex justify-end mb-4'>
							<div className='flex flex-wrap justify-end gap-2'>
								<button
									onClick={() => {
										setEditingNews(null);
										setCurrentThumbnail('');
										setShowNewsModal(true);
									}}
									className='flex items-center gap-2 bg-primary-800 text-white px-4 py-2 rounded-lg hover:bg-primary-400 transition-colors'
								>
									<Plus className='w-5 h-5' />
									Add News
								</button>
								<button
									onClick={() => {
										setShowTestimonialsModal(true);
										setTestimonialsView('list');
										fetchTestimonials();
									}}
									className='flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-secondary-600 transition-colors'
								>
									<MessageSquare className='w-5 h-5' />
									Testimonials
								</button>
								<button
									onClick={() => {
										setEditingCourse(null);
										setShowCourseModal(true);
									}}
									className='flex items-center gap-2 bg-secondary-500 text-white px-4 py-2 rounded-lg hover:bg-secondary-600 transition-colors'
								>
									<Plus className='w-5 h-5' />
									Add Course
								</button>
							</div>
						</div>

						{/* Management Cards - Two Column Layout */}
						<div className='grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8'>
							<BookingManagement />
							<ClassManagement />
						</div>

						{/* Series Pass and what members want to learn, side by side */}
						<div className='grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8'>
							<SeriesPassSettings className='h-full' />
							<LearningInterestCard />
						</div>

						{/* Yearly members' practice videos */}
						<VideoFeedbackCard />

						{/* Members' reviews of the platform, for /elearning */}
						<PlatformReviewsCard />

						<NewsletterGiftSettings />

						<ShopPurchases />

						{/* Opens Reader feedback when Ask for feedback is clicked on a row */}
						<ReaderFeedbackHost />

						{/* The /curriculum diagram: text, links, disciples' syllabi and codes */}
						<CurriculumCard />


						{/* Three Column Layout */}
						<div className='grid grid-cols-1 md:grid-cols-3 gap-6 mb-8'>
							{/* Column 1: News & Updates (1/3) */}
							<div className='col-span-1'>
								<h2 className='text-xl font-semibold mb-4'>News & Updates</h2>
								<div className='bg-white rounded-lg border border-gray-200 divide-y divide-gray-200'>
									{getPaginatedItems(news, newsPage).map((item) => (
										<div
											key={item.id}
											className='p-3'
										>
											<div className='flex items-center justify-between mb-2'>
												<div className='flex items-center gap-2'>
													<span className='text-xs text-gray-500'>
														{new Date(item.created_at).toLocaleDateString()}
													</span>
													{item.is_important && (
														<span className='px-1 py-0.5 bg-red-100 text-red-600 text-xs rounded'>
															Important
														</span>
													)}
													{item.status === 'draft' && (
														<span className='px-1 py-0.5 bg-amber-100 text-amber-800 text-xs rounded'>
															Draft
														</span>
													)}
													{item.scheduled_at && (
														<span className='px-1 py-0.5 bg-blue-50 text-blue-800 text-xs rounded'>
															{item.scheduled_email ? 'Emails' : 'Publishes'} {formatScheduled(item.scheduled_at)}
														</span>
													)}
													{item.newsletter_sent_at && (
														<span className='px-1 py-0.5 bg-green-100 text-green-700 text-xs rounded'>
															Emailed
															{item.newsletter_recipient_count != null &&
																` to ${item.newsletter_recipient_count}`}
														</span>
													)}
												</div>
												<div className='flex items-center gap-1'>
													<button
														onClick={() => setNewsletterNews(item)}
														className='text-gray-400 hover:text-secondary-500 transition-colors'
														title={
															item.newsletter_sent_at
																? 'Already emailed to subscribers'
																: 'Send as newsletter'
														}
													>
														<Mail className='w-3 h-3' />
													</button>
													<button
														onClick={() => {
															setEditingNews(item);
															setCurrentThumbnail(item.thumbnail_url || '');
															setShowNewsModal(true);
														}}
														className='text-gray-400 hover:text-secondary-500 transition-colors'
														title='Edit news'
													>
														<Pencil className='w-3 h-3' />
													</button>
													<button
														onClick={() => handleDeleteNews(item)}
														className='text-gray-400 hover:text-red-500 transition-colors'
														title='Delete news'
													>
														<Trash2 className='w-3 h-3' />
													</button>
												</div>
											</div>
											<div className='flex gap-2'>
												<img
													src={item.thumbnail_url || logo}
													alt={item.title}
													className='w-12 h-12 object-cover rounded border flex-shrink-0'
												/>
												<div className='flex-1 min-w-0'>
													<h3 className='font-medium text-sm mb-1 truncate'>
														{item.title}
													</h3>
													<p className='text-xs text-gray-600 line-clamp-2'>
														{item.description}
													</p>
													<p className='text-xs text-gray-500 mt-1'>
														By {item.author_name}
													</p>
												</div>
											</div>
										</div>
									))}
								</div>
								{/* News Pagination */}
								{getTotalPages(news) > 1 && (
									<div className='flex justify-center gap-2 mt-3'>
										<button
											onClick={() => setNewsPage(Math.max(0, newsPage - 1))}
											disabled={newsPage === 0}
											className='px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded'
										>
											Prev
										</button>
										<span className='px-2 py-1 text-xs'>
											{newsPage + 1} of {getTotalPages(news)}
										</span>
										<button
											onClick={() =>
												setNewsPage(
													Math.min(getTotalPages(news) - 1, newsPage + 1)
												)
											}
											disabled={newsPage >= getTotalPages(news) - 1}
											className='px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded'
										>
											Next
										</button>
									</div>
								)}
							</div>

							{/* Column 2: All Feedback Reviews (2/3) */}
							<div className='col-span-1'>
								<h2 className='text-xl font-semibold mb-4'>
									All Feedback Reviews
								</h2>
								<div className='bg-white rounded-lg border border-gray-200 divide-y divide-gray-200'>
									{getPaginatedReviews(sortedReviews, reviewsPage).map((review) => {
										const course = courses.find(
											(c) => String(c.id) === String(review.course_id)
										);
										return (
											<div
												key={review.id}
												className='p-3'
											>
												<div className='flex items-center justify-between mb-2'>
													<div className='flex items-center gap-2'>
														<span className='text-xs text-gray-500'>
															{new Date(review.created_at).toLocaleDateString()}
														</span>
														<div className='flex'>
															{[1, 2, 3, 4, 5].map((star) => (
																<Star
																	key={star}
																	className={`w-3 h-3 ${
																		star <= review.rating
																			? 'text-yellow-400 fill-current'
																			: 'text-gray-300'
																	}`}
																/>
															))}
														</div>
													</div>
													<div className='flex items-center gap-1'>
														<button
															onClick={() => handleEditReview(review)}
															className='text-gray-400 hover:text-secondary-500 transition-colors'
															title='Edit review'
														>
															<Pencil className='w-3 h-3' />
														</button>
														<button
															onClick={() =>
																handleDeleteReview(
																	review.id,
																	review.review_text
																)
															}
															className='text-gray-400 hover:text-red-500 transition-colors'
															title='Delete review'
														>
															<Trash2 className='w-3 h-3' />
														</button>
													</div>
												</div>
												<div className='text-sm text-gray-600 mb-2'>
													{/* Display regular review text if it exists */}
													{review.review_text ? (
														<p>"{review.review_text}"</p>
													) : review.is_guided_feedback &&
													  review.guided_feedback_responses &&
													  review.guided_feedback_responses.length > 0 ? (
														<div className='space-y-2'>
															<p className='text-xs text-blue-600 font-medium'>
																Guided Feedback:
															</p>
															{review.guided_feedback_responses.map(
																(response: {
																	id: number;
																	question_text: string;
																	question_type: string;
																	response_text?: string;
																	response_boolean?: boolean;
																}) => (
																	<div
																		key={response.id}
																		className='text-xs space-y-1 pl-2 border-l-2 border-blue-200'
																	>
																		<p className='font-medium'>
																			{response.question_text}
																		</p>
																		<p className='text-gray-500'>
																			{response.question_type === 'text'
																				? `"${response.response_text}"`
																				: response.response_boolean
																				? 'Yes'
																				: 'No'}
																		</p>
																	</div>
																)
															)}
														</div>
													) : (
														<p className='italic text-gray-500'>
															No written review
														</p>
													)}
												</div>
												<div className='flex justify-between items-center'>
													<span className='text-xs text-gray-500'>
														Course: {course?.title || 'Unknown Course'}
													</span>
													<span className='text-xs text-gray-500'>
														By: {review.user_name || 'Anonymous'}
													</span>
												</div>
											</div>
										);
									})}
									{sortedReviews.length === 0 && (
										<div className='p-6 text-center text-gray-500'>
											No reviews found
										</div>
									)}
								</div>
								{/* Reviews Pagination */}
								{getTotalReviewPages(sortedReviews) > 1 && (
									<div className='flex justify-center gap-2 mt-3'>
										<button
											onClick={() =>
												setReviewsPage(Math.max(0, reviewsPage - 1))
											}
											disabled={reviewsPage === 0}
											className='px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded'
										>
											Prev
										</button>
										<span className='px-2 py-1 text-xs'>
											{reviewsPage + 1} of {getTotalReviewPages(sortedReviews)}
										</span>
										<button
											onClick={() =>
												setReviewsPage(
													Math.min(
														getTotalReviewPages(sortedReviews) - 1,
														reviewsPage + 1
													)
												)
											}
											disabled={reviewsPage >= getTotalReviewPages(sortedReviews) - 1}
											className='px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded'
										>
											Next
										</button>
									</div>
								)}
							</div>

							{/* Column 3: Most Recently Enrolled (3/3) */}
							<div className='col-span-1'>
								<h2 className='text-xl font-semibold mb-4'>
									Most Recently Enrolled
								</h2>
								<div className='bg-white rounded-lg border border-gray-200'>
									<table className='w-full text-sm bg-white border border-gray-200'>
										<thead className='border-b border-gray-200'>
											<tr className='text-left'>
												<th className='p-2 text-xs text-gray-500 font-medium'>
													Student
												</th>
												<th className='p-2 text-xs text-gray-500 font-medium'>
													Course
												</th>
												<th className='p-2 text-xs text-gray-500 font-medium'>
													Price
												</th>
												<th className='p-2 text-xs text-gray-500 font-medium'>
													Date
												</th>
											</tr>
										</thead>
										<tbody className='divide-y divide-gray-100'>
											{getPaginatedEnrollments(
												recentEnrollments,
												enrollmentsPage
											).map((enrollment) => (
												<tr
													key={`${enrollment.user_id}-${enrollment.course_id}-${enrollment.start_date}`}
												>
													<td className='p-2 text-xs'>
														{enrollment.user_name || 'Unknown'}
													</td>
													<td
														className='p-2 text-xs truncate'
														title={enrollment.course_title}
													>
														{enrollment.course_title}
													</td>
													<td className='p-2 text-xs'>
														${enrollment.course_price || 0}
													</td>
													<td className='p-2 text-xs'>
														{new Date(
															enrollment.start_date
														).toLocaleDateString()}
													</td>
												</tr>
											))}
											{recentEnrollments.length === 0 && (
												<tr>
													<td
														colSpan={4}
														className='p-6 text-center text-gray-500 text-xs'
													>
														No enrollments found
													</td>
												</tr>
											)}
										</tbody>
									</table>
								</div>
								{/* Enrollments Pagination */}
								{getTotalPages(recentEnrollments) > 1 && (
									<div className='flex justify-center gap-2 mt-3'>
										<button
											onClick={() =>
												setEnrollmentsPage(Math.max(0, enrollmentsPage - 1))
											}
											disabled={enrollmentsPage === 0}
											className='px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded'
										>
											Prev
										</button>
										<span className='px-2 py-1 text-xs'>
											{enrollmentsPage + 1} of{' '}
											{getTotalEnrollmentPages(recentEnrollments)}
										</span>
										<button
											onClick={() =>
												setEnrollmentsPage(
													Math.min(
														getTotalEnrollmentPages(recentEnrollments) - 1,
														enrollmentsPage + 1
													)
												)
											}
											disabled={
												enrollmentsPage >=
												getTotalEnrollmentPages(recentEnrollments) - 1
											}
											className='px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded'
										>
											Next
										</button>
									</div>
								)}
							</div>
						</div>

						{/* AI Sifu Analytics Section: hidden for now, kept for future use.
						    See the NOTE by the imports at the top of this file.
						<div className='mb-8'>
							<AiSifuAnalyticsComponent />
						</div> */}

						{/* <div className='flex items-center justify-between mb-4'>
							<h2 className='text-xl font-semibold'>Course Management</h2>
							<button
								onClick={fetchData}
								disabled={loading}
								className='px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-sm transition-colors disabled:opacity-50'
							>
								{loading ? 'Refreshing...' : 'Refresh'}
							</button>
						</div> */}

						{loading ? (
							<div className='flex justify-center items-center h-32'>
								<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500'></div>
							</div>
						) : error ? (
							<div className='bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6'>
								<span className='block sm:inline'>{error}</span>
								<button
									onClick={() => window.location.reload()}
									className='px-4 py-2 bg-red-500 text-white rounded mt-2'
								>
									Retry
								</button>
							</div>
						) : (
							<div className='space-y-6'>
								{courses.map((course) => {
									const studentProgress = getStudentProgress(course);

									return (
										<div
											key={course.id}
											className='bg-white rounded-lg border border-gray-200 overflow-hidden'
										>
											<div className='p-4 border-b border-gray-200'>
												<div className='flex items-center justify-between mb-4'>
													<div className='flex items-center gap-3'>
														<div>
															<div className='flex items-center gap-2 mb-1'>
																<h3 className='text-lg font-semibold'>
																	{course.title}
																</h3>
																<span
																	className={`px-2 py-1 rounded-full text-xs font-medium ${
																		course.isPublished
																			? 'bg-green-100 text-green-800'
																			: 'bg-gray-100 text-gray-600'
																	}`}
																>
																	{course.isPublished
																		? 'Published'
																		: 'Unpublished'}
																</span>
																{coursesWithGuidedFeedback.has(course.id) && (
																	<span className='px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800'>
																		Guided Feedback
																	</span>
																)}
																{coursesWithActivePreviews.has(course.id) && (
																	<span className='px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800'>
																		Active Preview
																	</span>
																)}
															</div>
															<p className='text-sm text-gray-500'>
																{course.instructor}
															</p>
														</div>
													</div>
													<div className='flex items-center gap-2'>
														<button
															onClick={() =>
																handleToggleCoursePublished(course.id)
															}
															className={`p-2 transition-colors ${
																course.isPublished
																	? 'text-green-600 hover:text-green-800'
																	: 'text-gray-400 hover:text-green-600'
															}`}
															title={
																course.isPublished
																	? 'Unpublish course'
																	: 'Publish course'
															}
														>
															<CheckCircle className='w-5 h-5' />
														</button>
														<button
															onClick={() => handleDeleteCourse(course)}
															className='p-2 text-gray-500 hover:text-red-500 transition-colors'
														>
															<Trash2 className='w-4 h-4' />
														</button>
														<button
															onClick={() => handleEditCourse(course)}
															className='p-2 text-gray-500 hover:text-secondary-500 transition-colors'
														>
															<Pencil className='w-4 h-4' />
														</button>
														<button
															onClick={() => {
																setSelectedFeedbackCourse(course);
																setShowGuidedFeedbackModal(true);
															}}
															className='p-2 text-gray-500 hover:text-blue-500 transition-colors'
															title='Manage Guided Feedback'
														>
															<Settings className='w-4 h-4' />
														</button>
														<button
															onClick={() => setSelectedCourse(course)}
															className='px-3 py-1 bg-secondary-500 text-white rounded hover:bg-secondary-600 transition-colors'
														>
															Manage Content
														</button>
													</div>
												</div>

												<div className='grid grid-cols-4 gap-4 mb-6'>
													<div className='bg-gray-50 p-3 rounded-lg'>
														<div className='flex items-center gap-2 text-gray-600 mb-1'>
															<button
																onClick={() => toggleCourseExpansion(course.id)}
																className='flex items-center p-2 text-gray-400 hover:text-gray-600 transition-colors'
																title={
																	expandedCourses.has(course.id)
																		? 'Hide students'
																		: 'Show students'
																}
															>
																<UserCheck className='w-5 h-5' />
																{expandedCourses.has(course.id) ? (
																	<ChevronDown className='w-4 h-4 ml-1' />
																) : (
																	<ChevronUp className='w-4 h-4 ml-1' />
																)}
															</button>
															<span className='text-sm'>Enrolled Students</span>
														</div>
														<span className='text-2xl font-bold'>
															{course.enrolledStudents || 0}
														</span>
													</div>
													<div className='bg-gray-50 p-3 rounded-lg'>
														<div className='flex items-center gap-2 text-gray-600 mb-1'>
															<Star className='w-4 h-4' />
															<span className='text-sm'>Average Rating</span>
														</div>
														<span className='text-2xl font-bold'>
															{(
																studentProgress.reduce(
																	(acc, curr) => acc + curr.rating,
																	0
																) / studentProgress.length || 0
															).toFixed(1)}
														</span>
													</div>
													<div className='bg-gray-50 p-3 rounded-lg'>
														<div className='flex items-center gap-2 text-gray-600 mb-1'>
															<CheckCircle className='w-4 h-4' />
															<span className='text-sm'>Avg Progress</span>
														</div>
														<span className='text-2xl font-bold'>
															{studentProgress.length > 0
																? Math.round(
																		studentProgress.reduce(
																			(acc, curr) => acc + curr.progress,
																			0
																		) / studentProgress.length
																  )
																: 0}
															%
														</span>
													</div>
													<div className='bg-gray-50 p-3 rounded-lg'>
														<div className='flex items-center gap-2 text-gray-600 mb-1'>
															<Clock className='w-4 h-4' />
															<span className='text-sm'>Duration</span>
														</div>
														<span className='text-2xl font-bold'>
															{course.duration}
														</span>
													</div>
												</div>

												{expandedCourses.has(course.id) && (
													<div className='overflow-x-auto'>
														<table className='w-full'>
															<thead>
																<tr className='text-left text-sm text-gray-500 border-b border-gray-200'>
																	<th className='pb-2'>Student</th>
																	<th className='pb-2'>Actions</th>
																	<th className='pb-2'>Last Login</th>
																	<th className='pb-2'>Rating</th>
																	<th className='pb-2'>Progress</th>
																	<th className='pb-2'>Details</th>
																</tr>
															</thead>
															<tbody className='divide-y divide-gray-100'>
																{studentProgress.map(
																	({
																		student,
																		lastLogin,
																		rating,
																		progress,
																		review,
																	}) => (
																		<tr
																			key={student.id}
																			className='text-sm'
																		>
																			<td className='py-3'>
																				<div className='flex items-center gap-2'>
																					<div className='relative'>
																						<img
																							src={student.avatar}
																							alt={student.name}
																							className={`w-8 h-8 rounded-full object-cover transition-all ${
																								student.is_active === false
																									? 'opacity-60'
																									: ''
																							} ${
																								course.enrollmentData?.find(
																									(e) =>
																										e.user_id === student.id
																								)?.is_active === false
																									? 'ring-2 ring-yellow-400'
																									: ''
																							}`}
																						/>
																						{/* Account Status Indicators */}
																						{student.is_active === false && (
																							<div className='absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center'>
																								<UserX className='w-2.5 h-2.5 text-white' />
																							</div>
																						)}
																						{/* Course Enrollment Status Indicator */}
																						{student.is_active !== false &&
																							course.enrollmentData?.find(
																								(e) => e.user_id === student.id
																							)?.is_active === false && (
																								<div className='absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full border-2 border-white'></div>
																							)}
																					</div>
																					<div>
																						<p className='font-medium'>
																							{student.name}
																						</p>
																						<p className='text-gray-500'>
																							{student.email}
																						</p>
																					</div>
																				</div>
																			</td>
																			<td className='py-3'>
																				<div className='flex items-center gap-1'>
																					{/* AI Sifu Toggle Button */}
																					<button
																						onClick={() =>
																							handleToggleAiSifu(student)
																						}
																						disabled={aiSifuTogglingUsers.has(
																							student.id
																						)}
																						className={`p-1 transition-colors disabled:opacity-50 ${
																							userAiSifuStatus[student.id] !==
																							false
																								? 'text-blue-600 hover:text-blue-800'
																								: 'text-gray-400 hover:text-gray-600'
																						}`}
																						title={`${
																							userAiSifuStatus[student.id] !==
																							false
																								? 'Disable'
																								: 'Enable'
																						} AI Sifu for ${student.name}`}
																					>
																						{aiSifuTogglingUsers.has(
																							student.id
																						) ? (
																							<div className='w-3 h-3 border border-current border-t-transparent rounded-full animate-spin'></div>
																						) : (
																							<Bot className='w-3 h-3' />
																						)}
																					</button>

																					{/* Account Status Toggle */}
																					{student.is_active === false && (
																						<button
																							onClick={() =>
																								handleReactivateAccount(student)
																							}
																							disabled={reactivatingUsers.has(
																								student.id
																							)}
																							className='p-1 text-green-600 hover:text-green-800 transition-colors disabled:opacity-50'
																							title='Reactivate Account'
																						>
																							{reactivatingUsers.has(
																								student.id
																							) ? (
																								<div className='w-3 h-3 border border-current border-t-transparent rounded-full animate-spin'></div>
																							) : (
																								<UserPlus className='w-3 h-3' />
																							)}
																						</button>
																					)}

																					{/* Course Enrollment Actions */}
																					{student.is_active !== false && (
																						<>
																							{course.enrollmentData?.find(
																								(e) => e.user_id === student.id
																							)?.is_active === false ? (
																								<>
																									<button
																										onClick={() =>
																											handleStudentReactivate(
																												student.id,
																												student.name,
																												course.id,
																												course.title
																											)
																										}
																										className='p-1 text-green-500 hover:text-green-600 transition-colors'
																										title='Reactivate Course Access'
																									>
																										<UserCheck className='w-4 h-4' />
																									</button>
																									<button
																										onClick={() =>
																											handleStudentRemove(
																												student.id,
																												student.name,
																												course.id,
																												course.title
																											)
																										}
																										className='p-1 text-red-500 hover:text-red-600 transition-colors'
																										title='Remove from Course (delete all data)'
																									>
																										<UserX className='w-4 h-4' />
																									</button>
																								</>
																							) : (
																								<>
																									<button
																										onClick={() =>
																											handleStudentUnenroll(
																												student.id,
																												student.name,
																												course.id,
																												course.title
																											)
																										}
																										className='p-1 text-orange-500 hover:text-orange-600 transition-colors'
																										title='Suspend Course Access (preserve data)'
																									>
																										<UserMinus className='w-4 h-4' />
																									</button>
																									<button
																										onClick={() =>
																											handleStudentRemove(
																												student.id,
																												student.name,
																												course.id,
																												course.title
																											)
																										}
																										className='p-1 text-red-500 hover:text-red-600 transition-colors'
																										title='Remove from Course (delete all data)'
																									>
																										<UserX className='w-4 h-4' />
																									</button>
																								</>
																							)}
																						</>
																					)}

																					{/* Admin Direct Delete Button */}
																					<button
																						onClick={() =>
																							handleDeleteUser(student)
																						}
																						className='p-1 text-red-500 hover:text-red-600 transition-colors'
																						title='Delete User Account'
																					>
																						<Trash2 className='w-3 h-3' />
																					</button>
																				</div>
																			</td>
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
																							style={{
																								width: `${Math.min(
																									progress,
																									100
																								)}%`,
																							}}
																						></div>
																					</div>
																					<span className='text-sm font-medium'>
																						{progress}%
																					</span>
																				</div>
																			</td>
																			<td className='py-3'>
																				<button
																					onClick={() =>
																						setSelectedQuiz({
																							student,
																							progress,
																							courseId: course.id,
																							review,
																							enrollment:
																								course.enrollmentData?.find(
																									(e) =>
																										e.user_id === student.id
																								),
																						})
																					}
																					className='text-secondary-500 hover:text-secondary-600 text-sm'
																				>
																					View Details
																				</button>
																			</td>
																		</tr>
																	)
																)}

																{/* Add User Row */}
																<tr className='text-sm bg-gray-50 hover:bg-gray-100 transition-colors'>
																	<td
																		className='py-3'
																		colSpan={6}
																	>
																		<button
																			onClick={() => handleEnrollUser(course)}
																			className='flex items-center gap-2 text-green-600 hover:text-green-700 font-medium w-full text-left'
																		>
																			<UserPlus className='w-4 h-4' />
																			<span>
																				{studentProgress.length === 0
																					? 'Enroll first user in this course'
																					: 'Enroll another user in this course'}
																			</span>
																		</button>
																	</td>
																</tr>
															</tbody>
														</table>
													</div>
												)}
											</div>
										</div>
									);
								})}
							</div>
						)}

						{showCourseModal && (
							<CourseEditor
								course={editingCourse || undefined}
								onSave={handleSaveCourse}
								onClose={() => {
									setShowCourseModal(false);
									setEditingCourse(null);
								}}
							/>
						)}

						{showNewsModal && (
							<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
								<div className='bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto'>
									<div className='flex items-center justify-between p-4 border-b border-gray-200'>
										<h2 className='text-lg font-semibold'>
											{editingNews ? 'Edit News' : 'Add News'}
										</h2>
										<button
											onClick={() => {
												setShowNewsModal(false);
												setEditingNews(null);
												setCurrentThumbnail('');
											}}
											className='text-gray-400 hover:text-gray-600'
										>
											<X className='w-5 h-5' />
										</button>
									</div>

									<form
										id='news-form'
										onSubmit={handleSaveNews}
										className='p-4 space-y-4'
									>
										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Title
											</label>
											<input
												type='text'
												name='title'
												defaultValue={editingNews?.title}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
												required
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Thumbnail Image
											</label>
											<div className='space-y-2'>
												<div className='flex items-center gap-3'>
													<button
														type='button'
														onClick={() =>
															document
																.getElementById('thumbnail-upload')
																?.click()
														}
														disabled={uploadingThumbnail}
														className='flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
													>
														{uploadingThumbnail ? (
															<div className='animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-gray-600'></div>
														) : (
															<Image className='w-4 h-4' />
														)}
														{uploadingThumbnail
															? 'Uploading...'
															: 'Choose Image'}
													</button>
													<span className='text-sm text-gray-500'>
														Optional thumbnail (max 5MB)
													</span>
												</div>
												<input
													type='file'
													id='thumbnail-upload'
													accept='image/*'
													onChange={handleThumbnailUpload}
													className='hidden'
												/>
												{(currentThumbnail || editingNews?.thumbnail_url) && (
													<div className='mt-2'>
														<img
															src={
																currentThumbnail || editingNews.thumbnail_url
															}
															alt='Thumbnail preview'
															className='w-20 h-20 object-cover rounded border'
														/>
														<p className='text-xs text-gray-500 mt-1'>
															{currentThumbnail &&
															currentThumbnail !== editingNews?.thumbnail_url
																? 'New thumbnail'
																: 'Current thumbnail'}
														</p>
													</div>
												)}
											</div>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Description (Summary)
											</label>
											<textarea
												name='description'
												defaultValue={editingNews?.description}
												rows={2}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
												placeholder='Brief summary of the news...'
												required
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Body (Full Content)
											</label>
											<RichTextEditor
												value={newsBody}
												onChange={setNewsBody}
												label='Body (Full Content)'
												placeholder='Full news article content...'
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Author Name
											</label>
											<input
												type='text'
												name='author_name'
												defaultValue={editingNews?.author_name}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
												required
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Tags (comma separated)
											</label>
											<input
												type='text'
												name='tags'
												defaultValue={editingNews?.tags?.join(', ')}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
												placeholder='tag1, tag2, tag3'
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Button (optional)
											</label>
											<div className='flex flex-col sm:flex-row gap-2'>
												<input
													type='text'
													name='button_text'
													maxLength={60}
													defaultValue={editingNews?.button_text || ''}
													className='sm:w-2/5 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
													placeholder='Button text, e.g. Register now'
												/>
												<input
													type='url'
													name='button_url'
													defaultValue={editingNews?.button_url || ''}
													className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
													placeholder='https://jingwupai.org/classes'
												/>
											</div>
											<p className='text-xs text-gray-500 mt-1'>
												Shown in the email and on the article. Leave both blank
												for no button.
											</p>
										</div>

										<div className='flex items-center gap-2'>
											<input
												type='checkbox'
												name='important'
												id='important'
												value='true'
												defaultChecked={editingNews?.is_important}
												className='rounded text-red-500 focus:ring-red-500'
											/>
											<label
												htmlFor='important'
												className='text-sm text-gray-700'
											>
												Mark as important
											</label>
										</div>

										{!editingNews?.newsletter_sent_at && (
											<div className='flex items-center gap-2'>
												<input
													type='checkbox'
													name='send_newsletter'
													id='send_newsletter'
													value='true'
													checked={newsletterChecked}
													onChange={(e) => setNewsletterChecked(e.target.checked)}
													className='rounded text-red-500 focus:ring-red-500'
												/>
												<label
													htmlFor='send_newsletter'
													className='text-sm text-gray-700'
												>
													{editingNews?.status === 'published'
														? 'Email this to all subscribers (preview first)'
														: "Send as newsletter: saves as a draft and shows the email. Nothing is published or sent until you confirm."}
												</label>
											</div>
										)}

										<div className='flex justify-end gap-2 pt-4'>
											<button
												type='button'
												onClick={() => {
													setShowNewsModal(false);
													setEditingNews(null);
													setCurrentThumbnail('');
												}}
												className='px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors'
											>
												Cancel
											</button>
											<button
												type='submit'
												className='px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors'
											>
												{newsletterChecked && editingNews?.status !== 'published'
													? 'Save draft & preview email'
													: editingNews
													? 'Save Changes'
													: 'Add News'}
											</button>
										</div>
									</form>
								</div>
							</div>
						)}

						{newsletterNews && (
							<NewsletterDialog
								news={newsletterNews}
								onClose={() => setNewsletterNews(null)}
								onChanged={async () => setNews(await newsService.getAllAdminNews())}
							/>
						)}

						{selectedQuiz && (
							<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
								<div className='bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto'>
									<div className='p-4 border-b border-gray-200'>
										<div className='flex items-center justify-between'>
											<h2 className='text-lg font-semibold'>
												Progress Details - {selectedQuiz.student.name}
											</h2>
											<button
												onClick={() => setSelectedQuiz(null)}
												className='text-gray-400 hover:text-gray-600'
											>
												<X className='w-5 h-5' />
											</button>
										</div>
									</div>

									<div className='p-4 space-y-6'>
										{/* Overall Progress */}
										<div className='bg-gray-50 p-4 rounded-lg'>
											<h3 className='font-medium mb-3'>Course Progress</h3>
											<div className='flex items-center justify-between mb-2'>
												<span className='text-sm text-gray-600'>
													Overall Completion
												</span>
												<span className='font-medium'>
													{selectedQuiz.progress}%
												</span>
											</div>
											<div className='w-full bg-gray-200 rounded-full h-3'>
												<div
													className='bg-secondary-500 h-3 rounded-full transition-all duration-300'
													style={{
														width: `${Math.min(selectedQuiz.progress, 100)}%`,
													}}
												></div>
											</div>
										</div>

										{/* Enrollment Details */}
										{selectedQuiz.enrollment && (
											<div className='bg-gray-50 p-4 rounded-lg'>
												<h3 className='font-medium mb-3'>
													Enrollment Information
												</h3>
												<div className='space-y-2 text-sm'>
													<div className='flex justify-between'>
														<span className='text-gray-600'>Start Date:</span>
														<span className='font-medium'>
															{selectedQuiz.enrollment.start_date
																? formatDate(selectedQuiz.enrollment.start_date)
																: 'N/A'}
														</span>
													</div>
													<div className='flex justify-between'>
														<span className='text-gray-600'>Status:</span>
														<span
															className={`px-2 py-1 rounded text-xs font-medium ${
																selectedQuiz.enrollment.completed_date
																	? 'bg-green-100 text-green-800'
																	: 'bg-blue-100 text-blue-800'
															}`}
														>
															{selectedQuiz.enrollment.completed_date
																? 'Completed'
																: 'In Progress'}
														</span>
													</div>
													{selectedQuiz.enrollment.completed_date && (
														<div className='flex justify-between'>
															<span className='text-gray-600'>
																Completed Date:
															</span>
															<span className='font-medium'>
																{formatDate(
																	selectedQuiz.enrollment.completed_date
																)}
															</span>
														</div>
													)}
												</div>
											</div>
										)}

										{/* Student Information */}
										<div className='bg-gray-50 p-4 rounded-lg'>
											<h3 className='font-medium mb-3'>Student Information</h3>
											<div className='flex items-center gap-3 mb-3'>
												<img
													src={selectedQuiz.student.avatar}
													alt={selectedQuiz.student.name}
													className='w-12 h-12 rounded-full object-cover'
												/>
												<div>
													<p className='font-medium'>
														{selectedQuiz.student.name}
													</p>
													<p className='text-sm text-gray-600'>
														{selectedQuiz.student.email}
													</p>
												</div>
											</div>
										</div>

										{/* Course Rating & Review */}
										<div className='bg-gray-50 p-4 rounded-lg'>
											<h3 className='font-medium mb-3'>
												Course Rating & Review
											</h3>

											{selectedQuiz.review ? (
												<div className='space-y-3'>
													<div className='flex items-center gap-2'>
														<div className='flex items-center gap-1'>
															{[1, 2, 3, 4, 5].map((star) => (
																<Star
																	key={star}
																	className={`w-4 h-4 ${
																		star <= selectedQuiz.review.rating
																			? 'text-yellow-400 fill-current'
																			: 'text-gray-300'
																	}`}
																/>
															))}
														</div>
														<span className='font-medium'>
															{selectedQuiz.review.rating}/5
														</span>
														<span className='text-sm text-gray-500'>
															•{' '}
															{new Date(
																selectedQuiz.review.created_at
															).toLocaleDateString()}
														</span>
													</div>

													{selectedQuiz.review.review_text && (
														<div>
															<h4 className='font-medium text-gray-700 mb-2'>
																Review Feedback:
															</h4>
															<div className='p-3 bg-white rounded border-l-4 border-secondary-500'>
																<p className='text-gray-700'>
																	{selectedQuiz.review.review_text}
																</p>
															</div>
															<div className='mt-2 text-sm text-gray-600'>
																<span>
																	👍 {selectedQuiz.review.helpful_count || 0}{' '}
																	people found this helpful
																</span>
															</div>
														</div>
													)}

													{selectedQuiz.review.is_verified && (
														<span className='inline-flex items-center px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full'>
															Verified Purchase
														</span>
													)}
												</div>
											) : (
												<div className='text-center py-4 text-gray-500'>
													<Star className='w-8 h-8 text-gray-300 mx-auto mb-2' />
													<p>Student hasn't rated this course yet</p>
												</div>
											)}
										</div>

										{/* Completed Lessons */}
										<div className='bg-gray-50 p-4 rounded-lg'>
											<h3 className='font-medium mb-3'>Completed Lessons</h3>
											{loadingLessons ? (
												<div className='text-center py-4'>
													<div className='animate-spin rounded-full h-6 w-6 border-b-2 border-secondary-500 mx-auto'></div>
													<p className='text-sm text-gray-600 mt-2'>
														Loading lessons...
													</p>
												</div>
											) : completedLessons.length > 0 ? (
												<div className='space-y-3 max-h-60 overflow-y-auto'>
													{completedLessons.map((lesson) => (
														<div
															key={lesson.lesson_id}
															className='bg-white p-3 rounded border'
														>
															<div className='flex items-start justify-between'>
																<div className='flex-1'>
																	<div className='flex items-center gap-2 mb-1'>
																		<span className='font-medium text-sm'>
																			{lesson.lesson_title}
																		</span>
																		<span className='px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full'>
																			{lesson.lesson_type}
																		</span>
																	</div>
																	<p className='text-xs text-gray-600 mb-1'>
																		Module: {lesson.module_title}
																	</p>
																	<p className='text-xs text-gray-500'>
																		Completed:{' '}
																		{new Date(
																			lesson.completed_at
																		).toLocaleDateString()}
																	</p>
																	{lesson.quiz_score && (
																		<p className='text-xs text-green-600 font-medium'>
																			Quiz Score: {lesson.quiz_score}%
																		</p>
																	)}
																</div>
																<div className='text-green-500 ml-2'>
																	<svg
																		className='w-4 h-4'
																		fill='currentColor'
																		viewBox='0 0 20 20'
																	>
																		<path
																			fillRule='evenodd'
																			d='M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z'
																			clipRule='evenodd'
																		/>
																	</svg>
																</div>
															</div>
														</div>
													))}
												</div>
											) : (
												<div className='text-center py-6 text-gray-500'>
													<svg
														className='w-8 h-8 mx-auto mb-2 text-gray-400'
														fill='none'
														stroke='currentColor'
														viewBox='0 0 24 24'
													>
														<path
															strokeLinecap='round'
															strokeLinejoin='round'
															strokeWidth={2}
															d='M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'
														/>
													</svg>
													<p className='text-sm'>No lessons completed yet</p>
												</div>
											)}
										</div>

										{/* Quiz Results */}
										<div className='bg-gray-50 p-4 rounded-lg mt-4'>
											<h3 className='font-medium mb-3 flex items-center gap-2'>
												<Trophy className='w-4 h-4 text-yellow-500' />
												Quiz Results
											</h3>
											{loadingQuizResults ? (
												<div className='text-center py-4'>
													<div className='animate-spin rounded-full h-6 w-6 border-b-2 border-secondary-500 mx-auto'></div>
													<p className='text-sm text-gray-600 mt-2'>
														Loading quiz results...
													</p>
												</div>
											) : quizResults.length > 0 ? (
												<div className='space-y-3 max-h-60 overflow-y-auto'>
													{quizResults.map((quiz) => (
														<div
															key={quiz.lessonId}
															className='bg-white p-3 rounded border'
														>
															<div className='flex items-start justify-between mb-2'>
																<div className='flex-1'>
																	<div className='flex items-center gap-2 mb-1'>
																		<BookOpen className='w-4 h-4 text-primary-600' />
																		<span className='font-medium text-sm'>
																			{quiz.lessonTitle}
																		</span>
																		<span className='px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full'>
																			Quiz
																		</span>
																	</div>
																	<p className='text-xs text-gray-600 mb-1'>
																		Module: {quiz.moduleTitle}
																	</p>
																	<div className='grid grid-cols-3 gap-2 text-xs'>
																		<div>
																			<span className='text-gray-500'>
																				Attempts:
																			</span>
																			<div className='font-medium'>
																				{quiz.totalAttempts}
																			</div>
																		</div>
																		<div>
																			<span className='text-gray-500'>
																				Latest:
																			</span>
																			<div className='font-medium'>
																				{quiz.latestScore}%
																			</div>
																		</div>
																		<div>
																			<span className='text-gray-500'>
																				Completed:
																			</span>
																			<div className='font-medium'>
																				{quiz.completedAt
																					? new Date(
																							quiz.completedAt
																					  ).toLocaleDateString()
																					: 'N/A'}
																			</div>
																		</div>
																	</div>
																</div>
																<div className='text-right ml-2'>
																	<div className='text-lg font-bold text-primary-600'>
																		{quiz.bestScore}%
																	</div>
																	<div className='text-xs text-gray-500'>
																		Best Score
																	</div>
																	{quiz.bestScore >= 70 && (
																		<div className='mt-1'>
																			<span className='inline-flex items-center px-1.5 py-0.5 bg-green-100 text-green-700 text-xs rounded-full'>
																				✓ Passed
																			</span>
																		</div>
																	)}
																</div>
															</div>
														</div>
													))}

													{/* Overall Performance Summary */}
													<div className='pt-3 border-t border-gray-200'>
														<div className='flex justify-between items-center text-sm'>
															<span className='font-medium text-gray-700'>
																Overall Quiz Performance:
															</span>
															<span className='font-bold text-primary-600'>
																{quizResults.length > 0
																	? Math.round(
																			quizResults.reduce(
																				(sum, quiz) => sum + quiz.bestScore,
																				0
																			) / quizResults.length
																	  )
																	: 0}
																% Average
															</span>
														</div>
													</div>
												</div>
											) : (
												<div className='text-center py-6 text-gray-500'>
													<Trophy className='w-8 h-8 mx-auto mb-2 text-gray-400' />
													<p className='text-sm'>No quiz results available</p>
													<p className='text-xs'>
														Student hasn't completed any quizzes yet
													</p>
												</div>
											)}
										</div>
									</div>
								</div>
							</div>
						)}
					</>
				) : (
					<>
						<div className='flex items-center gap-4 mb-8'>
							<button
								onClick={() => setSelectedCourse(null)}
								className='text-gray-600 hover:text-gray-900'
							>
								← Back to Courses
							</button>
							<h1 className='text-2xl font-bold'>{selectedCourse.title}</h1>
						</div>

						<div className='flex items-center justify-between mb-8'>
							<h2 className='text-lg font-semibold'>Course Modules</h2>
							<div className='flex items-center gap-3'>
								<button
									onClick={() => setShowPreviewManager(true)}
									className='flex items-center gap-2 bg-secondary-600 text-white px-4 py-2 rounded-lg hover:bg-secondary-700 transition-colors'
								>
									<BookOpen className='w-5 h-5' />
									Course Previews
								</button>
							</div>
						</div>

						{/* Modules on the left; Add Module floats beside them while scrolling */}
						<div className='flex items-start gap-6'>
						<div className='flex-1 min-w-0'>

						<DndContext
							sensors={sensors}
							collisionDetection={courseCollision}
							onDragStart={handleDragStart}
							onDragMove={handleDragMove}
							onDragOver={handleDragMove}
							onDragEnd={handleDragEnd}
							onDragCancel={() => {
								setLessonDrop(null);
								setDraggedLesson(null);
							}}
						>
							<SortableContext
								items={selectedCourse.modules.map((m) => moduleDragId(m.id))}
								strategy={verticalListSortingStrategy}
							>
								<div className='space-y-6'>
									{selectedCourse.modules.map((module) => (
										<SortableModule
											key={module.id}
											module={module}
											courseId={selectedCourse.id}
											onUpdate={updateModule}
											onDelete={deleteModule}
											onAddLesson={addLesson}
											onUpdateLesson={updateLesson}
											onDeleteLesson={deleteLesson}
											dropIndex={lessonDrop?.moduleId === module.id ? lessonDrop.index : null}
										/>
									))}
								</div>
							</SortableContext>
							<DragOverlay>
								{draggedLesson && (
									<div className='flex items-center gap-3 px-4 py-3 bg-white rounded-lg border-2 border-secondary-500 shadow-lg cursor-grabbing'>
										<GripVertical className='w-4 h-4 text-gray-400' />
										<span className='font-medium'>{draggedLesson.title}</span>
									</div>
								)}
							</DragOverlay>
						</DndContext>
						</div>
						<div className='sticky top-24 shrink-0'>
							<button
								onClick={addModule}
								className='flex items-center gap-2 whitespace-nowrap bg-primary-700 text-white px-4 py-2 rounded-lg shadow-md hover:bg-secondary-500 transition-colors'
							>
								<Plus className='w-5 h-5' />
								Add Module
							</button>
						</div>
						</div>
					</>
				)}
			</div>

			{/* Confirm Dialog */}
			<ConfirmDialog
				isOpen={confirmDialog.isOpen}
				title='Delete Course'
				message={`Are you sure you want to delete "${confirmDialog.course?.title}"? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteCourse}
				onCancel={() => setConfirmDialog({ isOpen: false, course: null })}
			/>

			{/* Module Delete Dialog */}
			<ConfirmDialog
				isOpen={moduleDeleteDialog.isOpen}
				title='Delete Module'
				message={`Are you sure you want to delete "${moduleDeleteDialog.moduleTitle}"? This will also delete all lessons in this module. This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteModule}
				onCancel={() =>
					setModuleDeleteDialog({
						isOpen: false,
						moduleId: '',
						moduleTitle: '',
					})
				}
			/>

			{/* Lesson Delete Dialog */}
			<ConfirmDialog
				isOpen={lessonDeleteDialog.isOpen}
				title='Delete Lesson'
				message={`Are you sure you want to delete "${lessonDeleteDialog.lessonTitle}"? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteLesson}
				onCancel={() =>
					setLessonDeleteDialog({
						isOpen: false,
						moduleId: '',
						lessonId: '',
						lessonTitle: '',
					})
				}
			/>

			{/* News Delete Dialog */}
			<ConfirmDialog
				isOpen={newsDeleteDialog.isOpen}
				title='Delete News'
				message={`Are you sure you want to delete "${newsDeleteDialog.newsTitle}"? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteNews}
				onCancel={() =>
					setNewsDeleteDialog({
						isOpen: false,
						newsId: 0,
						newsTitle: '',
					})
				}
			/>

			{/* Review Delete Dialog */}
			<ConfirmDialog
				isOpen={reviewDeleteDialog.isOpen}
				title='Delete Review'
				message={`Are you sure you want to delete this review: "${reviewDeleteDialog.reviewText}"? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteReview}
				onCancel={() =>
					setReviewDeleteDialog({
						isOpen: false,
						reviewId: 0,
						reviewText: '',
					})
				}
			/>

			{/* Testimonial Delete Dialog */}
			<ConfirmDialog
				isOpen={testimonialDeleteDialog.isOpen}
				title='Delete Testimonial'
				message={`Are you sure you want to delete this testimonial from "${testimonialDeleteDialog.testimonialTitle}"? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteTestimonial}
				onCancel={() =>
					setTestimonialDeleteDialog({
						isOpen: false,
						testimonialId: 0,
						testimonialTitle: '',
					})
				}
			/>

			{/* User Delete Dialog */}
			<ConfirmDialog
				isOpen={userDeleteDialog.isOpen}
				title='Delete User Account'
				message={`Are you sure you want to permanently delete ${userDeleteDialog.user?.name}'s account? This action cannot be undone and will remove all user data including course progress, reviews, and account information.`}
				confirmText='Delete User'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteUser}
				onCancel={() => setUserDeleteDialog({ isOpen: false, user: null })}
			/>

			{/* Enroll User Dialog */}
			{enrollUserDialog.isOpen && (
				<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg w-full max-w-md'>
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<h2 className='text-lg font-semibold'>
								Enroll User in {enrollUserDialog.course?.title}
							</h2>
							<button
								onClick={() =>
									setEnrollUserDialog({
										isOpen: false,
										course: null,
										selectedUserId: '',
										availableUsers: [],
										loading: false,
									})
								}
								className='text-gray-400 hover:text-gray-600'
							>
								<X className='w-5 h-5' />
							</button>
						</div>
						<div className='p-4'>
							{enrollUserDialog.loading ? (
								<div className='flex items-center justify-center py-8'>
									<div className='w-8 h-8 border-2 border-secondary-500 border-t-transparent rounded-full animate-spin'></div>
								</div>
							) : (
								<>
									<div className='mb-4'>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Select User to Enroll
										</label>
										{enrollUserDialog.availableUsers.length === 0 ? (
											<div className='text-sm text-gray-500 p-4 bg-gray-50 rounded-lg text-center'>
												All users are already enrolled in this course.
											</div>
										) : (
											<select
												value={enrollUserDialog.selectedUserId}
												onChange={(e) =>
													setEnrollUserDialog((prev) => ({
														...prev,
														selectedUserId: e.target.value,
													}))
												}
												className='w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
											>
												<option value=''>Select a user...</option>
												{enrollUserDialog.availableUsers.map((user) => (
													<option
														key={user.id}
														value={user.id}
													>
														{user.name} ({user.email})
													</option>
												))}
											</select>
										)}
									</div>
									{enrollUserDialog.availableUsers.length > 0 && (
										<div className='flex items-center justify-end gap-3 pt-4 border-t border-gray-200'>
											<button
												onClick={() =>
													setEnrollUserDialog({
														isOpen: false,
														course: null,
														selectedUserId: '',
														availableUsers: [],
														loading: false,
													})
												}
												className='px-4 py-2 text-gray-600 hover:text-gray-800'
											>
												Cancel
											</button>
											<button
												onClick={confirmEnrollUser}
												disabled={!enrollUserDialog.selectedUserId}
												className='px-4 py-2 bg-secondary-500 text-white rounded hover:bg-secondary-600 disabled:opacity-50 disabled:cursor-not-allowed'
											>
												Enroll User
											</button>
										</div>
									)}
								</>
							)}
						</div>
					</div>
				</div>
			)}

			{/* Testimonials Management Modal */}
			{showTestimonialsModal && (
				<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<h2 className='text-lg font-semibold'>
								{testimonialsView === 'list'
									? 'Testimonials Management'
									: testimonialsView === 'add'
									? 'Add New Testimonial'
									: 'Edit Testimonial'}
							</h2>
							<button
								onClick={() => {
									setShowTestimonialsModal(false);
									setTestimonialsView('list');
									setEditingTestimonial(null);
								}}
								className='text-gray-400 hover:text-gray-600'
							>
								<X className='w-5 h-5' />
							</button>
						</div>

						<div className='p-4'>
							{testimonialsView === 'list' ? (
								// List view
								<div className='space-y-4'>
									<div className='flex items-center justify-between'>
										<p className='text-sm text-gray-600'>
											Manage student testimonials and feedback
										</p>
										<button
											onClick={() => {
												setTestimonialsView('add');
												setEditingTestimonial(null);
												resetTestimonialForm();
											}}
											className='flex items-center gap-2 px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors'
										>
											<Plus className='w-4 h-4' />
											Add Testimonial
										</button>
									</div>

									{testimonialsLoading ? (
										<div className='text-center py-8'>
											<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-secondary-600 mx-auto'></div>
											<p className='text-gray-500 mt-2'>
												Loading testimonials...
											</p>
										</div>
									) : testimonials.length === 0 ? (
										<div className='text-center py-8'>
											<MessageSquare className='h-12 w-12 text-gray-300 mx-auto mb-4' />
											<h3 className='text-lg font-medium text-gray-900 mb-2'>
												No Testimonials Yet
											</h3>
											<p className='text-gray-500'>
												Start by adding your first testimonial.
											</p>
										</div>
									) : (
										<div className='space-y-3 max-h-96 overflow-y-auto'>
											{testimonials.map((testimonial) => (
												<div
													key={testimonial.id}
													className='border border-gray-200 rounded-lg p-4 hover:bg-gray-50'
												>
													<div className='flex items-start justify-between'>
														<div className='flex-1 min-w-0'>
															<div className='flex items-center gap-3 mb-2'>
																<h4 className='font-medium text-gray-900 truncate'>
																	{testimonial.student_name}
																</h4>
																{testimonial.student_location && (
																	<span className='text-sm text-gray-500'>
																		{testimonial.student_location}
																	</span>
																)}
																<div className='flex items-center gap-2'>
																	<span
																		className={`px-2 py-1 text-xs rounded-full ${
																			testimonial.is_approved
																				? 'bg-green-100 text-green-800'
																				: 'bg-yellow-100 text-yellow-800'
																		}`}
																	>
																		{testimonial.is_approved
																			? 'Approved'
																			: 'Pending'}
																	</span>
																	{testimonial.is_featured && (
																		<span className='px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800'>
																			Featured
																		</span>
																	)}
																</div>
															</div>

															<div className='mb-3'>
																<p className='text-sm font-medium text-gray-700 mb-1'>
																	Training Context:
																</p>
																<p className='text-sm text-gray-600 bg-gray-50 p-2 rounded'>
																	{testimonial.instructor_context}
																</p>
															</div>

															<blockquote className='text-sm text-gray-700 mb-3 italic border-l-2 border-gray-300 pl-3'>
																"{testimonial.testimonial_text}"
															</blockquote>

															<div className='flex items-center gap-4 text-xs text-gray-500'>
																<span>
																	Submitted:{' '}
																	{new Date(
																		testimonial.submitted_at
																	).toLocaleDateString()}
																</span>
																{testimonial.approved_at && (
																	<span>
																		Approved:{' '}
																		{new Date(
																			testimonial.approved_at
																		).toLocaleDateString()}
																	</span>
																)}
																{testimonial.student_email && (
																	<span>
																		Email: {testimonial.student_email}
																	</span>
																)}
															</div>
														</div>

														<div className='flex items-center gap-2 ml-4'>
															{!testimonial.is_approved && (
																<button
																	onClick={() =>
																		handleApproveTestimonial(testimonial.id)
																	}
																	className='p-2 text-green-500 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors'
																	title='Approve testimonial'
																>
																	<CheckCircle className='w-4 h-4' />
																</button>
															)}
															<button
																onClick={() =>
																	handleToggleTestimonialFeatured(
																		testimonial.id
																	)
																}
																className={`p-2 rounded-lg transition-colors ${
																	testimonial.is_featured
																		? 'text-blue-600 hover:text-blue-800 hover:bg-blue-50'
																		: 'text-gray-500 hover:text-blue-600 hover:bg-blue-50'
																}`}
																title={
																	testimonial.is_featured
																		? 'Remove from featured'
																		: 'Mark as featured'
																}
															>
																<Star
																	className={`w-4 h-4 ${
																		testimonial.is_featured
																			? 'fill-current'
																			: ''
																	}`}
																/>
															</button>
															<button
																onClick={() =>
																	handleEditTestimonial(testimonial)
																}
																className='p-2 text-gray-500 hover:text-secondary-500 hover:bg-secondary-50 rounded-lg transition-colors'
																title='Edit testimonial'
															>
																<Pencil className='w-4 h-4' />
															</button>
															<button
																onClick={() =>
																	handleDeleteTestimonial(
																		testimonial.id,
																		testimonial.student_name
																	)
																}
																className='p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors'
																title='Delete testimonial'
															>
																<Trash2 className='w-4 h-4' />
															</button>
														</div>
													</div>
												</div>
											))}
										</div>
									)}
								</div>
							) : (
								// Add/Edit form view
								<form
									onSubmit={handleSubmitTestimonial}
									className='space-y-6'
								>
									<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Student Name *
											</label>
											<input
												type='text'
												value={testimonialFormData.student_name}
												onChange={(e) =>
													setTestimonialFormData((prev) => ({
														...prev,
														student_name: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												placeholder='Enter student full name'
												required
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Student Email
											</label>
											<input
												type='email'
												value={testimonialFormData.student_email}
												onChange={(e) =>
													setTestimonialFormData((prev) => ({
														...prev,
														student_email: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												placeholder='student@example.com'
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Student Location
											</label>
											<input
												type='text'
												value={testimonialFormData.student_location}
												onChange={(e) =>
													setTestimonialFormData((prev) => ({
														...prev,
														student_location: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												placeholder='City, State or Country'
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Photo URL
											</label>
											<input
												type='url'
												value={testimonialFormData.photo_url}
												onChange={(e) =>
													setTestimonialFormData((prev) => ({
														...prev,
														photo_url: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												placeholder='https://example.com/photo.jpg'
											/>
										</div>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Training Context *
										</label>
										<input
											type='text'
											value={testimonialFormData.instructor_context}
											onChange={(e) =>
												setTestimonialFormData((prev) => ({
													...prev,
													instructor_context: e.target.value,
												}))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
											placeholder='e.g., Private lessons with Sifu John, 6 months of Wing Chun training'
											required
										/>
										<p className='text-xs text-gray-500 mt-1'>
											Describe the training context or relationship with
											instructor
										</p>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Testimonial Text *
										</label>
										<textarea
											value={testimonialFormData.testimonial_text}
											onChange={(e) =>
												setTestimonialFormData((prev) => ({
													...prev,
													testimonial_text: e.target.value,
												}))
											}
											rows={6}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
											placeholder='Write the testimonial text here...'
											required
											minLength={100}
											maxLength={2000}
										/>
										<p className='text-xs text-gray-500 mt-1'>
											{testimonialFormData.testimonial_text.length}/2000
											characters (minimum 100 required)
										</p>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Video URL (Optional)
										</label>
										<input
											type='url'
											value={testimonialFormData.video_url}
											onChange={(e) =>
												setTestimonialFormData((prev) => ({
													...prev,
													video_url: e.target.value,
												}))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
											placeholder='https://www.youtube.com/watch?v=...'
										/>
										<p className='text-xs text-gray-500 mt-1'>
											Optional video testimonial URL
										</p>
									</div>

									<div className='flex gap-3 pt-4 border-t border-gray-200'>
										<button
											type='button'
											onClick={() => {
												setTestimonialsView('list');
												resetTestimonialForm();
												setEditingTestimonial(null);
											}}
											className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
										>
											Cancel
										</button>
										<button
											type='submit'
											disabled={
												testimonialsLoading ||
												!testimonialFormData.student_name ||
												!testimonialFormData.instructor_context ||
												!testimonialFormData.testimonial_text ||
												testimonialFormData.testimonial_text.length < 100
											}
											className='flex-1 px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 disabled:opacity-50 transition-colors'
										>
											{testimonialsLoading
												? 'Saving...'
												: testimonialsView === 'add'
												? 'Add Testimonial'
												: 'Update Testimonial'}
										</button>
									</div>
								</form>
							)}
						</div>
					</div>
				</div>
			)}

			{/* Coupon Management Modal */}
			{showCouponModal && (
				<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<h2 className='text-lg font-semibold'>Coupon Management</h2>
							<button
								onClick={() => setShowCouponModal(false)}
								className='text-gray-400 hover:text-gray-600'
							>
								<X className='w-5 h-5' />
							</button>
						</div>
						<div className='p-4'>
							<CouponManagement />
						</div>
					</div>
				</div>
			)}

			{/* Review Edit Modal */}
			{editingReview && (
				<LeaveReviewModal
					isOpen={showReviewModal}
					onClose={() => {
						setShowReviewModal(false);
						setEditingReview(null);
					}}
					onSubmit={handleUpdateReview}
					courseTitle={
						courses.find(
							(c) => String(c.id) === String(editingReview.course_id)
						)?.title || 'Unknown Course'
					}
					currentRating={editingReview.rating}
					currentReviewText={editingReview.review_text || ''}
					isEditing={true}
				/>
			)}

			{/* Guided Feedback Manager Modal */}
			{showGuidedFeedbackModal && selectedFeedbackCourse && (
				<GuidedFeedbackManager
					courseId={parseInt(selectedFeedbackCourse.id)}
					courseName={selectedFeedbackCourse.title}
					onClose={() => {
						setShowGuidedFeedbackModal(false);
						setSelectedFeedbackCourse(null);
					}}
				/>
			)}

			{/* Student Action Confirmation Dialog */}
			<ConfirmDialog
				isOpen={studentActionDialog.isOpen}
				title={
					studentActionDialog.action === 'unenroll'
						? 'Suspend Student Access'
						: studentActionDialog.action === 'reactivate'
						? 'Reactivate Student Access'
						: 'Remove Student Completely'
				}
				message={
					studentActionDialog.action === 'unenroll'
						? `Are you sure you want to suspend "${studentActionDialog.studentName}"'s access to "${studentActionDialog.courseName}"? Their progress and data will be preserved, but they won't be able to access the course until reactivated.`
						: studentActionDialog.action === 'reactivate'
						? `Are you sure you want to reactivate "${studentActionDialog.studentName}"'s access to "${studentActionDialog.courseName}"? They will be able to access the course and continue their progress.`
						: `Are you sure you want to completely remove "${studentActionDialog.studentName}" from "${studentActionDialog.courseName}"? This will delete ALL their progress data and cannot be undone.`
				}
				confirmText={
					studentActionDialog.action === 'unenroll'
						? 'Suspend Access'
						: studentActionDialog.action === 'reactivate'
						? 'Reactivate Access'
						: 'Remove Completely'
				}
				cancelText='Cancel'
				variant={
					studentActionDialog.action === 'unenroll'
						? 'warning'
						: studentActionDialog.action === 'reactivate'
						? 'info'
						: 'danger'
				}
				onConfirm={confirmStudentAction}
				onCancel={() =>
					setStudentActionDialog({
						isOpen: false,
						action: '' as 'unenroll' | 'remove' | 'reactivate',
						studentId: '',
						studentName: '',
						courseId: '',
						courseName: '',
					})
				}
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

			{/* Course Preview Manager Modal */}
			{showPreviewManager && (
				<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-hidden'>
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<h2 className='text-lg font-semibold'>Course Preview Manager</h2>
							<button
								onClick={() => setShowPreviewManager(false)}
								className='text-gray-400 hover:text-gray-600 transition-colors'
							>
								<X className='w-6 h-6' />
							</button>
						</div>
						<div
							className='overflow-y-auto'
							style={{ maxHeight: 'calc(90vh - 120px)' }}
						>
							<CoursePreviewManager
								selectedCourseId={selectedCourse?.id?.toString()}
							/>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default AdminPage;
