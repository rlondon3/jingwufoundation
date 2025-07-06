/* eslint-disable @typescript-eslint/no-explicit-any */
import api, { ApiResponse } from './api';
import {
	ApiCourse,
	Course,
	CourseFeature,
	CourseProgress,
	SelectedFeature,
} from '../types';
import { userService } from './userService';

// Cache for admin avatar to avoid repeated API calls
let adminAvatarCache: string | null = null;

/**
 * Get the admin user's avatar
 */
const getAdminAvatar = async (): Promise<string | null> => {
	if (adminAvatarCache) {
		return adminAvatarCache;
	}

	try {
		const usersResponse = await userService.getAllUsers();
		const users = usersResponse.users || usersResponse || [];
		const adminUser = users.find((user: any) => user.is_admin === true);
		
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
		? apiCourse.learning_objectives.split('\n').filter((item) => item.trim())
		: [];

	const prerequisites = apiCourse.prerequisites
		? apiCourse.prerequisites.split('\n').filter((item) => item.trim())
		: [];

	// Calculate total lessons count - handle missing modules or lessons
	let totalLessons = 0;
	if (apiCourse.modules && Array.isArray(apiCourse.modules)) {
		totalLessons = apiCourse.modules.reduce((total, module) => {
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
	const duration = `${durationHours}h ${
		durationMinutes > 0 ? `${durationMinutes}m` : ''
	}`;

	// Transform features to SelectedFeature objects

	const features: SelectedFeature[] = Array.isArray(apiCourse.features)
		? apiCourse.features.map((feature) => ({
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
						lessons:
							module.lessons && Array.isArray(module.lessons)
								? module.lessons
										.filter((lesson: any) => lesson && lesson.id !== null && lesson.title !== null)
										.map((lesson: any) => ({
											id: lesson.id.toString(),
											title: lesson.title,
											type: lesson.lesson_type || 'video',
											duration: lesson.duration_minutes ? `${lesson.duration_minutes} min` : '0 min',
											completed: false,
											order_sequence: lesson.order_sequence, // Preserve order sequence from API
											content: {
												videoUrl: lesson.content_url || '',
												description: lesson.lesson_type === 'video' ? lesson.content_text || '' : '',
												text: lesson.lesson_type === 'article' ? lesson.content_text || '' : '',
												questions: lesson.lesson_type === 'quiz' ? (() => {
													try { return JSON.parse(lesson.content_text || '[]'); } 
													catch { return []; }
												})() : [],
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
		isPublished: apiCourse.is_published !== undefined ? apiCourse.is_published : true,
		isSeries: apiCourse.is_series || false,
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

	// Log the course features for debugging
	console.log(
		'Course features before API transformation:',
		course.pricing?.features
	);
	console.log('Feature IDs for API:', featureIds);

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
		features: featureIds, // Send feature IDs as a simple array
	};

	console.log('Transformed API course data:', apiCourse);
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
				console.log('Admin avatar fetched:', adminAvatar);
				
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
								enrolledStudents = allEnrollments.filter((enrollment: any) => 
									String(enrollment.course_id) === String(course.id)
								);
								enrollmentCount = enrolledStudents.length;
							} catch (enrollmentError) {
								console.error(`Error fetching enrollment for course ${course.id}:`, enrollmentError);
							}

							const transformedCourse = transformApiCourseToFrontend(fullCourseResponse.data);
							// Add enrollment data
							transformedCourse.enrolledStudents = enrollmentCount;
							transformedCourse.enrollmentData = enrolledStudents;
							// Add admin avatar as instructor avatar
							transformedCourse.instructorAvatar = adminAvatar || undefined;
							
							return transformedCourse;
						} catch (error) {
							console.error(`Error fetching details for course ${course.id}:`, error);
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
			console.error(`Error fetching students for course ${courseId}:`, error.message);
			return [];
		}
	},

	// Get a single course with full details
	getCourse: async (id: string): Promise<Course> => {
		try {
			console.log(`Fetching course details for ID: ${id}`);
			const response = await api.get<ApiCourse>(`/courses/${id}`);
			console.log('Course details response:', response.status);
			console.log('Course data received:', response.data);

			// Check if features are included in the response
			if (response.data.features) {
				console.log('Features found in response:', response.data.features);
			} else {
				console.log('No features found in the response');
			}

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

	// Search courses
	searchCourses: async (searchTerm: string): Promise<Course[]> => {
		try {
			console.log(`Searching courses with term: ${searchTerm}`);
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
			console.log('Fetching course categories');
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
			console.log(`Fetching features for course ${courseId}`);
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
			console.log(`Fetching progress for user ${userId} on course ${courseId}`);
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
			console.log(`Marking lesson ${lessonId} as complete for user ${userId}`);
			await api.post(`/lessons/${lessonId}/complete`, { userId, quizScore });
		} catch (error: any) {
			console.error('Error marking lesson as complete:', error.message);
			throw error;
		}
	},

	// Create a new lesson
	createLesson: async (moduleId: string, lessonData: any): Promise<any> => {
		try {
			console.log(`Creating lesson for module ${moduleId}:`, lessonData);
			const response = await api.post(`/modules/${moduleId}/lessons`, lessonData);
			console.log('Lesson created successfully:', response.status);
			return response.data;
		} catch (error: any) {
			console.error(`Error creating lesson for module ${moduleId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Update a lesson
	updateLesson: async (lessonId: string, updates: any): Promise<any> => {
		try {
			console.log(`Updating lesson ${lessonId}:`, updates);
			const response = await api.put(`/lessons/${lessonId}`, updates);
			console.log('Lesson updated successfully:', response.status);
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
			console.log(`Creating module for course ${courseId}:`, moduleData);
			const response = await api.post(`/courses/${courseId}/modules`, moduleData);
			console.log('Module created successfully:', response.status);
			return response.data;
		} catch (error: any) {
			console.error(`Error creating module for course ${courseId}:`, error.message);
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
			console.log(`Updating module ${moduleId}:`, updates);
			const response = await api.put(`/modules/${moduleId}`, updates);
			console.log('Module updated successfully:', response.status);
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

	// Delete a module
	deleteModule: async (moduleId: string): Promise<void> => {
		try {
			console.log(`Deleting module ${moduleId}`);
			await api.delete(`/modules/${moduleId}`);
			console.log('Module deleted successfully');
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
			console.log(`Deleting lesson ${lessonId}`);
			await api.delete(`/lessons/${lessonId}`);
			console.log('Lesson deleted successfully');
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
			console.log('Creating new course:', course.title);
			const apiCourseData = transformFrontendCourseToApi(course);
			console.log('API course data:', apiCourseData);

			const response = await api.post<ApiCourse>('/courses', apiCourseData);
			console.log('Course created successfully:', response.status);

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
			console.log(`Updating course ${courseId}:`, course.title);

			// Clone the course object to avoid modifying the original
			const courseCopy = JSON.parse(JSON.stringify(course));

			// Remove modules and lessons to prevent issues with null IDs
			// The API will only update basic course info, not modules/lessons
			delete courseCopy.modules;

			const apiCourseData = transformFrontendCourseToApi(courseCopy);
			console.log('API course data for update:', apiCourseData);

			const response = await api.put<ApiCourse>(
				`/courses/${courseId}`,
				apiCourseData
			);
			console.log('Course updated successfully:', response.status);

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
			console.log(`Deleting course ${courseId}`);
			await api.delete(`/courses/${courseId}`);
			console.log('Course deleted successfully');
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
			console.log(`Enrolling user ${userId} in course ${courseId}`);
			const response = await api.post(`/user/${userId}/enroll/${courseId}`, {
				startDate: new Date().toISOString()
			});
			console.log('User enrolled successfully:', response.status);
			return response.data;
		} catch (error: any) {
			console.error(`Error enrolling user ${userId} in course ${courseId}:`, error.message);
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
			console.log('Fetching all enrollments');
			const response = await api.get('/enrollments');
			console.log('Enrollments fetched successfully:', response.data?.length || 0, 'enrollments');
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
	checkUserEnrollment: async (userId: string, courseId: string): Promise<boolean> => {
		try {
			console.log(`Checking if user ${userId} is enrolled in course ${courseId}`);
			const response = await api.get(`/user/${userId}/enrolled/${courseId}`);
			const isEnrolled = response.data?.enrolled || false;
			console.log(`User ${userId} enrollment status for course ${courseId}:`, isEnrolled);
			return isEnrolled;
		} catch (error: any) {
			console.error(`Error checking enrollment for user ${userId} in course ${courseId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			return false; // Default to not enrolled if there's an error
		}
	},

	// Unenroll user from a course
	unenrollFromCourse: async (userId: string, courseId: string): Promise<any> => {
		try {
			console.log(`Unenrolling user ${userId} from course ${courseId}`);
			const response = await api.delete(`/user/${userId}/enroll/${courseId}`);
			console.log('User unenrolled successfully:', response.status);
			return response.data;
		} catch (error: any) {
			console.error(`Error unenrolling user ${userId} from course ${courseId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Update user's course progress
	updateCourseProgress: async (userId: string, courseId: string, progress: number): Promise<any> => {
		try {
			console.log(`Updating course progress for user ${userId} in course ${courseId}: ${progress}%`);
			const response = await api.put(`/user/${userId}/course/${courseId}/progress`, { progress });
			console.log('Course progress updated successfully:', response.status);
			return response.data;
		} catch (error: any) {
			console.error(`Error updating course progress for user ${userId} in course ${courseId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			throw error;
		}
	},

	// Get user's completed lessons for a course
	getUserLessonProgress: async (userId: string, courseId: string): Promise<any[]> => {
		try {
			console.log(`Fetching lesson progress for user ${userId} in course ${courseId}`);
			const response = await api.get(`/user/${userId}/course/${courseId}/lessons/progress`);
			console.log('Lesson progress fetched successfully:', response.data?.length || 0, 'completed lessons');
			return response.data || [];
		} catch (error: any) {
			console.error(`Error fetching lesson progress for user ${userId} in course ${courseId}:`, error.message);
			if (error.response) {
				console.error('Error response data:', error.response.data);
				console.error('Error response status:', error.response.status);
			}
			return [];
		}
	},
};

export default courseService;
