import React, { useState, useEffect } from 'react';
import ThumbnailFocusPicker, { PUBLICATION_PREVIEWS } from '../admin/ThumbnailFocusPicker';
import { X, Upload, Eye, EyeOff } from 'lucide-react';
import { Resource } from '../../services/resourceService';
import courseService from '../../services/courseService';
import { Course } from '../../types';
import Alert, { AlertProps } from '../ui/Alert';
import FeedbackQuestionsEditor from './FeedbackQuestionsEditor';
import MonthlyChapters from './MonthlyChapters';
import publicationFeedbackService, {
	type DraftQuestion,
	type PublicationQuestion,
} from '../../services/publicationFeedbackService';
import { safeHtml } from '../../utils/safeHtml';
import { widgetSigning } from '../../utils/cloudinaryUpload';

/** Extra settings saved after the resource itself (they need its id) */
export interface ResourceExtras {
	/** Ebooks: reader feedback questions, as drafted */
	feedbackQuestions?: { before: PublicationQuestion[]; after: DraftQuestion[] };
}

interface ResourceEditorProps {
	resource?: Resource | null;
	onSave: (resource: Partial<Resource>, extras?: ResourceExtras) => void;
	onClose: () => void;
}

interface FormData {
	type: 'blog' | 'video' | 'audio' | 'manual' | 'pdf';
	title: string;
	content: string;
	description: string;
	author: string;
	video_url: string;
	audio_url: string;
	thumbnail: string;
	/** CSS object-position, "X% Y%": the part of the thumbnail kept in view */
	thumbnail_focus?: string;
	duration: string;
	is_published: boolean;
	is_add_on: boolean;
	price: string;
	/** Ebooks: chapters the Monthly Series Pass may read */
	free_chapters?: number;
	relatedCourses: string[];
	// Include other resource fields when editing
	id?: number;
	created_at?: string;
	updated_at?: string;
	related_courses?: number[];
	view_count?: number;
	
	// PDF-specific fields for AI Sifu management
	file_path: string;
	ai_category: string;
	term_normalizers: string;
	content_tags: string;
	ai_summary: string;
	difficulty_level: 'beginner' | 'intermediate' | 'advanced';
	is_public: boolean;
}

