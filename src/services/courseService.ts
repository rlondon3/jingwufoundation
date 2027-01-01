/* eslint-disable @typescript-eslint/no-explicit-any */
import { releaseDateValue } from '../utils/releaseDate';
import api from './api';
import {
	ApiCourse,
	Course,
	CourseFeature,
	CourseProgress,
	SelectedFeature,
} from '../types';
import { userService } from './userService';
import { findCourseByParam } from '../seo/courses';

// Cache for admin avatar to avoid repeated API calls
let adminAvatarCache: string | null = null;

/**
 * Get the admin user's avatar
 */
const getAdminAvatar = async (): Promise<string | null> => {
	if (adminAvatarCache) {
		return adminAvatarCache;
	}

	// The user list needs sign-in; visitors get the logo (see InstructorAvatar)
	if (!localStorage.getItem('authToken')) return null;

	try {
		const usersResponse = await userService.getAllUsers();
		const users = usersResponse.users || usersResponse || [];
		const adminUser = users.find((user: any) => user.is_admin === true && user.avatar);

		if (adminUser?.avatar) {
			adminAvatarCache = adminUser.avatar;
			return adminUser.avatar;
		}
	} catch (error) {
		console.error('Error fetching admin avatar:', error);
	}

	return null;
};

/**
 * Transforms an API course to the frontend course format
 * This ensures backward compatibility with the existing UI
 */
const transformApiCourseToFrontend = (apiCourse: any): Course => {
	// Parse learning objectives and prerequisites from strings to arrays
	const learningObjectives = apiCourse.learning_objectives
		? apiCourse.learning_objectives.split('\n').filter((item: string) => item.trim())
		: [];

	const prerequisites = apiCourse.prerequisites
		? apiCourse.prerequisites.split('\n').filter((item: string) => item.trim())
		: [];

	// Calculate total lessons count - handle missing modules or lessons
	let totalLessons = 0;
	if (apiCourse.modules && Array.isArray(apiCourse.modules)) {
		totalLessons = apiCourse.modules.reduce((total: number, module: any) => {
			if (module.lessons && Array.isArray(module.lessons)) {
				return total + module.lessons.length;
			}
			return total;
		}, 0);
	}

	// Calculate estimated duration string
	const durationHours = Math.floor(apiCourse.estimated_hours || 0);
	const durationMinutes = Math.round(
		((apiCourse.estimated_hours || 0) - durationHours) * 60
	);
	// Empty when no length is set (a Series may have none): the length isn't shown
	const duration = durationHours || durationMinutes
		? `${durationHours}h ${durationMinutes > 0 ? `${durationMinutes}m` : ''}`.trim()
		: '';

	// Transform features to SelectedFeature objects

	const features: SelectedFeature[] = Array.isArray(apiCourse.features)
		? apiCourse.features.map((feature: any) => ({
				id: feature.id,
				name: feature.name,
		  }))
		: [];

	return {
		id: apiCourse.id.toString(),
		title: apiCourse.title,
		description: apiCourse.description,
		thumbnail:
			apiCourse.thumbnail_url ||
			'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=300&h=200',
		instructor: apiCourse.instructor_name,
		duration,
		totalLessons,
		completedLessons: 0, // Will be updated with user progress data
		modules:
			apiCourse.modules && Array.isArray(apiCourse.modules)
				? apiCourse.modules.map((module: any) => ({
						id: module.id.toString(),
						title: module.title,
						description: module.description || '',
						locked: !!module.locked,
						lessons:
							module.lessons && Array.isArray(module.lessons)
								? module.lessons
										.filter(
											(lesson: any) =>
												lesson && lesson.id !== null && lesson.title !== null
										)
										.map((lesson: any) => ({
											id: lesson.id.toString(),
											title: lesson.title,
											type: lesson.lesson_type || 'video',
											duration: lesson.duration_minutes
												? `${lesson.duration_minutes} min`
												: '0 min',
											completed: false,
											locked: !!lesson.locked,
											opensAt: lesson.opens_at || null,
											free: !!lesson.free,
											afterSwitch: !!lesson.after_switch,
											feedbackRequired: !!lesson.feedback_required,
											publishAt: lesson.publish_at || null,
											releasedAt: lesson.publish_at || lesson.created_at || null,
											order_sequence: lesson.order_sequence, // Preserve order sequence from API
											content: {
												videoUrl: lesson.content_url || '',
												playUrl: lesson.play_url || undefined,
												description:
													lesson.lesson_type === 'video'
														? lesson.content_text || ''
														: '',
												text:
													lesson.lesson_type === 'article'
														? lesson.content_text || ''
														: '',
												questions:
													lesson.lesson_type === 'quiz'
														? (() => {
																try {
																	return JSON.parse(
																		lesson.content_text || '[]'
																	);
																} catch {
																	return [];
																}
														  })()
														: [],
											},
										}))
								: [],
				  }))
				: [],
		skillLevel: apiCourse.skill_level.toLowerCase() as
			| 'beginner'
			| 'intermediate'
			| 'advanced'
			| 'all',
		prerequisites,
		learningObjectives,
		estimatedHours: apiCourse.estimated_hours,
		isPublished:
			apiCourse.is_published !== undefined ? apiCourse.is_published : true,
		isSeries: apiCourse.is_series || false,
		isCurrent: !!apiCourse.is_current,
		comingSoon: apiCourse.coming_soon || false,
		membershipModules: apiCourse.membership_modules ?? null,
		// Guided feedback that blocks progress, reached and not given yet
		feedbackRequired: apiCourse.feedback_required?.trigger_percentage ?? null,
		releaseDate: releaseDateValue(apiCourse.release_date) || null,
		thumbnailFocus: apiCourse.thumbnail_focus,
		launchCode: apiCourse.launch_code ?? undefined,
		hasLaunchCode: Boolean(apiCourse.launch_code || apiCourse.has_launch_code),
		category: apiCourse.category,
		language: apiCourse.language,
		lastUpdated: new Date(apiCourse.updated_at).toISOString().split('T')[0],
		rating: 4.5, // Default rating - would come from actual rating data
		enrolledStudents: 0, // Default - would come from actual enrollment data
		pricing: {
			regular: apiCourse.regular_price,
			currency: 'USD',
			features,
		},
	};
};

