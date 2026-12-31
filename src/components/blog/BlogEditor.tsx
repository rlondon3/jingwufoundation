import React, { useState, useEffect } from 'react';
import FocusImage from '../common/FocusImage';
import ScheduleControl from '../common/ScheduleControl';
import ThumbnailFocusPicker, { ARTICLE_PREVIEWS } from '../admin/ThumbnailFocusPicker';
import {
	Save,
	X,
	Upload,
	Image as ImageIcon,
	Trash2,
	Plus,
	Eye,
	EyeOff,
	Tag as TagIcon,
	Link2,
} from 'lucide-react';
import {
	blogService,
	BlogPost,
	CreateBlogPost,
	MediaItem,
	ArticleVisibility,
	VISIBILITY_LABELS,
	articlePath,
	LinkOption,
	LessonOption,
} from '../../services/blogService';
import { useToast } from '../../contexts/ToastContext';
import { deleteCloudinaryImage } from '../../utils/cloudinaryUtils';
import { safeHtml } from '../../utils/safeHtml';
import { signUploadForm } from '../../utils/cloudinaryUpload';

interface BlogEditorProps {
	post?: BlogPost | null;
	onSave: (post: BlogPost) => void;
	onCancel: () => void;
	mode: 'create' | 'edit';
}

const BlogEditor: React.FC<BlogEditorProps> = ({
	post,
	onSave,
	onCancel,
	mode,
}) => {
	const { showToast } = useToast();
	const [formData, setFormData] = useState<CreateBlogPost>({
		title: '',
		content: '',
		excerpt: '',
		author: 'Raphael Smith',
		banner_image: '',
		meta_description: '',
		status: 'draft',
		visibility: 'public',
		tags: [],
		media: [],
	});

	// The playlists and Series this article can be linked to (null while loading)
	const [linkOptions, setLinkOptions] = useState<{ playlists: LinkOption[]; series: LinkOption[] } | null>(null);
	useEffect(() => {
		blogService
			.getLinkOptions()
			.then(setLinkOptions)
			.catch(() => setLinkOptions({ playlists: [], series: [] }));
	}, []);

	// Made from a course's article lesson: its text comes from the lesson, and it's for Series Pass members
	const [lessonOptions, setLessonOptions] = useState<{ per_course: number; lessons: LessonOption[] } | null>(null);
	const [sourceLessonId, setSourceLessonId] = useState<number | null>(post?.source_lesson_id ?? null);
	const [loadingLesson, setLoadingLesson] = useState(false);
	useEffect(() => {
		blogService
			.getLessonOptions()
			.then(setLessonOptions)
			.catch(() => setLessonOptions({ per_course: 2, lessons: [] }));
	}, []);
	const sourceLesson = lessonOptions?.lessons.find((l) => l.id === sourceLessonId) ?? null;

	// In a playlist, after all its free videos: Series Pass only
	const pastFree = (() => {
		const pl = formData.linked_playlist_id ? linkOptions?.playlists.find((o) => o.id === formData.linked_playlist_id) : null;
		if (!pl) return false;
		const before = formData.playlist_after_video_id
			? (pl.videos ?? []).findIndex((v) => v.id === formData.playlist_after_video_id) + 1
			: 0;
		return before >= (pl.free_count ?? 0);
	})();
	useEffect(() => {
		if (pastFree && formData.visibility !== 'series_pass') setFormData((f) => ({ ...f, visibility: 'series_pass' }));
	}, [pastFree, formData.visibility]);

	const chooseLesson = async (id: number | null) => {
		if (!id) {
			// The article keeps the lesson's text as its own, to edit here
			setSourceLessonId(null);
			return;
		}
		setLoadingLesson(true);
		try {
			const l = await blogService.getLessonText(id);
			setSourceLessonId(id);
			setFormData((f) => ({
				...f,
				title: f.title.trim() ? f.title : l.title,
				content: l.content,
				visibility: 'series_pass',
			}));
		} catch (err) {
			showToast((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not load that lesson.', 'error');
		} finally {
			setLoadingLesson(false);
		}
	};

	const [isLoading, setIsLoading] = useState(false);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [uploadingBanner, setUploadingBanner] = useState(false);
	const [uploadingMedia, setUploadingMedia] = useState(false);
	const [newTag, setNewTag] = useState('');
	const [previewMode, setPreviewMode] = useState(false);

	// YouTube/Vimeo embed modal
	const [showEmbedModal, setShowEmbedModal] = useState(false);
	const [embedUrl, setEmbedUrl] = useState('');

	useEffect(() => {
		if (post && mode === 'edit') {
			setFormData({
				title: post.title,
				content: post.content,
				excerpt: post.excerpt,
				author: post.author,
				banner_image: post.banner_image || '',
				banner_focus: post.banner_focus,
				meta_description: post.meta_description || '',
				status: post.status,
				visibility: post.visibility || 'public',
				linked_playlist_id: post.linked_playlist_id ?? null,
				linked_course_id: post.linked_course_id ?? null,
				playlist_after_video_id: post.playlist_after_video_id ?? null,
				tags: post.tags || [],
				media:
					post.media_urls?.map((url, index) => ({
						url,
						type: (post.media_types?.[index] as 'image' | 'video') || 'image',
					})) || [],
			});
		}
	}, [post, mode]);

	const validateForm = () => {
		const newErrors: Record<string, string> = {};

		if (!formData.title.trim()) {
			newErrors.title = 'Title is required';
		}
		if (!formData.content.trim()) {
			newErrors.content = 'Content is required';
		}
		if (!formData.excerpt.trim()) {
			newErrors.excerpt = 'Excerpt is required';
		}
		if (formData.excerpt.length > 500) {
			newErrors.excerpt = 'Excerpt must be less than 500 characters';
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	// A draft can be set to publish at a time (saved as a draft first)
	const [scheduledAt, setScheduledAt] = useState<string | null>(post?.scheduled_at ?? null);

	const handleSubmit = async (status: 'draft' | 'published', publishAt?: string) => {
		if (!validateForm()) return;

		try {
			setIsLoading(true);
			// Clean and format the data for backend validation
			const submitData = {
				title: formData.title.trim(),
				content: formData.content.trim(),
				excerpt: formData.excerpt.trim(),
				author: formData.author || 'Raphael Smith',
				banner_image: formData.banner_image || '',
				...(formData.banner_focus && { banner_focus: formData.banner_focus }),
				meta_description: formData.meta_description || '',
				status,
				visibility: formData.visibility || 'public',
				linked_playlist_id: formData.linked_playlist_id ?? null,
				linked_course_id: formData.linked_course_id ?? null,
				playlist_after_video_id: formData.linked_playlist_id ? (formData.playlist_after_video_id ?? null) : null,
				source_lesson_id: sourceLessonId,
				tags: formData.tags || [],
				media: (formData.media || []).map((m) => ({
					url: m.url,
					type: m.type || 'image',
					caption: m.caption || '',
				})),
			};

			let result;
			if (mode === 'create') {
				result = await blogService.createPost(submitData);
			} else if (post) {
				result = await blogService.updatePost(post.id, submitData);
			}

			if (result) {
				// Fetch the complete post data
				const savedId = mode === 'create' ? result.post.id : post!.id;
				if (publishAt) await blogService.schedule(savedId, publishAt);
				const savedPost = await blogService.getPostById(savedId);

				// Show success toast based on status
				const action = mode === 'create' ? 'created' : 'updated';
				const statusText = publishAt
					? `scheduled to publish ${new Date(publishAt).toLocaleString()}`
					: status === 'published'
					? 'published'
					: scheduledAt
					? `saved; still publishes ${new Date(scheduledAt).toLocaleString()}`
					: 'saved as draft';
				showToast(
					`Blog post ${action} and ${statusText} successfully!`,
					'success'
				);

				onSave(savedPost);
			}
		} catch (error: any) {
			console.error('Error saving blog post:', error);

			// Extract specific error message from backend
			const errorMessage =
				error.response?.data?.error ||
				error.message ||
				'Failed to save article. Please try again.';
			console.error('Backend error:', errorMessage);

			setErrors({ submit: errorMessage });
			showToast(errorMessage, 'error');
		} finally {
			setIsLoading(false);
		}
	};

	const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// Validate file
		if (file.size > 5 * 1024 * 1024) {
			setErrors({ banner: 'Banner image must be less than 5MB' });
			return;
		}

		if (!file.type.startsWith('image/')) {
			setErrors({ banner: 'Banner must be an image file' });
			return;
		}

		try {
			setUploadingBanner(true);
			setErrors({ ...errors, banner: '' });

			// Clean up old banner image if it exists
			if (formData.banner_image) {
				deleteCloudinaryImage(formData.banner_image).catch((error) => {
					console.warn('Failed to cleanup old banner image:', error);
				});
			}

			const uploadData = new FormData();
			uploadData.append('file', file);
			uploadData.append(
				'upload_preset',
				import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
			);
			uploadData.append('folder', 'blog-banners');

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

			const data = await response.json();
			if (data.secure_url) {
				setFormData((prev) => ({ ...prev, banner_image: data.secure_url }));
			} else {
				throw new Error('Upload failed');
			}
		} catch (error) {
			console.error('Banner upload error:', error);
			setErrors({ banner: 'Failed to upload banner image. Please try again.' });
		} finally {
			setUploadingBanner(false);
		}
	};

	const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// Validate file
		const isImage = file.type.startsWith('image/');
		const isVideo = file.type.startsWith('video/');

		if (!isImage && !isVideo) {
			setErrors({ media: 'Please select an image or video file' });
			return;
		}

		const maxSize = isVideo ? 50 * 1024 * 1024 : 5 * 1024 * 1024; // 50MB for video, 5MB for image
		if (file.size > maxSize) {
			setErrors({
				media: `File must be less than ${isVideo ? '50MB' : '5MB'}`,
			});
			return;
		}

		try {
			setUploadingMedia(true);
			setErrors({ ...errors, media: '' });

			const uploadData = new FormData();
			uploadData.append('file', file);
			uploadData.append(
				'upload_preset',
				import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
			);
			uploadData.append('folder', 'blog-content');

			if (isVideo) {
				uploadData.append('resource_type', 'video');
			}

			const endpoint = isVideo ? 'video' : 'image';
			await signUploadForm(uploadData);
			const response = await fetch(
				`https://api.cloudinary.com/v1_1/${
					import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
				}/${endpoint}/upload`,
				{
					method: 'POST',
					body: uploadData,
				}
			);

			const data = await response.json();
			if (data.secure_url) {
				const newMedia: MediaItem = {
					url: data.secure_url,
					type: isVideo ? 'video' : 'image',
				};
				setFormData((prev) => ({
					...prev,
					media: [...(prev.media || []), newMedia],
				}));
			} else {
				throw new Error('Upload failed');
			}
		} catch (error) {
			console.error('Media upload error:', error);
			setErrors({ media: 'Failed to upload media. Please try again.' });
		} finally {
			setUploadingMedia(false);
		}
	};

	const handleAddEmbed = () => {
		if (!embedUrl.trim()) return;

		let processedUrl = embedUrl.trim();

		// Convert YouTube URLs to embed format
		if (processedUrl.includes('youtube.com/watch?v=')) {
			const videoId = processedUrl.split('v=')[1]?.split('&')[0];
			processedUrl = `https://www.youtube.com/embed/${videoId}`;
		} else if (processedUrl.includes('youtu.be/')) {
			const videoId = processedUrl.split('youtu.be/')[1]?.split('?')[0];
			processedUrl = `https://www.youtube.com/embed/${videoId}`;
		}
		// Convert Vimeo URLs to embed format
		else if (processedUrl.includes('vimeo.com/')) {
			const videoId = processedUrl.split('vimeo.com/')[1]?.split('?')[0];
			processedUrl = `https://player.vimeo.com/video/${videoId}`;
		}

		const newMedia: MediaItem = {
			url: processedUrl,
			type: 'video',
		};

		setFormData((prev) => ({
			...prev,
			media: [...(prev.media || []), newMedia],
		}));

		setEmbedUrl('');
		setShowEmbedModal(false);
	};

	const removeMedia = (index: number) => {
		setFormData((prev) => ({
			...prev,
			media: prev.media?.filter((_, i) => i !== index) || [],
		}));
	};

	const addTag = () => {
		if (!newTag.trim()) return;
		const tag = newTag.trim().toLowerCase();
		if (!formData.tags?.includes(tag)) {
			setFormData((prev) => ({
				...prev,
				tags: [...(prev.tags || []), tag],
			}));
		}
		setNewTag('');
	};

	const removeTag = (tagToRemove: string) => {
		setFormData((prev) => ({
			...prev,
			tags: prev.tags?.filter((tag) => tag !== tagToRemove) || [],
		}));
	};

	return (
		<div className='min-h-screen bg-gray-50'>
			<div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
				{/* Header */}
				<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
					<div className='flex items-center justify-between mb-4'>
						<h1 className='text-2xl font-bold text-gray-900'>
							{mode === 'create' ? 'Create New Article' : 'Edit Article'}
						</h1>
						<div className='flex items-center gap-2'>
							<button
								onClick={() => setPreviewMode(!previewMode)}
								className='flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-800 transition-colors'
							>
								{previewMode ? (
									<EyeOff className='w-4 h-4' />
								) : (
									<Eye className='w-4 h-4' />
								)}
								{previewMode ? 'Edit' : 'Preview'}
							</button>
							<button
								onClick={onCancel}
								className='flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors'
							>
								<X className='w-4 h-4' />
								Cancel
							</button>
						</div>
					</div>

					{errors.submit && (
						<div className='mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded'>
							{errors.submit}
						</div>
					)}
				</div>

				{!previewMode ? (
					<>
						{/* Basic Information */}
						<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
							<h2 className='text-lg font-semibold text-gray-900 mb-4'>
								Basic Information
							</h2>

							{/* Title */}
							<div className='mb-4'>
								<label className='block text-sm font-medium text-gray-700 mb-2'>
									Title *
								</label>
								<input
									type='text'
									value={formData.title}
									onChange={(e) =>
										setFormData((prev) => ({ ...prev, title: e.target.value }))
									}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
									placeholder='Enter article title...'
								/>
								{errors.title && (
									<p className='text-red-500 text-sm mt-1'>{errors.title}</p>
								)}
							</div>

							{/* Excerpt */}
							<div className='mb-4'>
								<label className='block text-sm font-medium text-gray-700 mb-2'>
									Excerpt * ({formData.excerpt.length}/500)
								</label>
								<textarea
									value={formData.excerpt}
									onChange={(e) =>
										setFormData((prev) => ({
											...prev,
											excerpt: e.target.value,
										}))
									}
									rows={3}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
									placeholder='Brief description of the article...'
								/>
								{errors.excerpt && (
									<p className='text-red-500 text-sm mt-1'>{errors.excerpt}</p>
								)}
							</div>

							{/* Author */}
							<div className='mb-4'>
								<label className='block text-sm font-medium text-gray-700 mb-2'>
									Author
								</label>
								<input
									type='text'
									value={formData.author}
									onChange={(e) =>
										setFormData((prev) => ({ ...prev, author: e.target.value }))
									}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
								/>
							</div>

							{/* Meta Description */}
							<div className='mb-4'>
								<label className='block text-sm font-medium text-gray-700 mb-2'>
									Meta Description (SEO) (
									{formData.meta_description?.length || 0}/160)
								</label>
								<textarea
									value={formData.meta_description}
									onChange={(e) =>
										setFormData((prev) => ({
											...prev,
											meta_description: e.target.value,
										}))
									}
									rows={2}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
									placeholder='SEO meta description...'
								/>
							</div>
						</div>

						{/* Banner Image */}
						<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
							<h2 className='text-lg font-semibold text-gray-900 mb-4'>
								Banner Image
							</h2>

							{formData.banner_image ? (
								<div className='relative'>
									<FocusImage
										src={formData.banner_image}
										alt='Banner preview'
										className='w-full h-48 object-cover rounded-lg'
										focus={formData.banner_focus}
									/>
									<button
										onClick={() => {
											// Clean up the current banner image
											if (formData.banner_image) {
												deleteCloudinaryImage(formData.banner_image).catch(
													(error) => {
														console.warn(
															'Failed to cleanup banner image:',
															error
														);
													}
												);
											}
											setFormData((prev) => ({ ...prev, banner_image: '' }));
										}}
										className='absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors'
									>
										<X className='w-4 h-4' />
									</button>
									<div className='mt-4'>
										<ThumbnailFocusPicker
											src={formData.banner_image}
											focus={formData.banner_focus}
											previews={ARTICLE_PREVIEWS}
											onChange={(banner_focus) =>
												setFormData((prev) => ({ ...prev, banner_focus }))
											}
										/>
									</div>
								</div>
							) : (
								<div className='border-2 border-dashed border-gray-300 rounded-lg p-8 text-center'>
									<ImageIcon className='mx-auto h-12 w-12 text-gray-400 mb-4' />
									<p className='text-gray-600 mb-4'>
										Upload a banner image for your article
									</p>
									<label className='inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 cursor-pointer transition-colors'>
										<Upload className='w-4 h-4' />
										{uploadingBanner ? 'Uploading...' : 'Choose Image'}
										<input
											type='file'
											accept='image/*'
											onChange={handleBannerUpload}
											className='hidden'
											disabled={uploadingBanner}
										/>
									</label>
									{errors.banner && (
										<p className='text-red-500 text-sm mt-2'>{errors.banner}</p>
									)}
								</div>
							)}
						</div>

						{/* From a course: one of its article lessons, shared with Series Pass members */}
						<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
							<h2 className='text-lg font-semibold text-gray-900 mb-1'>From a course</h2>
							<p className='text-sm text-gray-600 mb-3'>
								Share one of a course's article lessons with Series Pass members. Up to {lessonOptions?.per_course ?? 2}{' '}
								per course; drafts count.
							</p>
							<select
								value={sourceLessonId ?? ''}
								onChange={(e) => chooseLesson(e.target.value ? Number(e.target.value) : null)}
								disabled={!lessonOptions || loadingLesson}
								aria-label='From a course'
								className='w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-primary-500 focus:border-transparent'
							>
								<option value=''>None: written here</option>
								{Object.values(
									(lessonOptions?.lessons ?? []).reduce<Record<number, LessonOption[]>>((g, l) => {
										(g[l.course_id] ||= []).push(l);
										return g;
									}, {})
								).map((lessons) => {
									const course = lessons[0];
									// This article's own share doesn't count against its course
									const used = course.shared_in_course - (lessons.some((l) => l.id === post?.source_lesson_id && l.shared_post_id === post?.id) ? 1 : 0);
									const full = used >= (lessonOptions?.per_course ?? 2);
									return (
										<optgroup key={course.course_id} label={`${course.course_title}${course.course_published ? '' : ' (draft)'}`}>
											{lessons.map((l) => {
												const takenElsewhere = l.shared_post_id != null && l.shared_post_id !== post?.id;
												const mine = l.id === sourceLessonId;
												return (
													<option key={l.id} value={l.id} disabled={!mine && (takenElsewhere || full)}>
														{l.title} — {l.course_title}
														{takenElsewhere
															? ` (shared as "${l.shared_post_title}")`
															: full && !mine
																? ` (${lessonOptions?.per_course ?? 2} already shared from this course)`
																: ''}
													</option>
												);
											})}
										</optgroup>
									);
								})}
							</select>
						</div>

						{/* Content */}
						<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
							<h2 className='text-lg font-semibold text-gray-900 mb-4'>
								Content *
							</h2>
							{sourceLessonId ? (
								<>
									<p className='text-sm text-gray-600 mb-3'>
										This text comes from the lesson
										{sourceLesson ? ` "${sourceLesson.title}" in ${sourceLesson.course_title}` : ''}. Edit it in the
										course (Courses, then the course's content), and this article updates with it.
									</p>
									<div
										className='article-content prose max-w-none border border-gray-200 rounded-lg p-4 bg-gray-50 max-h-[32rem] overflow-y-auto'
										dangerouslySetInnerHTML={{ __html: safeHtml(formData.content) }}
									/>
								</>
							) : (
							<textarea
								value={formData.content}
								onChange={(e) =>
									setFormData((prev) => ({ ...prev, content: e.target.value }))
								}
								rows={15}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent font-mono'
								placeholder='Write your article content here... You can use HTML tags for formatting.'
							/>
							)}
							{errors.content && (
								<p className='text-red-500 text-sm mt-1'>{errors.content}</p>
							)}
						</div>

						{/* Media Gallery */}
						<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
							<div className='flex items-center justify-between mb-4'>
								<h2 className='text-lg font-semibold text-gray-900'>
									Media Gallery
								</h2>
								<div className='flex gap-2'>
									<label className='inline-flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors'>
										<Plus className='w-4 h-4' />
										{uploadingMedia ? 'Uploading...' : 'Upload Media'}
										<input
											type='file'
											accept='image/*,video/*'
											onChange={handleMediaUpload}
											className='hidden'
											disabled={uploadingMedia}
										/>
									</label>
									<button
										onClick={() => setShowEmbedModal(true)}
										className='inline-flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors'
									>
										<Link2 className='w-4 h-4' />
										Add Embed
									</button>
								</div>
							</div>

							{errors.media && (
								<p className='text-red-500 text-sm mb-4'>{errors.media}</p>
							)}

							{formData.media && formData.media.length > 0 ? (
								<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
									{formData.media.map((media, index) => (
										<div
											key={index}
											className='relative group'
										>
											{media.type === 'video' ? (
												media.url.includes('youtube.com') ||
												media.url.includes('vimeo.com') ? (
													<div className='aspect-video'>
														<iframe
															src={media.url}
															className='w-full h-full rounded-lg'
															allowFullScreen
															title={`Video ${index + 1}`}
														/>
													</div>
												) : (
													<video
														src={media.url}
														controls
														className='w-full aspect-video rounded-lg object-cover'
													/>
												)
											) : (
												<img
													src={media.url}
													alt={`Media ${index + 1}`}
													className='w-full aspect-video rounded-lg object-cover'
												/>
											)}
											<button
												onClick={() => removeMedia(index)}
												className='absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity'
											>
												<Trash2 className='w-4 h-4' />
											</button>
										</div>
									))}
								</div>
							) : (
								<p className='text-gray-500 text-center py-8'>
									No media added yet
								</p>
							)}
						</div>

						{/* Who can read it */}
						<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
							<h2 className='text-lg font-semibold text-gray-900 mb-1'>Who can read it</h2>
							<p className='text-sm text-gray-600 mb-4'>
								Private articles are only inside the e-learning: never listed, searchable or in the sitemap on the
								public website.
							</p>
							<div className='space-y-2'>
								{(Object.keys(VISIBILITY_LABELS) as ArticleVisibility[]).map((v) => (
									<label key={v} className='flex items-start gap-2 cursor-pointer'>
										<input
											type='radio'
											name='visibility'
											value={v}
											checked={(formData.visibility || 'public') === v}
											// Shared from a course, or after a playlist's free videos: always for Series Pass members
											disabled={(!!sourceLessonId || pastFree) && v !== 'series_pass'}
											onChange={() => setFormData((f) => ({ ...f, visibility: v }))}
											className='mt-1'
										/>
										<span>
											<span className='font-medium text-gray-900'>{VISIBILITY_LABELS[v]}</span>
											<span className='block text-sm text-gray-600'>
												{v === 'public'
													? 'Listed on the Articles page, searchable, shared with a public link.'
													: v === 'signed_in'
														? 'Anyone with an e-learning account, e.g. an article linked from a playlist video.'
														: 'Only students with an active Series Pass (others are offered the pass).'}
											</span>
										</span>
									</label>
								))}
							</div>
							{pastFree && !sourceLessonId && (
								<p className='mt-3 text-sm text-gray-600'>
									It comes after the playlist's free videos, so it's for Series Pass members.
								</p>
							)}
							{post?.slug && (formData.visibility || 'public') !== 'public' && (
								<div className='mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-gray-50 border border-gray-200 p-3 text-sm'>
									<span className='text-gray-700'>Link for the e-learning:</span>
									<code className='break-all text-gray-900'>
										{window.location.origin}
										{articlePath({ slug: post.slug, visibility: formData.visibility })}
									</code>
									<button
										type='button'
										onClick={async () => {
											await navigator.clipboard.writeText(
												window.location.origin + articlePath({ slug: post.slug, visibility: formData.visibility })
											);
											showToast('Link copied', 'success');
										}}
										className='px-2.5 py-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100'
									>
										Copy
									</button>
									<span className='basis-full text-xs text-gray-500'>
										Works once the article is published{post.visibility !== formData.visibility ? ' and this change is saved' : ''}.
									</span>
								</div>
							)}
						</div>

						{/* Optional: the playlist or Series it belongs to */}
						<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
							<h2 className='text-lg font-semibold text-gray-900 mb-1'>Link to a playlist or Series</h2>
							<p className='text-sm text-gray-600 mb-4'>
								Optional. In a playlist, the article sits among the videos where you place it; a Series lists it on its
								page. Either way, the article links back.
							</p>
							{(() => {
								const none = linkOptions && linkOptions.playlists.length + linkOptions.series.length === 0;
								const value = formData.linked_playlist_id
									? `p${formData.linked_playlist_id}`
									: formData.linked_course_id
										? `s${formData.linked_course_id}`
										: '';
								const label = (o: LinkOption) => (o.published ? o.title : `${o.title} (draft)`);
								return (
									<>
										<select
											value={value}
											disabled={!linkOptions || !!none}
											onChange={(e) => {
												const v = e.target.value;
												const pl = v.startsWith('p') ? Number(v.slice(1)) : null;
												// A newly chosen playlist: the article goes at the end, after its last video
												const videos = linkOptions?.playlists.find((o) => o.id === pl)?.videos ?? [];
												setFormData((f) => ({
													...f,
													linked_playlist_id: pl,
													linked_course_id: v.startsWith('s') ? Number(v.slice(1)) : null,
													playlist_after_video_id: pl ? (videos[videos.length - 1]?.id ?? null) : null,
												}));
											}}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg bg-white disabled:bg-gray-100 disabled:text-gray-500 focus:ring-2 focus:ring-primary-500 focus:border-transparent'
										>
											<option value=''>{!linkOptions ? 'Loading…' : 'Not linked'}</option>
											{!!linkOptions?.playlists.length && (
												<optgroup label='Playlists'>
													{linkOptions.playlists.map((o) => (
														<option key={`p${o.id}`} value={`p${o.id}`}>
															{label(o)}
														</option>
													))}
												</optgroup>
											)}
											{!!linkOptions?.series.length && (
												<optgroup label='Series'>
													{linkOptions.series.map((o) => (
														<option key={`s${o.id}`} value={`s${o.id}`}>
															{label(o)}
														</option>
													))}
												</optgroup>
											)}
										</select>
										{none && (
											<p className='mt-2 text-xs text-gray-500'>
												There are no playlists or Series yet. Create one to link this article to it.
											</p>
										)}
										{formData.linked_playlist_id && (() => {
											const videos =
												linkOptions?.playlists.find((o) => o.id === formData.linked_playlist_id)?.videos ?? [];
											return (
												<label className='block mt-4'>
													<span className='block text-sm font-medium text-gray-900 mb-1'>Place in the playlist</span>
													<select
														value={formData.playlist_after_video_id ?? ''}
														onChange={(e) =>
															setFormData((f) => ({
																...f,
																playlist_after_video_id: e.target.value ? Number(e.target.value) : null,
															}))
														}
														className='w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-primary-500 focus:border-transparent'
													>
														<option value=''>At the start, before the first video</option>
														{videos.map((v, i) => (
															<option key={v.id} value={v.id}>
																After video {i + 1}: {v.title}
															</option>
														))}
													</select>
													<span className='block mt-1 text-xs text-gray-500'>
														It moves with that video if you reorder the playlist.
													</span>
												</label>
											);
										})()}
									</>
								);
							})()}
						</div>

						{/* Tags */}
						<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
							<h2 className='text-lg font-semibold text-gray-900 mb-4'>Tags</h2>

							<div className='flex gap-2 mb-4'>
								<input
									type='text'
									value={newTag}
									onChange={(e) => setNewTag(e.target.value)}
									onKeyPress={(e) => e.key === 'Enter' && addTag()}
									className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
									placeholder='Add a tag...'
								/>
								<button
									onClick={addTag}
									className='px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
								>
									Add
								</button>
							</div>

							{formData.tags && formData.tags.length > 0 && (
								<div className='flex flex-wrap gap-2'>
									{formData.tags.map((tag) => (
										<span
											key={tag}
											className='inline-flex items-center gap-1 px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm'
										>
											<TagIcon className='w-3 h-3' />
											{tag}
											<button
												onClick={() => removeTag(tag)}
												className='ml-1 text-primary-600 hover:text-primary-800'
											>
												<X className='w-3 h-3' />
											</button>
										</span>
									))}
								</div>
							)}
						</div>

						{/* Actions */}
						<div className='bg-white rounded-lg shadow-sm p-6'>
							{scheduledAt && post?.status !== 'published' ? (
								// Scheduled: saving keeps it a draft that publishes at its time
								<div className='flex justify-between items-center gap-3 flex-wrap'>
									<div className='text-sm text-gray-600'>Saving keeps the schedule.</div>
									<div className='flex gap-3'>
										<button
											onClick={() => handleSubmit('published')}
											disabled={isLoading}
											className='px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50'
										>
											Publish now
										</button>
										<button
											onClick={() => handleSubmit('draft')}
											disabled={isLoading}
											className='flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50'
										>
											<Save className='w-4 h-4' />
											{isLoading ? 'Saving...' : 'Save changes'}
										</button>
									</div>
								</div>
							) : (
								<div className='flex justify-between items-center'>
									<div className='text-sm text-gray-600'>
										Changes will be saved as {formData.status}
									</div>
									<div className='flex gap-3'>
										<button
											onClick={() => handleSubmit('draft')}
											disabled={isLoading}
											className='px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50'
										>
											Save as Draft
										</button>
										<button
											onClick={() => handleSubmit('published')}
											disabled={isLoading}
											className='flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50'
										>
											<Save className='w-4 h-4' />
											{isLoading ? 'Publishing...' : 'Publish'}
										</button>
									</div>
								</div>
							)}
							{post?.status !== 'published' && (
								<div className='mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-end gap-2'>
									<span className='text-sm text-gray-600'>{scheduledAt ? 'Scheduled:' : 'Or publish later:'}</span>
									<ScheduleControl
										scheduledAt={scheduledAt}
										what='Publishes'
										action='Save & schedule'
										disabled={isLoading}
										onSchedule={(at) => handleSubmit('draft', at)}
										onCancel={async () => {
											await blogService.unschedule(post!.id);
											setScheduledAt(null);
										}}
									/>
								</div>
							)}
						</div>
					</>
				) : (
					// Preview Mode
					<div className='bg-white rounded-lg shadow-sm p-8'>
						<h2 className='text-2xl font-bold text-gray-900 mb-4'>Preview</h2>

						{formData.banner_image && (
							<FocusImage
								src={formData.banner_image}
								alt='Banner'
								className='w-full h-64 object-cover rounded-lg mb-6'
								focus={formData.banner_focus}
							/>
						)}

						<h1 className='text-4xl font-bold text-gray-900 mb-4'>
							{formData.title}
						</h1>

						<div className='text-gray-600 mb-6'>By {formData.author}</div>

						{formData.tags && formData.tags.length > 0 && (
							<div className='flex flex-wrap gap-2 mb-6 mt-6'>
								{formData.tags.map((tag) => (
									<span
										key={tag}
										className='px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm'
									>
										{tag}
									</span>
								))}
							</div>
						)}

						<div
							className='prose max-w-none'
							dangerouslySetInnerHTML={{ __html: safeHtml(formData.content) }}
						/>

						{formData.media && formData.media.length > 0 && (
							<div className='mt-8'>
								<h3 className='text-lg font-semibold mb-4'>Media Gallery</h3>
								<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
									{formData.media.map((media, index) => (
										<div key={index}>
											{media.type === 'video' ? (
												media.url.includes('youtube.com') ||
												media.url.includes('vimeo.com') ? (
													<iframe
														src={media.url}
														className='w-full aspect-video rounded-lg'
														allowFullScreen
														title={`Video ${index + 1}`}
													/>
												) : (
													<video
														src={media.url}
														controls
														className='w-full aspect-video rounded-lg'
													/>
												)
											) : (
												<img
													src={media.url}
													alt={`Media ${index + 1}`}
													className='w-full aspect-video rounded-lg object-cover'
												/>
											)}
										</div>
									))}
								</div>
							</div>
						)}
					</div>
				)}
			</div>

			{/* Embed Modal */}
			{showEmbedModal && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg p-6 w-full max-w-md'>
						<h3 className='text-lg font-semibold mb-4'>Add Video Embed</h3>
						<p className='text-sm text-gray-600 mb-4'>
							Paste a YouTube or Vimeo URL to embed a video
						</p>
						<input
							type='url'
							value={embedUrl}
							onChange={(e) => setEmbedUrl(e.target.value)}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent mb-4'
							placeholder='https://www.youtube.com/watch?v=...'
						/>
						<div className='flex justify-end gap-2'>
							<button
								onClick={() => setShowEmbedModal(false)}
								className='px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors'
							>
								Cancel
							</button>
							<button
								onClick={handleAddEmbed}
								className='px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
							>
								Add Embed
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};

export default BlogEditor;
