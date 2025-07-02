import React, { useState, useEffect } from 'react';
import {
	DndContext,
	closestCenter,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
} from '@dnd-kit/core';
import {
	arrayMove,
	SortableContext,
	sortableKeyboardCoordinates,
	verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
	Plus,
	Book,
	Pencil,
	Trash2,
	Megaphone,
	X,
	Star,
	Clock,
	Users,
	CheckCircle,
	Image,
	Upload,
} from 'lucide-react';
import SortableModule from '../components/admin/SortableModule';
import CourseEditor from '../components/admin/CourseEditor';
import type { Course, Module, Lesson } from '../types';
import courseService from '../services/courseService';
import newsService, { NewsItem } from '../services/newsService';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Alert from '../components/ui/Alert';

const AdminPage = () => {
	const [courses, setCourses] = useState<Course[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
	const [showCourseModal, setShowCourseModal] = useState(false);
	const [editingCourse, setEditingCourse] = useState<Course | null>(null);
	const [showNewsModal, setShowNewsModal] = useState(false);
	const [editingNews, setEditingNews] = useState<any>(null);
	const [news, setNews] = useState<NewsItem[]>([]);
	const [uploadingThumbnail, setUploadingThumbnail] = useState(false);
	const [currentThumbnail, setCurrentThumbnail] = useState<string>('');
	const [selectedQuiz, setSelectedQuiz] = useState<any>(null);
	const [completedLessons, setCompletedLessons] = useState<any[]>([]);
	const [loadingLessons, setLoadingLessons] = useState(false);
	const [confirmDialog, setConfirmDialog] = useState({
		isOpen: false,
		course: null as Course | null,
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
	const [alert, setAlert] = useState({
		isOpen: false,
		type: 'info' as 'success' | 'error' | 'warning' | 'info',
		title: '',
		message: '',
	});

	// Fetch courses and news from API
	useEffect(() => {
		const fetchData = async () => {
			try {
				setLoading(true);
				const [coursesData, newsData] = await Promise.all([
					courseService.getAllCourses(),
					newsService.getAllAdminNews()
				]);
				setCourses(coursesData);
				setNews(newsData);
				setError(null);
			} catch (err) {
				console.error('Failed to fetch data:', err);
				setError('Failed to load data. Please try again later.');
			} finally {
				setLoading(false);
			}
		};

		fetchData();
	}, []);

	// Fetch completed lessons when student details modal opens
	useEffect(() => {
		const fetchCompletedLessons = async () => {
			if (!selectedQuiz?.student?.id || !selectedQuiz?.courseId) return;
			
			try {
				setLoadingLessons(true);
				const token = localStorage.getItem('authToken');
				console.log('🔥 Token from localStorage:', token);
				console.log('🔥 Token length:', token?.length);
				console.log('🔥 API URL:', `${import.meta.env.VITE_API_BASE_URL}/user/${selectedQuiz.student.id}/course/${selectedQuiz.courseId}/lessons/progress`);
				
				const response = await fetch(
					`${import.meta.env.VITE_API_BASE_URL}/user/${selectedQuiz.student.id}/course/${selectedQuiz.courseId}/lessons/progress`,
					{
						headers: {
							'Authorization': `Bearer ${token}`,
							'Content-Type': 'application/json',
						},
					}
				);

				if (response.ok) {
					const lessons = await response.json();
					console.log('🔥 API Response - Completed Lessons:', lessons);
					console.log('🔥 Response type:', typeof lessons);
					console.log('🔥 Is array?', Array.isArray(lessons));
					console.log('🔥 Length:', lessons?.length);
					setCompletedLessons(lessons);
				} else {
					const errorText = await response.text();
					console.error('Failed to fetch completed lessons:', response.status, errorText);
					setCompletedLessons([]);
				}
			} catch (error) {
				console.error('Error fetching completed lessons:', error);
				setCompletedLessons([]);
			} finally {
				setLoadingLessons(false);
			}
		};

		fetchCompletedLessons();
	}, [selectedQuiz]);

	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		})
	);

	const handleDragEnd = (event: any) => {
		const { active, over } = event;

		if (active.id !== over.id && selectedCourse) {
			const modules = [...selectedCourse.modules];
			const oldIndex = modules.findIndex((m) => m.id === active.id);
			const newIndex = modules.findIndex((m) => m.id === over.id);
			const newModules = arrayMove(modules, oldIndex, newIndex);

			const updatedCourse = { ...selectedCourse, modules: newModules };
			setSelectedCourse(updatedCourse);
			setCourses(
				courses.map((c) => (c.id === updatedCourse.id ? updatedCourse : c))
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
			return {
				student: {
					id: enrollment.user_id,
					name: enrollment.user_name || 'Unknown User',
					email: enrollment.email || '',
					avatar:
						enrollment.user_avatar ||
						`https://ui-avatars.com/api/?name=${encodeURIComponent(
							enrollment.user_name || 'User'
						)}&background=random&size=64`,
				},
				progress: enrollment.progress || 0,
				lastModule: 'N/A',
				lastLogin: enrollment.start_date
					? formatDate(enrollment.start_date)
					: 'Never',
				rating: 0,
			};
		});
	};

	const handleSaveCourse = async (course: Course) => {
		try {
			if (editingCourse) {
				// Update existing course via API
				await courseService.updateCourse(course.id, course);
				setEditingCourse(null);
			} else {
				// Create new course via API
				await courseService.createCourse(course);
			}

			setShowCourseModal(false);

			// Refetch all courses to ensure fresh data
			const coursesData = await courseService.getAllCourses();
			setCourses(coursesData);
		} catch (err) {
			console.error('Error saving course:', err);
			// Show error message to user
			alert(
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

	const handleSaveNews = async (e: React.FormEvent) => {
		e.preventDefault();
		const form = e.target as HTMLFormElement;
		const formData = new FormData(form);

		const newsData = {
			title: formData.get('title') as string,
			description: formData.get('description') as string,
			body: formData.get('body') as string,
			author_name: formData.get('author_name') as string,
			thumbnail_url: currentThumbnail || editingNews?.thumbnail_url || '',
			is_important: formData.get('important') === 'true',
			status: 'published' as const,
			tags: (formData.get('tags') as string)?.split(',').map(tag => tag.trim()).filter(tag => tag) || []
		};


		try {
			if (editingNews) {
				// Update existing news
				await newsService.updateNews(editingNews.id, newsData);
			} else {
				// Create new news
				await newsService.createNews(newsData);
			}

			// Refresh news list
			const updatedNews = await newsService.getAllAdminNews();
			setNews(updatedNews);

			setShowNewsModal(false);
			setEditingNews(null);
			setCurrentThumbnail('');
		} catch (error) {
			console.error('Error saving news:', error);
			alert('Failed to save news. Please try again.');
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

	const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// Basic validation
		if (file.size > 5 * 1024 * 1024) {
			// 5MB limit
			alert('Please choose an image smaller than 5MB');
			return;
		}

		if (!file.type.startsWith('image/')) {
			alert('Please choose an image file');
			return;
		}

		try {
			setUploadingThumbnail(true);

			// Prepare FormData for Cloudinary
			const uploadData = new FormData();
			uploadData.append('file', file);
			uploadData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
			uploadData.append('folder', 'avatars'); // Use same folder as ProfileEditor that works

			// Upload to Cloudinary
			const response = await fetch(
				`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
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
		} catch (error) {
			console.error('Upload error:', error);
			alert('Failed to upload image. Please try again.');
			setCurrentThumbnail('');
		} finally {
			setUploadingThumbnail(false);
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

			console.log('Creating module with placeholder data:', placeholderData);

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

			console.log('Created module transformed to frontend format:', newModule);

			// Update local state with the new module
			const updatedCourse = {
				...selectedCourse,
				modules: [...selectedCourse.modules, newModule],
			};

			setSelectedCourse(updatedCourse);
			setCourses(
				courses.map((c) => (c.id === selectedCourse.id ? updatedCourse : c))
			);

			console.log('Module created successfully and added to course');
		} catch (error) {
			console.error('Error creating module:', error);
			alert('Failed to create module. Please try again.');
		}
	};

	const updateModule = (moduleId: string, updates: Partial<Module>) => {
		console.log('updateModule called:', moduleId, updates);
		if (!selectedCourse) return;

		const updatedCourse = {
			...selectedCourse,
			modules: selectedCourse.modules.map((module) =>
				module.id === moduleId ? { ...module, ...updates } : module
			),
		};

		console.log('updatedCourse:', updatedCourse);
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

			console.log('Module deleted successfully');
		} catch (error) {
			console.error('Error deleting module:', error);
			alert('Failed to delete module. Please try again.');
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

			console.log('Creating lesson with placeholder data:', placeholderData);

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

			console.log('Created lesson transformed to frontend format:', newLesson);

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

			console.log('Lesson created successfully and added to course');
		} catch (error) {
			console.error('Error creating lesson:', error);
			alert('Failed to create lesson. Please try again.');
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

			console.log('Lesson deleted successfully');
		} catch (error) {
			console.error('Error deleting lesson:', error);
			alert('Failed to delete lesson. Please try again.');
		}
	};

	return (
		<div className='p-6'>
			<div className='max-w-6xl mx-auto'>
				{!selectedCourse ? (
					<>
						<div className='flex items-center justify-between mb-8'>
							<h1 className='text-2xl font-bold'>Admin Dashboard</h1>
							<div className='flex gap-2'>
								<button
									onClick={() => {
										setEditingNews(null);
										setCurrentThumbnail('');
										setShowNewsModal(true);
									}}
									className='flex items-center gap-2 bg-primary-800 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors'
								>
									<Megaphone className='w-5 h-5' />
									Add News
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

						<div className='mb-8'>
							<h2 className='text-xl font-semibold mb-4'>News & Updates</h2>
							<div className='bg-white rounded-lg border border-gray-200 divide-y divide-gray-200'>
								{news.map((item) => (
									<div
										key={item.id}
										className='p-4'
									>
										<div className='flex items-center justify-between mb-2'>
											<div className='flex items-center gap-2'>
												<span className='text-sm text-gray-500'>
													{new Date(item.created_at).toLocaleDateString()}
												</span>
												{item.is_important && (
													<span className='px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full'>
														Important
													</span>
												)}
											</div>
											<div className='flex items-center gap-2'>
												<button
													onClick={() => {
														setEditingNews(item);
														setCurrentThumbnail(item.thumbnail_url || '');
														setShowNewsModal(true);
													}}
													className='text-gray-400 hover:text-blue-500 transition-colors'
													title='Edit news'
												>
													<Pencil className='w-4 h-4' />
												</button>
												<button
													onClick={() => handleDeleteNews(item)}
													className='text-gray-400 hover:text-red-500 transition-colors'
													title='Delete news'
												>
													<Trash2 className='w-4 h-4' />
												</button>
											</div>
										</div>
										<div className='flex gap-3'>
											{item.thumbnail_url && (
												<img
													src={item.thumbnail_url}
													alt={item.title}
													className='w-16 h-16 object-cover rounded border flex-shrink-0'
												/>
											)}
											<div className='flex-1'>
												<h3 className='font-medium mb-1'>{item.title}</h3>
												<p className='text-sm text-gray-600'>{item.description}</p>
												{item.tags && item.tags.length > 0 && (
													<div className='flex flex-wrap gap-1 mt-2'>
														{item.tags.map((tag, index) => (
															<span key={index} className='px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded'>
																{tag}
															</span>
														))}
													</div>
												)}
												<p className='text-sm text-gray-500 mt-2'>
													By {item.author_name}
												</p>
											</div>
										</div>
									</div>
								))}
							</div>
						</div>

						<h2 className='text-xl font-semibold mb-4'>Course Management</h2>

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
													<div>
														<h3 className='text-lg font-semibold'>
															{course.title}
														</h3>
														<p className='text-sm text-gray-500'>
															{course.instructor}
														</p>
													</div>
													<div className='flex items-center gap-2'>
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
															<Users className='w-4 h-4' />
															<span className='text-sm'>Enrolled Students</span>
														</div>
														<span className='text-2xl font-bold'>
															{studentProgress.length}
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

												<div className='overflow-x-auto'>
													<table className='w-full'>
														<thead>
															<tr className='text-left text-sm text-gray-500 border-b border-gray-200'>
																<th className='pb-2'>Student</th>
																<th className='pb-2'>Last Module</th>
																<th className='pb-2'>Last Login</th>
																<th className='pb-2'>Rating</th>
																<th className='pb-2'>Progress</th>
																<th className='pb-2'></th>
															</tr>
														</thead>
														<tbody className='divide-y divide-gray-100'>
															{studentProgress.map(
																({
																	student,
																	lastModule,
																	lastLogin,
																	rating,
																	progress,
																}) => (
																	<tr
																		key={student.id}
																		className='text-sm'
																	>
																		<td className='py-3'>
																			<div className='flex items-center gap-2'>
																				<img
																					src={student.avatar}
																					alt={student.name}
																					className='w-8 h-8 rounded-full object-cover'
																				/>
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
																		<td className='py-3'>{lastModule}</td>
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
																						enrollment:
																							course.enrollmentData?.find(
																								(e) => e.user_id === student.id
																							),
																					})
																				}
																				className='text-secondary-500 hover:text-secondary-600'
																			>
																				View Details
																			</button>
																		</td>
																	</tr>
																)
															)}
														</tbody>
													</table>
												</div>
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
														onClick={() => document.getElementById('thumbnail-upload')?.click()}
														disabled={uploadingThumbnail}
														className='flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
													>
														{uploadingThumbnail ? (
															<div className='animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-gray-600'></div>
														) : (
															<Image className='w-4 h-4' />
														)}
														{uploadingThumbnail ? 'Uploading...' : 'Choose Image'}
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
															src={currentThumbnail || editingNews.thumbnail_url}
															alt='Thumbnail preview'
															className='w-20 h-20 object-cover rounded border'
														/>
														<p className='text-xs text-gray-500 mt-1'>
															{currentThumbnail && currentThumbnail !== editingNews?.thumbnail_url ? 'New thumbnail' : 'Current thumbnail'}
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
											<textarea
												name='body'
												defaultValue={editingNews?.body}
												rows={6}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
												placeholder='Full news article content...'
												required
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
												{editingNews ? 'Save Changes' : 'Add News'}
											</button>
										</div>
									</form>
								</div>
							</div>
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

										{/* Completed Lessons */}
										<div className='bg-gray-50 p-4 rounded-lg'>
											<h3 className='font-medium mb-3'>Completed Lessons</h3>
											{loadingLessons ? (
												<div className='text-center py-4'>
													<div className='animate-spin rounded-full h-6 w-6 border-b-2 border-secondary-500 mx-auto'></div>
													<p className='text-sm text-gray-600 mt-2'>Loading lessons...</p>
												</div>
											) : completedLessons.length > 0 ? (
												<div className='space-y-3 max-h-60 overflow-y-auto'>
													{completedLessons.map((lesson) => (
														<div key={lesson.lesson_id} className='bg-white p-3 rounded border'>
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
																		Completed: {new Date(lesson.completed_at).toLocaleDateString()}
																	</p>
																	{lesson.quiz_score && (
																		<p className='text-xs text-green-600 font-medium'>
																			Quiz Score: {lesson.quiz_score}%
																		</p>
																	)}
																</div>
																<div className='text-green-500 ml-2'>
																	<svg className='w-4 h-4' fill='currentColor' viewBox='0 0 20 20'>
																		<path fillRule='evenodd' d='M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z' clipRule='evenodd' />
																	</svg>
																</div>
															</div>
														</div>
													))}
												</div>
											) : (
												<div className='text-center py-6 text-gray-500'>
													<svg className='w-8 h-8 mx-auto mb-2 text-gray-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
														<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' />
													</svg>
													<p className='text-sm'>No lessons completed yet</p>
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
							<button
								onClick={addModule}
								className='flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-secondary-600 transition-colors'
							>
								<Plus className='w-5 h-5' />
								Add Module
							</button>
						</div>

						<DndContext
							sensors={sensors}
							collisionDetection={closestCenter}
							onDragEnd={handleDragEnd}
						>
							<SortableContext
								items={selectedCourse.modules.map((m) => m.id)}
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
										/>
									))}
								</div>
							</SortableContext>
						</DndContext>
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
		</div>
	);
};

export default AdminPage;