const ResourceEditor = ({ resource, onSave, onClose }: ResourceEditorProps) => {
	const [courses, setCourses] = useState<Course[]>([]);
	const [loadingCourses, setLoadingCourses] = useState(true);
	const [isUploadingVideo, setIsUploadingVideo] = useState(false);
	const [isUploadingAudio, setIsUploadingAudio] = useState(false);
	const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
	const [isUploadingPdf, setIsUploadingPdf] = useState(false);
	const [alert, setAlert] = useState<AlertProps | null>(null);
	const [showPreview, setShowPreview] = useState(false);
	// Reader feedback questions (ebooks): the saved ones, and the draft being edited
	const [savedQuestions, setSavedQuestions] = useState<PublicationQuestion[]>([]);
	const [draftQuestions, setDraftQuestions] = useState<DraftQuestion[]>([]);
	const [loadingQuestions, setLoadingQuestions] = useState(false);
	useEffect(() => {
		if (!resource?.id || resource.type !== 'manual') return;
		setLoadingQuestions(true);
		publicationFeedbackService
			.questions(resource.id)
			.then((q) => {
				setSavedQuestions(q);
				setDraftQuestions(q.map(({ id, question_text, question_type, is_required, display_order }) => ({ id, question_text, question_type, is_required, display_order })));
			})
			.catch(() => {})
			.finally(() => setLoadingQuestions(false));
	}, [resource?.id, resource?.type]);
	const [formData, setFormData] = useState<FormData>({
		type: 'blog' as const,
		title: '',
		content: '',
		description: '',
		author: '',
		video_url: '',
		audio_url: '',
		thumbnail: '',
		duration: '',
		is_published: false,
		is_add_on: false,
		price: '',
		relatedCourses: [],
		
		// PDF-specific fields
		file_path: '',
		ai_category: '',
		term_normalizers: '',
		content_tags: '',
		ai_summary: '',
		difficulty_level: 'beginner' as const,
		is_public: false, // PDFs are always AI Sifu only, always published for AI
	});

	// Load courses on component mount
	useEffect(() => {
		const loadCourses = async () => {
			try {
				setLoadingCourses(true);
				const coursesData = await courseService.getAllCourses();
				setCourses(coursesData);
			} catch (error) {
				console.error('Failed to load courses:', error);
			} finally {
				setLoadingCourses(false);
			}
		};
		loadCourses();
	}, []);

	// Load Cloudinary upload widget script
	useEffect(() => {
		const script = document.createElement('script');
		script.src = 'https://upload-widget.cloudinary.com/global/all.js';
		script.async = true;
		document.head.appendChild(script);

		return () => {
			if (document.head.contains(script)) {
				document.head.removeChild(script);
			}
		};
	}, []);

	// Convert course ID formats: database numeric (1,2,3) <-> frontend string ("1","2","3")
	const convertCourseIdsToForm = (dbIds: number[]): string[] => {
		return dbIds.map((id) => id.toString());
	};

	const convertCourseIdsToApi = (formIds: string[]): number[] => {
		return formIds.map((id) => parseInt(id, 10)).filter((id) => !isNaN(id));
	};

	// Update the formData when resource changes
	useEffect(() => {
		if (resource) {
			setFormData({
				...resource,
				// Ensure all fields have proper defaults for form
				content: resource.content || '',
				description: resource.description || '',
				video_url: resource.video_url || '',
				audio_url: resource.audio_url || '',
				thumbnail: resource.thumbnail || '',
				duration: resource.duration || '',
				is_published: resource.type === 'pdf' ? true : resource.is_published,
				is_add_on: resource.is_add_on || false,
				price: resource.price ? resource.price.toString() : '',
				// Map API format to form format - handle null values from array_agg
				// Convert numeric IDs to string IDs for form compatibility
				relatedCourses:
					resource.related_courses && resource.related_courses[0] !== null
						? convertCourseIdsToForm(resource.related_courses)
						: [],
				
				// PDF-specific fields with defaults
				file_path: resource.file_path || '',
				ai_category: resource.ai_category || '',
				term_normalizers: resource.term_normalizers || '',
				content_tags: Array.isArray(resource.content_tags) ? resource.content_tags.join(', ') : (resource.content_tags || ''),
				ai_summary: resource.ai_summary || '',
				difficulty_level: resource.difficulty_level || 'beginner',
				is_public: resource.type === 'pdf' ? false : (resource.is_public !== undefined ? resource.is_public : true),
			});
		}
	}, [resource]);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		// Convert form format back to API format - exclude fields not allowed in validation
		const {
			relatedCourses,
			price,
			content_tags,
			id,
			created_at,
			updated_at,
			related_courses,
			view_count,
			...resourceData
		} = formData;
		const apiData: Partial<Resource> = {
			...resourceData,
			// Convert string course IDs back to numbers for API
			related_courses: convertCourseIdsToApi(relatedCourses),
			// Convert comma-separated tags to array for PDF resources
			content_tags: content_tags ? content_tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0) : [],
			// PDFs are always AI Sifu only, never public, always published, never add-ons
			is_public: resourceData.type === 'pdf' ? false : resourceData.is_public,
			is_published: resourceData.type === 'pdf' ? true : resourceData.is_published,
			is_add_on: resourceData.type === 'pdf' ? false : resourceData.is_add_on,
			// null is sent on purpose (clears the price); Resource.price does not model null
			price: (resourceData.type === 'pdf' ? null : (price ? parseFloat(price) : undefined)) as number | undefined,
		};
		// Read-only here: set elsewhere (the feedback heading) or about the viewer
		for (const key of ['featured_feedback_heading', 'user_has_access', 'pass_access']) {
			delete (apiData as Record<string, unknown>)[key];
		}
		onSave(
			apiData,
			formData.type === 'manual'
				? { feedbackQuestions: { before: savedQuestions, after: draftQuestions } }
				: undefined
		);
	};

	const handleVideoUpload = async () => {
		// @ts-ignore
		if (window.cloudinary) {
			setIsUploadingVideo(true);
			// @ts-ignore
			window.cloudinary
				.createUploadWidget(
					{
						cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
						uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET,
						// Signed by our server; unsigned uploads are turned off
						...(await widgetSigning().catch(() => ({}))),
						sources: ['local'],
						multiple: false,
						maxFileSize: 2000000000, // 2GB
						clientAllowedFormats: ['mp4', 'mov', 'avi', 'mkv', 'webm'],
						resourceType: 'video',
					},
					(error: any, result: any) => {
						if (!error && result && result.event === 'success') {
							const uploadedVideoUrl = result.info.secure_url;
							setFormData({ ...formData, video_url: uploadedVideoUrl });
							setAlert({
								type: 'success',
								title: 'Upload Successful',
								message: 'Video uploaded successfully!',
								onClose: () => setAlert(null),
							});
						} else if (error) {
							setAlert({
								type: 'error',
								title: 'Upload Failed',
								message: error.message || 'Upload failed',
								onClose: () => setAlert(null),
							});
						}
						setIsUploadingVideo(false);
					}
				)
				.open();
		} else {
			setAlert({
				type: 'error',
				title: 'Widget Not Loaded',
				message: 'Upload widget is not ready. Please try again.',
				onClose: () => setAlert(null),
			});
			setIsUploadingVideo(false);
		}
	};

	const handleAudioUpload = async () => {
		// @ts-ignore
		if (window.cloudinary) {
			setIsUploadingAudio(true);
			// @ts-ignore
			window.cloudinary
				.createUploadWidget(
					{
						cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
						uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET,
						// Signed by our server; unsigned uploads are turned off
						...(await widgetSigning().catch(() => ({}))),
						sources: ['local'],
						multiple: false,
						maxFileSize: 2000000000, // 2GB
						clientAllowedFormats: ['mp3', 'wav', 'aac', 'flac', 'm4a'],
						resourceType: 'video', // Use 'video' for audio files in Cloudinary
					},
					(error: any, result: any) => {
						if (!error && result && result.event === 'success') {
							const uploadedAudioUrl = result.info.secure_url;
							setFormData({ ...formData, audio_url: uploadedAudioUrl });
							setAlert({
								type: 'success',
								title: 'Upload Successful',
								message: 'Audio uploaded successfully!',
								onClose: () => setAlert(null),
							});
						} else if (error) {
							setAlert({
								type: 'error',
								title: 'Upload Failed',
								message: error.message || 'Upload failed',
								onClose: () => setAlert(null),
							});
						}
						setIsUploadingAudio(false);
					}
				)
				.open();
		} else {
			setAlert({
				type: 'error',
				title: 'Widget Not Loaded',
				message: 'Upload widget is not ready. Please try again.',
				onClose: () => setAlert(null),
			});
			setIsUploadingAudio(false);
		}
	};

	const handleThumbnailUpload = async () => {
		// @ts-ignore
		if (window.cloudinary) {
			setIsUploadingThumbnail(true);
			// @ts-ignore
			window.cloudinary
				.createUploadWidget(
					{
						cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
						uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET,
						// Signed by our server; unsigned uploads are turned off
						...(await widgetSigning().catch(() => ({}))),
						sources: ['local'],
						multiple: false,
						maxFileSize: 10000000, // 10MB
						clientAllowedFormats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
						resourceType: 'image',
					},
					(error: any, result: any) => {
						if (!error && result && result.event === 'success') {
							const uploadedThumbnailUrl = result.info.secure_url;
							setFormData({ ...formData, thumbnail: uploadedThumbnailUrl });
							setAlert({
								type: 'success',
								title: 'Upload Successful',
								message: 'Thumbnail uploaded successfully!',
								onClose: () => setAlert(null),
							});
						} else if (error) {
							setAlert({
								type: 'error',
								title: 'Upload Failed',
								message: error.message || 'Upload failed',
								onClose: () => setAlert(null),
							});
						}
						setIsUploadingThumbnail(false);
					}
				)
				.open();
		} else {
			setAlert({
				type: 'error',
				title: 'Widget Not Loaded',
				message: 'Upload widget is not ready. Please try again.',
				onClose: () => setAlert(null),
			});
			setIsUploadingThumbnail(false);
		}
	};

	const handlePdfUpload = async () => {
		// @ts-ignore
		if (window.cloudinary) {
			setIsUploadingPdf(true);
			// @ts-ignore
			window.cloudinary
				.createUploadWidget(
					{
						cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
						uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET,
						// Signed by our server; unsigned uploads are turned off
						...(await widgetSigning().catch(() => ({}))),
						sources: ['local'],
						multiple: false,
						maxFileSize: 50000000, // 50MB
						clientAllowedFormats: ['pdf'],
						resourceType: 'raw', // Use 'raw' for PDF files in Cloudinary
						folder: 'aiPDFS', // Store PDFs in separate folder for AI Sifu
					},
					(error: any, result: any) => {
						if (!error && result && result.event === 'success') {
							const uploadedPdfUrl = result.info.secure_url;
							setFormData({ ...formData, file_path: uploadedPdfUrl });
							setAlert({
								type: 'success',
								title: 'Upload Successful',
								message: 'PDF uploaded successfully!',
								onClose: () => setAlert(null),
							});
						} else if (error) {
							setAlert({
								type: 'error',
								title: 'Upload Failed',
								message: error.message || 'Upload failed',
								onClose: () => setAlert(null),
							});
						}
						setIsUploadingPdf(false);
					}
				)
				.open();
		} else {
			setAlert({
				type: 'error',
				title: 'Widget Not Loaded',
				message: 'Upload widget is not ready. Please try again.',
				onClose: () => setAlert(null),
			});
			setIsUploadingPdf(false);
		}
	};

	const handleCourseToggle = (courseId: string) => {
		const updatedCourses = formData.relatedCourses.includes(courseId)
			? formData.relatedCourses.filter((id) => id !== courseId)
			: [...formData.relatedCourses, courseId];

		setFormData({ ...formData, relatedCourses: updatedCourses });
	};

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
			<div className={`bg-white rounded-lg w-full max-h-[90vh] overflow-y-auto transition-all duration-300 ${
				showPreview && formData.type === 'manual' ? 'max-w-[95vw]' : 'max-w-2xl'
			}`}>
				{alert && (
					<div className='p-4'>
						<Alert
							type={alert.type}
							title={alert.title}
							message={alert.message}
							onClose={alert.onClose}
						/>
					</div>
				)}
				<div className='flex items-center justify-between p-4 border-b border-gray-200'>
					<h2 className='text-lg font-semibold'>
						{resource ? 'Edit Resource' : 'Add New Resource'}
					</h2>
					<button
						onClick={onClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
					>
						<X className='w-5 h-5' />
					</button>
				</div>

				<div className={`${showPreview && formData.type === 'manual' ? 'flex gap-6' : ''}`}>
					<form
						onSubmit={handleSubmit}
						className={`p-4 space-y-4 ${showPreview && formData.type === 'manual' ? 'flex-1' : ''}`}
					>
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Resource Type
						</label>
						<select
							value={formData.type}
							onChange={(e) =>
								setFormData({
									...formData,
									type: e.target.value as 'blog' | 'video' | 'audio' | 'manual' | 'pdf',
								})
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
						>
							<option value='blog'>Article</option>
							<option value='manual'>Manual (Ebook)</option>
							<option value='video'>Video</option>
							<option value='audio'>Audio</option>
							<option value='pdf'>PDF (AI Sifu)</option>
						</select>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Title
						</label>
						<input
							type='text'
							value={formData.title}
							onChange={(e) =>
								setFormData({ ...formData, title: e.target.value })
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
						/>
					</div>

					{formData.type === 'blog' && (
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Content
							</label>
							<textarea
								value={formData.content}
								onChange={(e) =>
									setFormData({ ...formData, content: e.target.value })
								}
								rows={6}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='Write your article content here...'
							/>
						</div>
					)}

					{formData.type === 'manual' && (
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Manual Content (HTML)
							</label>
							<div className='mb-2'>
								<p className='text-xs text-gray-500'>
									💡 You can use HTML tags for formatting: &lt;h1&gt;, &lt;h2&gt;, &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;ul&gt;, &lt;ol&gt;, &lt;li&gt;, &lt;br&gt;, &lt;img&gt;, &lt;a&gt;, etc.
								</p>
							</div>
							<textarea
								value={formData.content}
								onChange={(e) =>
									setFormData({ ...formData, content: e.target.value })
								}
								rows={12}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent font-mono text-sm'
								placeholder='<h1>Chapter 1: Introduction</h1>
<p>Welcome to your <strong>ebook manual</strong>. This content supports HTML formatting.</p>

<h2>Getting Started</h2>
<p>You can include:</p>
<ul>
  <li>Formatted text with <em>emphasis</em></li>
  <li>Links: <a href="https://example.com">External resources</a></li>
  <li>Images: <img src="https://example.com/image.jpg" alt="Description" /></li>
  <li>Lists and structured content</li>
</ul>

<h2>Advanced Topics</h2>
<p>Continue building your comprehensive manual...</p>'
							/>
							<div className='mt-2 flex items-center gap-2'>
								<button
									type='button'
									onClick={() => setShowPreview(!showPreview)}
									className='flex items-center gap-2 px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors'
								>
									{showPreview ? (
										<>
											<EyeOff className='w-4 h-4' />
											Hide Full Preview
										</>
									) : (
										<>
											<Eye className='w-4 h-4' />
											Show Full Preview
										</>
									)}
								</button>
								<span className='text-xs text-gray-500'>
									{showPreview ? 'Modal expanded to show full content' : 'Expands modal for side-by-side editing'}
								</span>
							</div>
						</div>
					)}

					{formData.type === 'video' && (
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Video URL
							</label>
							<div className='flex gap-2'>
								<input
									type='url'
									value={formData.video_url}
									onChange={(e) =>
										setFormData({ ...formData, video_url: e.target.value })
									}
									className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
									placeholder='https://example.com/video.mp4 or upload video'
								/>
								<div className='relative'>
									<button
										type='button'
										onClick={handleVideoUpload}
										className={`flex items-center justify-center w-10 h-10 bg-secondary-500 text-white rounded-lg cursor-pointer hover:bg-secondary-600 transition-colors ${
											isUploadingVideo ? 'opacity-50 cursor-not-allowed' : ''
										}`}
										disabled={isUploadingVideo}
									>
										<Upload className='w-5 h-5' />
									</button>
								</div>
							</div>
							{isUploadingVideo && (
								<p className='text-sm text-blue-600 mt-1'>
									Opening upload widget...
								</p>
							)}
						</div>
					)}

					{formData.type === 'audio' && (
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Audio URL
							</label>
							<div className='flex gap-2'>
								<input
									type='url'
									value={formData.audio_url}
									onChange={(e) =>
										setFormData({ ...formData, audio_url: e.target.value })
									}
									className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
									placeholder='https://example.com/audio.mp3 or upload audio'
								/>
								<div className='relative'>
									<button
										type='button'
										onClick={handleAudioUpload}
										className={`flex items-center justify-center w-10 h-10 bg-secondary-500 text-white rounded-lg cursor-pointer hover:bg-secondary-600 transition-colors ${
											isUploadingAudio ? 'opacity-50 cursor-not-allowed' : ''
										}`}
										disabled={isUploadingAudio}
									>
										<Upload className='w-5 h-5' />
									</button>
								</div>
							</div>
							{isUploadingAudio && (
								<p className='text-sm text-blue-600 mt-1'>
									Opening upload widget...
								</p>
							)}
						</div>
					)}

					{formData.type === 'pdf' && (
						<>
							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									PDF File
								</label>
								<div className='flex gap-2'>
									<input
										type='url'
										value={formData.file_path}
										onChange={(e) =>
											setFormData({ ...formData, file_path: e.target.value })
										}
										className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
										placeholder='https://example.com/document.pdf or upload PDF'
									/>
									<div className='relative'>
										<button
											type='button'
											onClick={handlePdfUpload}
											className={`flex items-center justify-center w-10 h-10 bg-secondary-500 text-white rounded-lg cursor-pointer hover:bg-secondary-600 transition-colors ${
												isUploadingPdf ? 'opacity-50 cursor-not-allowed' : ''
											}`}
											disabled={isUploadingPdf}
										>
											<Upload className='w-5 h-5' />
										</button>
									</div>
								</div>
								{isUploadingPdf && (
									<p className='text-sm text-blue-600 mt-1'>
										Opening upload widget...
									</p>
								)}
							</div>

							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									AI Category
								</label>
								<select
									value={formData.ai_category}
									onChange={(e) =>
										setFormData({ ...formData, ai_category: e.target.value })
									}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								>
									<option value=''>Select Category</option>
									<option value='martial-arts'>Martial Arts</option>
									<option value='philosophy'>Philosophy</option>
									<option value='meditation'>Meditation</option>
									<option value='forms'>Forms & Techniques</option>
									<option value='history'>History</option>
									<option value='theory'>Theory</option>
									<option value='practice'>Practice</option>
								</select>
							</div>

							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Difficulty Level
								</label>
								<select
									value={formData.difficulty_level}
									onChange={(e) =>
										setFormData({ ...formData, difficulty_level: e.target.value as 'beginner' | 'intermediate' | 'advanced' })
									}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								>
									<option value='beginner'>Beginner</option>
									<option value='intermediate'>Intermediate</option>
									<option value='advanced'>Advanced</option>
								</select>
							</div>

							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Content Tags
								</label>
								<input
									type='text'
									value={formData.content_tags}
									onChange={(e) =>
										setFormData({ ...formData, content_tags: e.target.value })
									}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
									placeholder='fighting, stance, meditation (comma-separated)'
								/>
								<p className='text-xs text-gray-500 mt-1'>
									Add tags separated by commas for AI content categorization
								</p>
							</div>

							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									AI Summary
								</label>
								<textarea
									value={formData.ai_summary}
									onChange={(e) =>
										setFormData({ ...formData, ai_summary: e.target.value })
									}
									rows={3}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
									placeholder='Brief summary for AI context...'
								/>
								<p className='text-xs text-gray-500 mt-1'>
									Summary to help AI understand and reference this content
								</p>
							</div>

							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Term Normalizers
								</label>
								<textarea
									value={formData.term_normalizers}
									onChange={(e) =>
										setFormData({ ...formData, term_normalizers: e.target.value })
									}
									rows={3}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
									placeholder='{"kung fu": "gong fu", "chi": "qi", "form": ["kata", "taolu"]}'
								/>
								<p className='text-xs text-gray-500 mt-1'>
									JSON mapping of terms for AI processing (alternative names, translations)
								</p>
							</div>

						</>
					)}

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Author
						</label>
						<input
							type='text'
							value={formData.author}
							onChange={(e) =>
								setFormData({ ...formData, author: e.target.value })
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
						/>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Description
						</label>
						<textarea
							value={formData.description}
							onChange={(e) =>
								setFormData({ ...formData, description: e.target.value })
							}
							rows={3}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
							placeholder='Brief description of the resource'
						/>
					</div>

					{formData.type !== 'pdf' && (
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Thumbnail URL
							</label>
							<div className='flex gap-2'>
								<input
									type='url'
									value={formData.thumbnail}
									onChange={(e) =>
										setFormData({ ...formData, thumbnail: e.target.value })
									}
									className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
									placeholder='https://example.com/thumbnail.jpg or upload image'
								/>
								<div className='relative'>
									<button
										type='button'
										onClick={handleThumbnailUpload}
										className={`flex items-center justify-center w-10 h-10 bg-secondary-500 text-white rounded-lg cursor-pointer hover:bg-secondary-600 transition-colors ${
											isUploadingThumbnail ? 'opacity-50 cursor-not-allowed' : ''
										}`}
										disabled={isUploadingThumbnail}
									>
										<Upload className='w-5 h-5' />
									</button>
								</div>
							</div>
							{isUploadingThumbnail && (
								<p className='text-sm text-blue-600 mt-1'>
									Opening upload widget...
								</p>
							)}
							{formData.thumbnail && (
								<div className='mt-3'>
									<ThumbnailFocusPicker
										src={formData.thumbnail}
										focus={formData.thumbnail_focus}
										previews={PUBLICATION_PREVIEWS}
										onChange={(thumbnail_focus) =>
											setFormData({ ...formData, thumbnail_focus })
										}
									/>
								</div>
							)}
						</div>
					)}

					{(formData.type === 'video' || formData.type === 'audio') && (
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Duration
							</label>
							<input
								type='text'
								value={formData.duration}
								onChange={(e) =>
									setFormData({ ...formData, duration: e.target.value })
								}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='e.g., 15:30 or 1h 30m'
							/>
						</div>
					)}

					{formData.type !== 'pdf' && (
						<>
							<div className='flex items-center gap-2'>
								<input
									type='checkbox'
									id='is_add_on'
									checked={formData.is_add_on}
									onChange={(e) =>
										setFormData({ ...formData, is_add_on: e.target.checked })
									}
									className='rounded text-red-500 focus:ring-red-500'
								/>
								<label
									htmlFor='is_add_on'
									className='text-sm font-medium text-gray-700'
								>
									Add-on (requires purchase)
								</label>
							</div>

							{formData.is_add_on && (
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-1'>
										Price ($)
									</label>
									<input
										type='number'
										step='0.01'
										min='0'
										value={formData.price}
										onChange={(e) =>
											setFormData({ ...formData, price: e.target.value })
										}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
										placeholder='9.99'
										required={formData.is_add_on}
									/>
								</div>
							)}

							{formData.is_add_on && formData.type === 'manual' && (
								<MonthlyChapters
									content={formData.content}
									title={formData.title}
									value={formData.free_chapters ?? 2}
									onChange={(free_chapters) => setFormData({ ...formData, free_chapters })}
								/>
							)}
						</>
					)}

					{formData.type !== 'pdf' && (
						<div className='flex items-center gap-2'>
							<input
								type='checkbox'
								id='is_published'
								checked={formData.is_published}
								onChange={(e) =>
									setFormData({ ...formData, is_published: e.target.checked })
								}
								className='rounded text-red-500 focus:ring-red-500'
							/>
							<label
								htmlFor='is_published'
								className='text-sm font-medium text-gray-700'
							>
								Published (visible to users)
							</label>
						</div>
					)}

					{formData.type === 'manual' && (
						<FeedbackQuestionsEditor
							value={draftQuestions}
							onChange={setDraftQuestions}
							loading={loadingQuestions}
						/>
					)}

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Related Courses
						</label>
						<div className='space-y-2'>
							{loadingCourses ? (
								<div className='text-sm text-gray-500'>Loading courses...</div>
							) : courses.length === 0 ? (
								<div className='text-sm text-gray-500'>
									No courses available
								</div>
							) : (
								courses.map((course) => (
									<label
										key={course.id}
										className='flex items-center gap-2'
									>
										<input
											type='checkbox'
											checked={formData.relatedCourses.includes(course.id)}
											onChange={() => handleCourseToggle(course.id)}
											className='rounded text-red-500 focus:ring-red-500'
										/>
										<span className='text-sm'>{course.title}</span>
									</label>
								))
							)}
						</div>
					</div>

					<div className='flex justify-end gap-2 pt-4'>
						<button
							type='button'
							onClick={onClose}
							className='px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors'
						>
							Cancel
						</button>
						<button
							type='submit'
							className='px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors'
						>
							{resource ? 'Save Changes' : 'Create Resource'}
						</button>
					</div>
				</form>
				
					{/* Preview Panel - Only show for manual type */}
					{showPreview && formData.type === 'manual' && (
						<div className='flex-1 p-4 border-l border-gray-200'>
							<div className='sticky top-4'>
								<h4 className='text-sm font-medium text-gray-900 mb-3 flex items-center gap-2'>
									<Eye className='w-4 h-4 text-blue-600' />
									Live Preview
								</h4>
								<div className='bg-blue-50 rounded-lg border border-blue-200 p-4'>
									<div 
										className='bg-white p-4 rounded border text-sm prose prose-sm max-w-none overflow-auto'
										style={{ 
											maxHeight: '70vh',
											wordWrap: 'break-word',
											overflowWrap: 'break-word'
										}}
										dangerouslySetInnerHTML={{ 
											__html: safeHtml(formData.content) || '<p class="text-gray-400 italic">Content preview will appear here as you type...</p>' 
										}}
									/>
								</div>
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
};

export default ResourceEditor;