/**
 * Transforms a frontend Course to the API format
 */
const transformFrontendCourseToApi = (course: Course): any => {
	// Convert prerequisites and learning objectives from arrays to strings
	const prerequisites = Array.isArray(course.prerequisites)
		? course.prerequisites.join('\n')
		: '';

	const learningObjectives = Array.isArray(course.learningObjectives)
		? course.learningObjectives.join('\n')
		: '';

	// Extract feature IDs for API call
	const featureIds = Array.isArray(course.pricing?.features)
		? course.pricing.features.map((f) => f.id)
		: [];

	// Create the API course object
	const apiCourse = {
		title: course.title,
		category: course.category,
		description: course.description,
		thumbnail_url: course.thumbnail,
		instructor_name: course.instructor,
		skill_level:
			course.skillLevel.charAt(0).toUpperCase() + course.skillLevel.slice(1), // Capitalize first letter
		language: course.language,
		estimated_hours: course.estimatedHours,
		regular_price: course.pricing.regular,
		prerequisites,
		learning_objectives: learningObjectives,
		is_published: course.isPublished,
		is_series: course.isSeries,
		coming_soon: course.comingSoon || false,
		...(course.releaseDate !== undefined && { release_date: course.releaseDate || null }),
		...(course.thumbnailFocus && { thumbnail_focus: course.thumbnailFocus }),
		// Only the editor sets this; other saves leave the code alone
		...(course.launchCode !== undefined && { launch_code: course.launchCode }),
		features: featureIds, // Send feature IDs as a simple array
	};

	return apiCourse;
};

/**
 * Course Service - handles all API calls related to courses
 */
