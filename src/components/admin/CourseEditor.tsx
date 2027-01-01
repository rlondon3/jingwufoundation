import { comingSoonLabel, releaseDateValue } from '../../utils/releaseDate';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Plus, Trash2, Camera, Eye, Code } from 'lucide-react';
import type { Course } from '../../types';
import { AdminPlaylist, playlistError, playlistService } from '../../services/playlistService';
import ThumbnailFocusPicker from './ThumbnailFocusPicker';
import RichTextEditor from '../common/LazyRichTextEditor';
import { safeHtml } from '../../utils/safeHtml';
import { signUploadForm } from '../../utils/cloudinaryUpload';

// Component to handle both HTML and plain text content for description preview (admin)
const DescriptionPreview = ({ content }: { content: string }) => {
  // Check if content contains HTML tags
  const isHtml = /<[a-z][\s\S]*>/i.test(content);

  if (isHtml) {
    // Render HTML content safely
    return (
      <div 
        className="article-content prose prose-sm max-w-none text-gray-700 p-4 border border-gray-300 rounded-lg bg-gray-50 min-h-[120px]"
        dangerouslySetInnerHTML={{ __html: safeHtml(content) }}
      />
    );
  } else {
    // Render plain text with preserved formatting
    return (
      <div className="whitespace-pre-wrap text-gray-700 leading-relaxed p-4 border border-gray-300 rounded-lg bg-gray-50 min-h-[120px]">
        {content || <span className="text-gray-400">Description preview will appear here...</span>}
      </div>
    );
  }
};

// Shared component to render course descriptions (for public display)
export const CourseDescription = ({ content, className = '' }: { content: string; className?: string }) => {
  // Check if content contains HTML tags
  const isHtml = /<[a-z][\s\S]*>/i.test(content);

  if (isHtml) {
    // Render HTML content safely
    return (
      <div 
        className={`article-content prose prose-sm max-w-none ${className}`}
        dangerouslySetInnerHTML={{ __html: safeHtml(content) }}
      />
    );
  } else {
    // Render plain text with preserved formatting
    return (
      <div className={`whitespace-pre-wrap ${className}`}>
        {content}
      </div>
    );
  }
};

// Available course features from the database
const AVAILABLE_FEATURES = [
	{ id: 1, name: 'Video Content' },
	{ id: 2, name: 'Downloadable Resources' },
	{ id: 3, name: 'Community Access' },
	{ id: 4, name: 'Certificate of Completion' },
	{ id: 5, name: 'Lifetime Access' },
	{ id: 6, name: 'Mobile Compatible' },
	{ id: 7, name: 'Subtitles Available' },
	{ id: 8, name: 'Interactive Quizzes' },
];

interface CourseEditorProps {
	course?: Course;
	onSave: (course: Course) => void;
	onClose: () => void;
}