export const courseService = {
	// Get all published courses with full details including modules and enrollment
	getAllCourses: async (): Promise<Course[]> => {
		try {
			const response = await api.get<any[]>('/courses');

			// Check if we received an array of courses
			if (Array.isArray(response.data)) {
				// Get admin avatar for instructor images
				const adminAvatar = await getAdminAvatar();

				// Fetch full details for each course to get modules and enrollment
				const coursesWithDetails = await Promise.all(
					response.data.map(async (course) => {
						try {
							// Get full course details including modules
							const fullCourseResponse = await api.get(`/courses/${course.id}`);

							// Get enrollment data for this course
							let enrollmentCount = 0;
							let enrolledStudents: any[] = [];
							try {
								const enrollmentResponse = await api.get('/enrollments');
								const allEnrollments = enrollmentResponse.data || [];

								// Filter enrollments for this course
								enrolledStudents = allEnrollments.filter(
									(enrollment: any) =>
										String(enrollment.course_id) === String(course.id)
								);
								enrollmentCount = enrolledStudents.length;
							} catch (enrollmentError) {
								console.error(
									`Error fetching enrollment for course ${course.id}:`,
									enrollmentError
								);
							}

							const transformedCourse = transformApiCourseToFrontend(
								fullCourseResponse.data
							);
							// Add enrollment data
							transformedCourse.enrolledStudents = enrollmentCount;
							transformedCourse.enrollmentData = enrolledStudents;
							// Add admin avatar as instructor avatar
							transformedCourse.instructorAvatar = adminAvatar || undefined;

							return transformedCourse;
						} catch (error) {
							console.error(
								`Error fetching details for course ${course.id}:`,
								error
							);
							// Fallback to basic course data without modules
							const fallbackCourse = transformApiCourseToFrontend(course);
							fallbackCourse.instructorAvatar = adminAvatar || undefined;
							return fallbackCourse;
						}
					})
				);
				return coursesWithDetails;
			} else {
				console.error('API did not return an array:', response.data);
				throw new Error('API response is not in the expected format');
			}
		} catch (error: any) {
			console.error('API Error in getAllCourses:', error.message);
			throw error;
		}
	},

	// Get enrolled students for a course
	getCourseStudents: async (courseId: string): Promise<any[]> => {
		try {
			const response = await api.get(`/courses/${courseId}/students`);
			return response.data || [];
		} catch (error: any) {
			console.error(
				`Error fetching students for course ${courseId}:`,
				error.message
			);
			return [];
		}
	},

	// Get a single course with full details
	getCourse: async (id: string): Promise<Course> => {
		try {
			const response = await api.get<ApiCourse>(`/courses/${id}`);

			// Transform the course data
			const course = transformApiCourseToFrontend(response.data);

			// Get admin avatar for instructor image
			const adminAvatar = await getAdminAvatar();
			course.instructorAvatar = adminAvatar || undefined;

			return course;
		} catch (error: any) {
			console.error(`Error fetching course ${id}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Courses for the public site: published ones, then unpublished ones
	// marked Coming soon. No login, so no enrollment counts or admin avatar;
	// those endpoints need a token.
	getPublicCourses: async (): Promise<Course[]> => {
		const response = await api.get<any[]>('/courses');
		const listed = (Array.isArray(response.data) ? response.data : []).filter(
			(course) =>
				!course.is_series && (course.is_published || course.coming_soon)
		);
		return [
			...listed.filter((c) => c.is_published),
			...listed.filter((c) => !c.is_published),
		].map(transformApiCourseToFrontend);
	},

	// One published course for its public page, with the raw record for its
	// search metadata; null when it isn't on offer
	getPublicCourse: async (
		param: string
	): Promise<{ course: Course; record: ApiCourse } | null> => {
		// The address is the course's title slug, or its number
		const list = await api.get<ApiCourse[]>('/courses');
		const match = findCourseByParam(
			(Array.isArray(list.data) ? list.data : []).filter(
				(c) => !c.is_series && (c.is_published || c.coming_soon)
			),
			param
		);
		if (!match) return null;
		const response = await api.get<ApiCourse>(`/courses/${match.id}`);
		const course = transformApiCourseToFrontend(response.data);
		return !course.isSeries && (course.isPublished || course.comingSoon)
			? { course, record: response.data }
			: null;
	},

	// Search courses
	searchCourses: async (searchTerm: string): Promise<Course[]> => {
		try {
			const response = await api.get<ApiCourse[]>(
				`/courses/search?q=${encodeURIComponent(searchTerm)}`
			);
			return response.data.map(transformApiCourseToFrontend);
		} catch (error: any) {
			console.error('Error searching courses:', error.message);
			throw error;
		}
	},

	// Get course categories
	getCategories: async (): Promise<string[]> => {
		try {
			const response = await api.get<string[]>('/courses/categories');
			return response.data;
		} catch (error: any) {
			console.error('Error fetching categories:', error.message);
			throw error;
		}
	},

	// Get course features
	getCourseFeatures: async (courseId: string): Promise<SelectedFeature[]> => {
		try {
			// This is a guess at what the endpoint might be - adjust based on actual API
			const response = await api.get<CourseFeature[]>(
				`/courses/${courseId}/features`
			);

			// Transform API features to SelectedFeature format
			return response.data.map((feature) => ({
				id: feature.id,
				name: feature.name,
			}));
		} catch (error: any) {
			console.error(
				`Error fetching features for course ${courseId}:`,
				error.message
			);
			// Return empty array on error rather than throwing
			return [];
		}
	},

	// Get user's progress for a course
	getUserCourseProgress: async (
		userId: string,
		courseId: string
	): Promise<CourseProgress> => {
		try {
			const response = await api.get<CourseProgress>(
				`/user/${userId}/course/${courseId}/progress`
			);
			return response.data;
		} catch (error: any) {
			console.error('Error fetching course progress:', error.message);
			throw error;
		}
	},

	// Mark a lesson as completed
	markLessonComplete: async (
		userId: string,
		lessonId: string,
		quizScore?: number
	): Promise<void> => {
		try {
			await api.post(`/lessons/${lessonId}/complete`, { userId, quizScore });
		} catch (error: any) {
			console.error('Error marking lesson as complete:', error.message);
			throw error;
		}
	},

	// Create a new lesson
	createLesson: async (moduleId: string, lessonData: any): Promise<any> => {
		try {
			const response = await api.post(
				`/modules/${moduleId}/lessons`,
				lessonData
			);
			return response.data;
		} catch (error: any) {
			console.error(
				`Error creating lesson for module ${moduleId}:`,
				error.message
			);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Update a lesson
	/** Admin: mark a Series as the one being taught now (or not) */
	setCurrentSeries: async (courseId: string, current: boolean): Promise<void> => {
		await api.put(`/admin/courses/${courseId}/current`, { current });
	},

	updateLesson: async (lessonId: string, updates: any): Promise<any> => {
		try {
			const response = await api.put(`/lessons/${lessonId}`, updates);
			return response.data;
		} catch (error: any) {
			console.error(`Error updating lesson ${lessonId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Create a new module
	createModule: async (courseId: string, moduleData: any): Promise<any> => {
		try {
			const response = await api.post(
				`/courses/${courseId}/modules`,
				moduleData
			);
			return response.data;
		} catch (error: any) {
			console.error(
				`Error creating module for course ${courseId}:`,
				error.message
			);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Update a module
	updateModule: async (moduleId: string, updates: any): Promise<any> => {
		try {
			const response = await api.put(`/modules/${moduleId}`, updates);
			return response.data;
		} catch (error: any) {
			console.error(`Error updating module ${moduleId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Save module order; ids in their new order
	reorderModules: async (courseId: string, moduleIds: string[]): Promise<void> => {
		await api.put(`/courses/${courseId}/modules/reorder`, {
			moduleOrders: moduleIds.map((id, i) => ({
				moduleId: parseInt(id),
				newOrder: i + 1,
			})),
		});
	},

	// Save lesson order within a module; ids in their new order
	reorderLessons: async (moduleId: string, lessonIds: string[]): Promise<void> => {
		await api.put(`/modules/${moduleId}/lessons/reorder`, {
			lessonOrders: lessonIds.map((id, i) => ({
				lessonId: parseInt(id),
				newOrder: i + 1,
			})),
		});
	},

	// Move a lesson into another module of the same course; index is 0-based
	moveLesson: async (lessonId: string, moduleId: string, index: number): Promise<void> => {
		await api.put(`/lessons/${lessonId}/move`, {
			moduleId: parseInt(moduleId),
			position: index,
		});
	},

	// Delete a module
	deleteModule: async (moduleId: string): Promise<void> => {
		try {
			await api.delete(`/modules/${moduleId}`);
		} catch (error: any) {
			console.error(`Error deleting module ${moduleId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Delete a lesson
	deleteLesson: async (lessonId: string): Promise<void> => {
		try {
			await api.delete(`/lessons/${lessonId}`);
		} catch (error: any) {
			console.error(`Error deleting lesson ${lessonId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Create a new course
	createCourse: async (course: Course): Promise<Course> => {
		try {
			const apiCourseData = transformFrontendCourseToApi(course);

			const response = await api.post<ApiCourse>('/courses', apiCourseData);

			return transformApiCourseToFrontend(response.data);
		} catch (error: any) {
			console.error('Error creating course:', error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Update an existing course
	updateCourse: async (courseId: string, course: Course): Promise<Course> => {
		try {
			// Clone the course object to avoid modifying the original
			const courseCopy = JSON.parse(JSON.stringify(course));

			// Remove modules and lessons to prevent issues with null IDs
			// The API will only update basic course info, not modules/lessons
			delete courseCopy.modules;

			const apiCourseData = transformFrontendCourseToApi(courseCopy);

			const response = await api.put<ApiCourse>(
				`/courses/${courseId}`,
				apiCourseData
			);

			return transformApiCourseToFrontend(response.data);
		} catch (error: any) {
			console.error(`Error updating course ${courseId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Delete a course
	deleteCourse: async (courseId: string): Promise<void> => {
		try {
			await api.delete(`/courses/${courseId}`);
		} catch (error: any) {
			console.error(`Error deleting course ${courseId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Enroll user in a course
	enrollInCourse: async (userId: string, courseId: string): Promise<any> => {
		try {
			const response = await api.post(`/user/${userId}/enroll/${courseId}`, {
				startDate: new Date().toISOString(),
			});
			return response.data;
		} catch (error: any) {
			console.error(
				`Error enrolling user ${userId} in course ${courseId}:`,
				error.message
			);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Get all enrollments (admin endpoint)
	getAllEnrollments: async (): Promise<any[]> => {
		try {
			const response = await api.get('/enrollments');

			return response.data || [];
		} catch (error: any) {
			console.error('Error fetching enrollments:', error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Check if user is enrolled in a specific course
	checkUserEnrollment: async (
		userId: string,
		courseId: string
	): Promise<boolean> => {
		try {
			const response = await api.get(`/user/${userId}/enrolled/${courseId}`);
			const isEnrolled = response.data?.enrolled || false;

			return isEnrolled;
		} catch (error: any) {
			console.error(
				`Error checking enrollment for user ${userId} in course ${courseId}:`,
				error.message
			);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			return false; // Default to not enrolled if there's an error
		}
	},

	// Toggle enrollment active status (suspend/reactivate access)
	toggleEnrollmentStatus: async (
		userId: string,
		courseId: string,
		isActive: boolean
	): Promise<any> => {
		try {
			const response = await api.post(`/admin/user/${userId}/enroll/${courseId}/status`, {
				is_active: isActive
			});
			return response.data;
		} catch (error: any) {
			console.error(
				`Error updating enrollment status for user ${userId} in course ${courseId}:`,
				error.message
			);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Admin enroll user in course (direct enrollment, bypasses payment)
	adminEnrollUser: async (
		userId: string,
		courseId: string
	): Promise<any> => {
		try {
			const response = await api.post(`/admin/user/${userId}/enroll/${courseId}`);
			return response.data;
		} catch (error) {
			console.error('Admin enroll user error:', error);
			throw error;
		}
	},

	// Unenroll user from a course (completely remove enrollment)
	unenrollFromCourse: async (
		userId: string,
		courseId: string
	): Promise<any> => {
		try {
			const response = await api.delete(`/admin/user/${userId}/enroll/${courseId}`);
			return response.data;
		} catch (error: any) {
			console.error(
				`Error unenrolling user ${userId} from course ${courseId}:`,
				error.message
			);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Update user's course progress
	updateCourseProgress: async (
		userId: string,
		courseId: string,
		progress: number
	): Promise<any> => {
		try {
			const response = await api.put(
				`/user/${userId}/course/${courseId}/progress`,
				{ progress }
			);
			return response.data;
		} catch (error: any) {
			console.error(
				`Error updating course progress for user ${userId} in course ${courseId}:`,
				error.message
			);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Get user's completed lessons for a course
	getUserLessonProgress: async (
		userId: string,
		courseId: string
	): Promise<any[]> => {
		try {
			const response = await api.get(
				`/user/${userId}/course/${courseId}/lessons/progress`
			);

			return response.data || [];
		} catch (error: any) {
			console.error(
				`Error fetching lesson progress for user ${userId} in course ${courseId}:`,
				error.message
			);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			return [];
		}
	},

	// Submit quiz responses
	submitQuiz: async (
		userId: string,
		lessonId: string,
		responses: {
			question_id: string;
			question_text: string;
			user_answer: number;
			correct_answer: number;
			is_correct: boolean;
		}[],
		quizScore: number
	): Promise<any> => {
		try {
			const response = await api.post(`/lessons/${lessonId}/submit-quiz`, {
				userId,
				responses,
				quizScore
			});
			return response.data;
		} catch (error: any) {
			console.error(
				`Error submitting quiz for user ${userId} lesson ${lessonId}:`,
				error.message
			);
			throw error;
		}
	},

	// Get user's quiz responses for a lesson
	getQuizResponses: async (
		userId: string,
		lessonId: string,
		attemptNumber?: number
	): Promise<any[]> => {
		try {
			const params = new URLSearchParams({ userId: userId.toString() });
			if (attemptNumber) {
				params.append('attempt', attemptNumber.toString());
			}
			
			const response = await api.get(`/lessons/${lessonId}/quiz-responses?${params}`);
			return response.data || [];
		} catch (error: any) {
			console.error(
				`Error fetching quiz responses for user ${userId} lesson ${lessonId}:`,
				error.message
			);
			return [];
		}
	},

	// Get user's quiz attempt history
	getQuizAttempts: async (
		userId: string,
		lessonId: string
	): Promise<any[]> => {
		try {
			const response = await api.get(`/lessons/${lessonId}/quiz-attempts?userId=${userId}`);
			return response.data || [];
		} catch (error: any) {
			console.error(
				`Error fetching quiz attempts for user ${userId} lesson ${lessonId}:`,
				error.message
			);
			return [];
		}
	},

	// Calculate course progress with integrated feedback trigger checking
	calculateCourseProgress: async (
		userId: string,
		courseId: string
	): Promise<any> => {
		try {
			const response = await api.put(
				`/user/${userId}/course/${courseId}/calculate-progress`
			);
			return response.data;
		} catch (error: any) {
			console.error(
				`Error calculating course progress for user ${userId} in course ${courseId}:`,
				error.message
			);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Toggle course published status (similar to testimonials approval)
	togglePublished: async (courseId: string): Promise<Course> => {
		try {
			// First get the current course data
			const currentCourse = await courseService.getCourse(courseId);
			
			// Toggle the published status
			const updatedCourse = {
				...currentCourse,
				isPublished: !currentCourse.isPublished
			};
			
			// Update the course with new published status
			return await courseService.updateCourse(courseId, updatedCourse);
		} catch (error: any) {
			console.error(`Error toggling published status for course ${courseId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Get all quiz results for a student across all lessons in a course (admin use)
	getStudentQuizResults: async (
		userId: string,
		courseId: string
	): Promise<any[]> => {
		try {
			// First get the course details to get all lessons
			const course = await courseService.getCourse(courseId);
			if (!course?.modules) return [];

			const quizResults: any[] = [];
			
			// Iterate through all modules and lessons to find quizzes
			for (const module of course.modules) {
				if (module.lessons) {
					for (const lesson of module.lessons) {
						if (lesson.type === 'quiz') {
							try {
								// Get quiz attempts for this lesson
								const attempts = await courseService.getQuizAttempts(userId, lesson.id);
								
								if (attempts.length > 0) {
									// Get the latest/best attempt
									const bestAttempt = attempts.reduce((best, current) => 
										current.score_percentage > best.score_percentage ? current : best
									);

									quizResults.push({
										lessonId: lesson.id,
										lessonTitle: lesson.title,
										moduleTitle: module.title,
										moduleId: module.id,
										totalAttempts: attempts.length,
										bestScore: parseFloat(bestAttempt.score_percentage) || 0,
										latestScore: parseFloat(attempts[attempts.length - 1]?.score_percentage) || 0,
										attempts: attempts,
										completedAt: bestAttempt.attempt_completed
									});
								}
							} catch (error) {
								console.error(`Error fetching quiz data for lesson ${lesson.id}:`, error);
							}
						}
					}
				}
			}

			return quizResults;
		} catch (error: any) {
			console.error(
				`Error fetching quiz results for user ${userId} in course ${courseId}:`,
				error.message
			);
			return [];
		}
	},
};

export default courseService;