const CourseEditor = ({
	course: initialCourse,
	onSave,
	onClose,
}: CourseEditorProps) => {
	const [course, setCourse] = useState<Partial<Course>>(
		initialCourse || {
			title: '',
			description: '',
			thumbnail: '',
			instructor: '',
			skillLevel: 'beginner',
			prerequisites: [],
			learningObjectives: [],
			estimatedHours: 0,
			category: '',
			language: 'English',
			lastUpdated: new Date().toISOString().split('T')[0],
			rating: 0,
			enrolledStudents: 0,
			isPublished: true, // Default to published
			isSeries: false, // Default to single course
			comingSoon: false,
			modules: [],
			pricing: {
				regular: 0,
				currency: 'USD',
				features: [
					{ id: 5, name: 'Lifetime Access' },
					{ id: 4, name: 'Certificate of Completion' },
					{ id: 3, name: 'Community Access' },
				],
			},
		}
	);

	const [newPrerequisite, setNewPrerequisite] = useState('');
	const [newObjective, setNewObjective] = useState('');
	const [selectedFeatureId, setSelectedFeatureId] = useState<number>(0);
	const [isUploadingImage, setIsUploadingImage] = useState(false);
	const [descriptionTab, setDescriptionTab] = useState<'edit' | 'preview'>('edit');
	// The editor's toolbar pins just below this form's pinned title bar
	const headerRef = useRef<HTMLDivElement>(null);
	const [headerHeight, setHeaderHeight] = useState(0);
	useEffect(() => {
		const el = headerRef.current;
		if (!el) return;
		const measure = () => setHeaderHeight(el.offsetHeight);
		measure();
		if (!('ResizeObserver' in window)) return;
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// File validation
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
			setIsUploadingImage(true);

			// Prepare FormData for Cloudinary
			const uploadData = new FormData();
			uploadData.append('file', file);
			uploadData.append(
				'upload_preset',
				import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
			);
			uploadData.append('folder', 'course-thumbnails');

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
			setCourse({ ...course, thumbnail: thumbnailUrl });
		} catch (error) {
			console.error('Upload error:', error);
			alert('Failed to upload image. Please try again.');
		} finally {
			setIsUploadingImage(false);
		}
	};

	const handlePrerequisiteKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			addPrerequisite();
		}
	};

	const handleObjectiveKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			addObjective();
		}
	};

	const addPrerequisite = () => {
		if (newPrerequisite.trim()) {
			const updatedPrerequisites = [
				...(course.prerequisites || []),
				newPrerequisite.trim(),
			];
			setCourse((prev) => ({
				...prev,
				prerequisites: updatedPrerequisites,
			}));
			setNewPrerequisite('');
		}
	};

	const removePrerequisite = (index: number) => {
		const updatedPrerequisites = (course.prerequisites || []).filter(
			(_, i) => i !== index
		);
		setCourse((prev) => ({
			...prev,
			prerequisites: updatedPrerequisites,
		}));
	};

	const addObjective = () => {
		if (newObjective.trim()) {
			const updatedObjectives = [
				...(course.learningObjectives || []),
				newObjective.trim(),
			];
			setCourse((prev) => ({
				...prev,
				learningObjectives: updatedObjectives,
			}));
			setNewObjective('');
		}
	};

	const removeObjective = (index: number) => {
		const updatedObjectives = (course.learningObjectives || []).filter(
			(_, i) => i !== index
		);
		setCourse((prev) => ({
			...prev,
			learningObjectives: updatedObjectives,
		}));
	};

	const addFeature = () => {
		if (selectedFeatureId <= 0) return;

		// Find the selected feature
		const featureToAdd = AVAILABLE_FEATURES.find(
			(f) => f.id === selectedFeatureId
		);
		if (!featureToAdd) return;

		// Create a copy of the current features array or empty array if undefined
		const currentFeatures = Array.isArray(course.pricing?.features)
			? [...course.pricing.features]
			: [];

		// Check if feature is already added
		if (currentFeatures.some((f) => f.id === featureToAdd.id)) {
			return;
		}

		// Add the new feature to the copy
		const updatedFeatures = [
			...currentFeatures,
			{ id: featureToAdd.id, name: featureToAdd.name },
		];

		// Update the course state with the new features array
		setCourse((prev) => ({
			...prev,
			pricing: {
				...(prev.pricing || {}),
				features: updatedFeatures,
			} as Course['pricing'],
		}));

		// Reset the dropdown
		setSelectedFeatureId(0);
	};

	const removeFeature = (featureId: number) => {
		// Make sure features array exists
		if (!course.pricing?.features) return;

		// Create a copy of the current features array
		const currentFeatures = [...course.pricing.features];

		// Remove the feature with the specified id
		const updatedFeatures = currentFeatures.filter(
			(feature) => feature.id !== featureId
		);

		// Update the course state with the new features array
		setCourse((prev) => ({
			...prev,
			pricing: {
				...(prev.pricing || {}),
				features: updatedFeatures,
			} as Course['pricing'],
		}));
	};

	// "Start from a playlist": playlists not in a Series yet, and the one following this Series
	const [playlists, setPlaylists] = useState<AdminPlaylist[] | null>(null);
	const [fromPlaylistId, setFromPlaylistId] = useState<number | null>(null);
	useEffect(() => {
		playlistService
			.getAll()
			.then(setPlaylists)
			.catch(() => setPlaylists([]));
	}, []);
	const ownPlaylist = playlists?.find((p) => p.course_id != null && String(p.course_id) === String(course.id));
	// "Make a playlist": a saved Series without one gets a draft playlist that follows it (its free preview)
	const [makingPlaylist, setMakingPlaylist] = useState(false);
	const [playlistNote, setPlaylistNote] = useState<string | null>(null);
	const makePlaylist = async () => {
		if (!course.id) return;
		setMakingPlaylist(true);
		setPlaylistNote(null);
		try {
			await playlistService.makeForSeries(course.id);
			setPlaylists(await playlistService.getAll());
		} catch (err) {
			setPlaylistNote(playlistError(err, 'Could not make the playlist.'));
		} finally {
			setMakingPlaylist(false);
		}
	};
	const freePlaylists = (playlists ?? []).filter((p) => p.course_id == null);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		// Ensure course features are properly handled
		const courseFeatures = Array.isArray(course.pricing?.features)
			? [...course.pricing.features]
			: [
					{ id: 5, name: 'Lifetime Access' },
					{ id: 4, name: 'Certificate of Completion' },
					{ id: 3, name: 'Community Access' },
			  ];

		const courseToSave = {
			id: course.id || `course-${Date.now()}`,
			title: course.title || 'Untitled Course',
			description: course.description || '',
			thumbnail:
				course.thumbnail ||
				'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1000&q=80',
			instructor: course.instructor || 'Instructor Name',
			duration: `${course.estimatedHours || 0}h 0m`,
			totalLessons: course.totalLessons || 0,
			completedLessons: course.completedLessons || 0,
			modules: course.modules || [],
			skillLevel: course.skillLevel || 'beginner',
			prerequisites: course.prerequisites || [],
			learningObjectives: course.learningObjectives || [],
			estimatedHours: course.estimatedHours || 0,
			category: course.category || 'General',
			language: course.language || 'English',
			lastUpdated: new Date().toISOString().split('T')[0],
			rating: course.rating || 0,
			enrolledStudents: course.enrolledStudents || 0,
			isPublished: course.isPublished !== undefined ? course.isPublished : true,
			isSeries: course.isSeries || false,
			fromPlaylistId: course.isSeries ? (fromPlaylistId ?? null) : null,
			comingSoon: course.comingSoon || false,
			releaseDate: course.releaseDate ?? null,
			thumbnailFocus: course.thumbnailFocus,
			launchCode: course.launchCode,
			pricing: {
				regular: course.pricing?.regular || 0,
				currency: 'USD',
				features: courseFeatures,
			},
		};
		onSave(courseToSave);
	};

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
			<div className='bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto'>
				<div
					ref={headerRef}
					className='flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 z-20 bg-white'
				>
					<h2 className='text-lg font-semibold'>
						{initialCourse ? 'Edit Course' : 'Create New Course'}
					</h2>
					<button
						onClick={onClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
					>
						<X className='w-5 h-5' />
					</button>
				</div>

				<form
					onSubmit={handleSubmit}
					className='p-4 space-y-4'
				>
					<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Course Title
							</label>
							<input
								type='text'
								value={course.title}
								onChange={(e) =>
									setCourse({ ...course, title: e.target.value })
								}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='Enter course title'
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Category
							</label>
							<input
								type='text'
								value={course.category}
								onChange={(e) =>
									setCourse({ ...course, category: e.target.value })
								}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='e.g., Martial Arts, Self Defense'
							/>
						</div>
					</div>

					<div>
						<div className="flex items-center justify-between mb-3">
							<label className='block text-sm font-medium text-gray-700'>
								Description
							</label>
							
							{/* Tab buttons */}
							<div className="flex bg-gray-100 rounded-lg p-1">
								<button
									type="button"
									onClick={() => setDescriptionTab('edit')}
									className={`flex items-center px-3 py-1 rounded-md text-sm transition-colors ${
										descriptionTab === 'edit'
											? 'bg-white text-gray-900 shadow-sm'
											: 'text-gray-600 hover:text-gray-900'
									}`}
								>
									<Code className="w-4 h-4 mr-1" />
									Edit
								</button>
								<button
									type="button"
									onClick={() => setDescriptionTab('preview')}
									className={`flex items-center px-3 py-1 rounded-md text-sm transition-colors ${
										descriptionTab === 'preview'
											? 'bg-white text-gray-900 shadow-sm'
											: 'text-gray-600 hover:text-gray-900'
									}`}
								>
									<Eye className="w-4 h-4 mr-1" />
									Preview
								</button>
							</div>
						</div>

						{descriptionTab === 'edit' ? (
							<RichTextEditor
								value={course.description || ''}
								onChange={(html) => setCourse({ ...course, description: html })}
								label={course.isSeries ? 'Series description' : 'Course description'}
								stickyTop={headerHeight}
								placeholder={
									course.isSeries
										? 'What the series covers, who it is for… Add links and videos with the toolbar.'
										: 'What the course covers, who it is for… Add links and videos with the toolbar.'
								}
							/>
						) : (
							<DescriptionPreview content={course.description || ''} />
						)}
					</div>

					<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Course Thumbnail
							</label>
							<div className='relative inline-block'>
								{course.thumbnail && !isUploadingImage ? (
									<img
										src={course.thumbnail}
										alt='Course thumbnail'
										className='w-32 h-20 rounded-lg object-cover border border-gray-300'
									/>
								) : isUploadingImage ? (
									<div className='w-32 h-20 rounded-lg bg-gray-100 border border-gray-300 flex items-center justify-center'>
										<div className='text-sm text-gray-500'>Uploading...</div>
									</div>
								) : (
									<div className='w-32 h-20 rounded-lg bg-gray-100 border border-gray-300 flex items-center justify-center'>
										<div className='text-sm text-gray-500'>No image</div>
									</div>
								)}

								<label
									htmlFor='thumbnail-upload'
									className='absolute bottom-0 right-0 bg-secondary-500 text-white p-2 rounded-full cursor-pointer hover:bg-secondary-600 transition-colors'
								>
									<Camera className='w-4 h-4' />
								</label>

								<input
									type='file'
									id='thumbnail-upload'
									accept='image/*'
									onChange={handleImageChange}
									className='hidden'
									disabled={isUploadingImage}
								/>
							</div>
							{course.thumbnail && !isUploadingImage && (
								<div className='mt-3'>
									<ThumbnailFocusPicker
										src={course.thumbnail}
										focus={course.thumbnailFocus}
										onChange={(thumbnailFocus) =>
											setCourse({ ...course, thumbnailFocus })
										}
									/>
								</div>
							)}
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Instructor Name
							</label>
							<input
								type='text'
								value={course.instructor}
								onChange={(e) =>
									setCourse({ ...course, instructor: e.target.value })
								}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='Enter instructor name'
							/>
						</div>
					</div>

					<div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Skill Level
							</label>
							<select
								value={course.skillLevel}
								onChange={(e) =>
									setCourse({
										...course,
										skillLevel: e.target.value as Course['skillLevel'],
									})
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
								Language
							</label>
							<input
								type='text'
								value={course.language}
								onChange={(e) =>
									setCourse({ ...course, language: e.target.value })
								}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='e.g., English'
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Estimated Hours{course.isSeries && <span className='font-normal text-gray-500'> (optional)</span>}
							</label>
							<input
								type='number'
								min='0'
								value={course.estimatedHours}
								onChange={(e) =>
									setCourse({
										...course,
										estimatedHours: parseInt(e.target.value) || 0,
									})
								}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
							/>
						</div>
					</div>

					<div className='flex items-center gap-6 py-2'>
						<div className='flex items-center gap-2'>
							<input
								type='checkbox'
								id='is_published'
								checked={course.isPublished}
								onChange={(e) =>
									setCourse({ ...course, isPublished: e.target.checked })
								}
								className='rounded text-red-500 focus:ring-red-500'
							/>
							<label
								htmlFor='is_published'
								className='text-sm font-medium text-gray-700'
							>
								{course.isSeries ? 'Publish Series' : 'Publish Course'}
							</label>
						</div>

						<div className='flex items-center gap-2'>
							<input
								type='checkbox'
								id='is_series'
								checked={course.isSeries}
								onChange={(e) =>
									setCourse({ ...course, isSeries: e.target.checked })
								}
								className='rounded text-primary-500 focus:ring-primary-500'
							/>
							<label
								htmlFor='is_series'
								className='text-sm font-medium text-gray-700'
							>
								This is a Series
							</label>
						</div>

						{course.isSeries && (
							<div className='rounded-lg border border-gray-200 bg-gray-50 p-3'>
								{ownPlaylist ? (
									<p className='m-0 text-sm text-gray-700'>
										Playlist: <span className='font-medium'>{ownPlaylist.title}</span>
										{ownPlaylist.status !== 'published' && ' (draft)'}. It shows this Series&apos; videos, in order. Add and
										edit them here. Set how many are free, and publish it, on{' '}
										<Link to='/app/admin/playlists' className='font-medium text-primary-700 hover:underline'>
											Playlists
										</Link>
										.
									</p>
								) : (
									<>
									{course.id && (
										<div className='mb-3'>
											<button
												type='button'
												onClick={makePlaylist}
												disabled={makingPlaylist}
												className='px-3 py-1.5 rounded-lg border border-primary-300 bg-white text-sm text-primary-800 hover:bg-primary-50 disabled:opacity-50'
											>
												{makingPlaylist ? 'Making the playlist…' : 'Make a playlist from this Series'}
											</button>
											<span className='block mt-1 text-xs text-gray-500'>
												A draft playlist of this Series&apos; videos, in order, for members to preview. The first
												video is free; you choose how many on Playlists.
											</span>
											{playlistNote && <span className='block mt-1 text-xs text-red-700'>{playlistNote}</span>}
										</div>
									)}
									<label className='block'>
										<span className='block text-sm font-medium text-gray-700 mb-1'>Start from a playlist</span>
										<select
											value={fromPlaylistId ?? ''}
											onChange={(e) => setFromPlaylistId(e.target.value ? Number(e.target.value) : null)}
											disabled={!playlists || freePlaylists.length === 0}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg bg-white disabled:bg-gray-100 disabled:text-gray-500'
										>
											<option value=''>
												{!playlists ? 'Loading…' : freePlaylists.length ? 'No playlist' : 'No playlists to start from'}
											</option>
											{freePlaylists.map((p) => (
												<option key={p.id} value={p.id}>
													{p.title} ({p.videos.length} {p.videos.length === 1 ? 'video' : 'videos'})
												</option>
											))}
										</select>
										<span className='block mt-1 text-xs text-gray-500'>
											Its videos become this Series&apos; lessons, in a new module named after the playlist. From then
											on the playlist shows this Series&apos; videos: you add and edit them here.
										</span>
									</label>
									</>
								)}
							</div>
						)}

						{/* Only meaningful while unpublished; publishing replaces it */}
						{!course.isPublished && (
							<div className='flex items-center gap-2'>
								<input
									type='checkbox'
									id='coming_soon'
									checked={course.comingSoon || false}
									onChange={(e) =>
										setCourse({ ...course, comingSoon: e.target.checked })
									}
									className='rounded text-secondary-500 focus:ring-secondary-500'
								/>
								<label
									htmlFor='coming_soon'
									className='text-sm font-medium text-gray-700'
								>
									List as Coming Soon
									<span className='block text-xs font-normal text-gray-500'>
										Shown on the website and in the app, not purchasable,
										with a newsletter sign-up
									</span>
								</label>
							</div>
						)}
					</div>

					{course.comingSoon && !course.isPublished && (
						<div>
							<label htmlFor='release_date' className='block text-sm font-medium text-gray-700 mb-1'>
								Release date
							</label>
							<div className='flex flex-wrap items-center gap-2'>
								<input
									type='date'
									id='release_date'
									value={releaseDateValue(course.releaseDate)}
									onChange={(e) => setCourse({ ...course, releaseDate: e.target.value || null })}
									className='w-full md:w-64 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								/>
								{course.releaseDate && (
									<button
										type='button'
										onClick={() => setCourse({ ...course, releaseDate: null })}
										className='text-sm text-gray-600 underline'
									>
										Clear
									</button>
								)}
							</div>
							<p className='text-xs text-gray-500 mt-1'>
								Shown as "{comingSoonLabel(course.releaseDate)}" instead of "Coming soon".{' '}
								{course.isSeries
									? 'A Series is not published automatically: publish it yourself when it is ready.'
									: course.releaseDate
										? 'It publishes automatically at midnight (Pacific time) on that date.'
										: 'Optional: with a date, it publishes automatically at midnight (Pacific time) that day.'}
							</p>
						</div>
					)}

					{(course.comingSoon || course.launchCode) && (
						<div>
							<label
								htmlFor='launch_code'
								className='block text-sm font-medium text-gray-700 mb-1'
							>
								Launch code
							</label>
							<input
								type='text'
								id='launch_code'
								value={course.launchCode || ''}
								onChange={(e) =>
									setCourse({
										...course,
										launchCode: e.target.value.replace(/[^A-Za-z0-9_-]/g, ''),
									})
								}
								maxLength={64}
								placeholder='e.g. 8METHODS'
								className='w-full md:w-64 px-3 py-2 border border-gray-300 rounded-lg font-mono focus:ring-2 focus:ring-red-500 focus:border-transparent'
							/>
							<p className='text-xs text-gray-500 mt-1'>
								Emailed with the welcome email to people who sign up from this
								course's page. Create the same code in Stripe so it works at
								checkout. Leave empty for no code.
							</p>
						</div>
					)}

					{course.isSeries ? (
						<p className='m-0 text-sm text-gray-600'>A Series has no price of its own: it opens with the Series Pass.</p>
					) : (
					<div className='grid grid-cols-1 md:grid-cols-1 gap-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Regular Price
							</label>
							<div className='relative'>
								<span className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-500'>
									$
								</span>
								<input
									type='number'
									min='0'
									step='0.01'
									value={course.pricing?.regular || 0}
									onChange={(e) =>
										setCourse({
											...course,
											pricing: {
												...(course.pricing || {}),
												regular: parseFloat(e.target.value) || 0,
											} as Course['pricing'],
										})
									}
									className='w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								/>
							</div>
						</div>
					</div>
					)}

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Prerequisites
						</label>
						<div className='flex gap-2 mb-2'>
							<input
								type='text'
								value={newPrerequisite}
								onChange={(e) => setNewPrerequisite(e.target.value)}
								onKeyDown={handlePrerequisiteKeyDown}
								className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='Add a prerequisite'
							/>
							<button
								type='button'
								onClick={addPrerequisite}
								className='px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors'
							>
								<Plus className='w-5 h-5' />
							</button>
						</div>
						<div className='space-y-2'>
							{course.prerequisites?.map((prerequisite, index) => (
								<div
									key={index}
									className='flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg'
								>
									<span>{prerequisite}</span>
									<button
										type='button'
										onClick={() => removePrerequisite(index)}
										className='text-gray-400 hover:text-red-500 transition-colors'
									>
										<Trash2 className='w-4 h-4' />
									</button>
								</div>
							))}
						</div>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Learning Objectives
						</label>
						<div className='flex gap-2 mb-2'>
							<input
								type='text'
								value={newObjective}
								onChange={(e) => setNewObjective(e.target.value)}
								onKeyDown={handleObjectiveKeyDown}
								className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='Add a learning objective'
							/>
							<button
								type='button'
								onClick={addObjective}
								className='px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors'
							>
								<Plus className='w-5 h-5' />
							</button>
						</div>
						<div className='space-y-2'>
							{course.learningObjectives?.map((objective, index) => (
								<div
									key={index}
									className='flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg'
								>
									<span>{objective}</span>
									<button
										type='button'
										onClick={() => removeObjective(index)}
										className='text-gray-400 hover:text-red-500 transition-colors'
									>
										<Trash2 className='w-4 h-4' />
									</button>
								</div>
							))}
						</div>
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Course Features
						</label>
						<div className='flex gap-2 mb-2'>
							<select
								value={selectedFeatureId}
								onChange={(e) => setSelectedFeatureId(Number(e.target.value))}
								className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
							>
								<option value='0'>-- Select a feature to add --</option>
								{AVAILABLE_FEATURES.map((feature) => (
									<option
										key={feature.id}
										value={feature.id}
										disabled={
											Array.isArray(course.pricing?.features) &&
											course.pricing.features.some((f) => f.id === feature.id)
										}
									>
										{feature.name}
									</option>
								))}
							</select>
							<button
								type='button'
								onClick={addFeature}
								disabled={selectedFeatureId <= 0}
								className={`px-4 py-2 rounded-lg ${
									selectedFeatureId <= 0
										? 'bg-gray-100 text-gray-400 cursor-not-allowed'
										: 'bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors'
								}`}
							>
								<Plus className='w-5 h-5' />
							</button>
						</div>
						<div className='space-y-2'>
							{Array.isArray(course.pricing?.features) &&
							course.pricing.features.length > 0 ? (
								course.pricing.features.map((feature) => (
									<div
										key={feature.id}
										className='flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg'
									>
										<span>{feature.name}</span>
										<button
											type='button'
											onClick={() => removeFeature(feature.id)}
											className='text-gray-400 hover:text-red-500 transition-colors'
										>
											<Trash2 className='w-4 h-4' />
										</button>
									</div>
								))
							) : (
								<div className='text-sm text-gray-500 italic p-2'>
									No features added yet. Select features from the dropdown to
									highlight what's included in the course.
								</div>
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
							{initialCourse ? 'Save Changes' : 'Create Course'}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};

export default CourseEditor;
