import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, EyeOff, Film, Loader2, Pencil, Send, Trash2, Upload, Youtube } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { mediaError, mediaService, MediaVideo, VideoLookup } from '../services/mediaService';
import {
	MEDIA_CATEGORIES,
	MediaCategory,
	cloudinaryPlayback,
	cloudinaryPoster,
	isUploadedVideo,
	mediaCategoryLabel,
	videoThumbnail,
	videoWatchUrl,
	youtubeThumbnail,
} from '../content/media';
import { widgetSigning } from '../utils/cloudinaryUpload';

const inputClass =
	'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500';

const CategoryPicker = ({
	value,
	onChange,
	name,
}: {
	value: MediaCategory | '';
	onChange: (c: MediaCategory) => void;
	name: string;
}) => (
	<fieldset>
		<legend className='block text-sm font-medium text-gray-700 mb-2'>Category</legend>
		<div className='flex flex-wrap gap-2'>
			{MEDIA_CATEGORIES.map((c) => (
				<label
					key={c.slug}
					className={`cursor-pointer px-4 py-2 rounded-full border text-sm transition-colors ${
						value === c.slug
							? 'bg-primary-600 border-primary-600 text-white'
							: 'bg-white border-gray-300 text-gray-700 hover:border-primary-400'
					}`}
				>
					<input
						type='radio'
						name={name}
						value={c.slug}
						checked={value === c.slug}
						onChange={() => onChange(c.slug)}
						className='sr-only'
					/>
					{c.label}
				</label>
			))}
		</div>
	</fieldset>
);

// The Cloudinary upload widget (the same one the lesson editor uses)
declare global {
	interface Window {
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		cloudinary?: any;
	}
}
const WIDGET_SRC = 'https://upload-widget.cloudinary.com/global/all.js';
const loadUploadWidget = () => {
	if (!document.querySelector(`script[src="${WIDGET_SRC}"]`)) {
		const script = document.createElement('script');
		script.src = WIDGET_SRC;
		script.async = true;
		document.head.appendChild(script);
	}
};

/** "full_form-take2" -> "Full form take2": a starting title from the file name */
const titleFromFilename = (name: string) => {
	const words = name.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
};

type Mode = 'youtube' | 'upload';

/** Paste a YouTube link or upload a video, pick a category, publish */
const AddVideo = ({ onAdded }: { onAdded: (v: MediaVideo) => void }) => {
	const { showToast } = useToast();
	const [mode, setMode] = useState<Mode>('youtube');
	const [link, setLink] = useState('');
	const [found, setFound] = useState<VideoLookup | null>(null);
	const [lookupError, setLookupError] = useState('');
	const [looking, setLooking] = useState(false);
	const [uploaded, setUploaded] = useState<{ url: string; name: string } | null>(null);
	const [uploading, setUploading] = useState(false);
	const [title, setTitle] = useState('');
	const [titleTouched, setTitleTouched] = useState(false);
	const [description, setDescription] = useState('');
	const [category, setCategory] = useState<MediaCategory | ''>('');
	const [saving, setSaving] = useState(false);
	const lookupSeq = useRef(0);

	useEffect(loadUploadWidget, []);

	// Read the pasted link a moment after typing stops
	useEffect(() => {
		const text = link.trim();
		setLookupError('');
		if (!text) {
			setFound(null);
			return;
		}
		const seq = ++lookupSeq.current;
		const timer = setTimeout(async () => {
			setLooking(true);
			try {
				const info = await mediaService.lookup(text);
				if (seq !== lookupSeq.current) return;
				setFound(info);
				if (!titleTouched && info.title) setTitle(info.title);
			} catch (err) {
				if (seq !== lookupSeq.current) return;
				setFound(null);
				setLookupError(mediaError(err, 'Could not read that link.'));
			} finally {
				if (seq === lookupSeq.current) setLooking(false);
			}
		}, 400);
		return () => clearTimeout(timer);
	}, [link, titleTouched]);

	const upload = async () => {
		if (!window.cloudinary) {
			showToast('The uploader is still loading. Please try again in a moment.', 'error');
			return;
		}
		setUploading(true);
		window.cloudinary
			.createUploadWidget(
				{
					cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
					uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET,
					// Signed by our server; unsigned uploads are turned off
					...(await widgetSigning().catch(() => ({}))),
					folder: 'media',
					sources: ['local'],
					multiple: false,
					resourceType: 'video',
					clientAllowedFormats: ['mp4', 'mov', 'm4v', 'webm', 'avi', 'mkv'],
					maxFileSize: 2000000000, // 2 GB; the Cloudinary plan may allow less
				},
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
				(error: any, result: any) => {
					if (error) {
						setUploading(false);
						showToast(error.statusText || error.message || 'The upload failed.', 'error');
					} else if (result?.event === 'success') {
						setUploading(false);
						const name = result.info.original_filename || '';
						setUploaded({ url: result.info.secure_url, name });
						if (!titleTouched && name) setTitle(titleFromFilename(name));
					} else if (result?.event === 'close') {
						setUploading(false);
					}
				}
			)
			.open();
	};

	const reset = () => {
		setLink('');
		setFound(null);
		setUploaded(null);
		setTitle('');
		setTitleTouched(false);
		setDescription('');
		setCategory('');
	};

	const switchMode = (next: Mode) => {
		if (next === mode) return;
		setMode(next);
		reset();
	};

	const save = async (status: 'draft' | 'published') => {
		if (!category) return;
		setSaving(true);
		try {
			const video = await mediaService.create(
				mode === 'upload'
					? {
							video_url: uploaded!.url,
							title: title.trim(),
							description: description.trim() || undefined,
							category,
							status,
						}
					: {
							link: found!.youtube_id,
							title: title.trim() || undefined,
							description: description.trim() || undefined,
							category,
							status,
						}
			);
			onAdded(video);
			reset();
			showToast(status === 'published' ? 'Video published to /media' : 'Video saved as a draft', 'success');
		} catch (err) {
			showToast(mediaError(err, 'Could not save the video. Please try again.'), 'error');
		} finally {
			setSaving(false);
		}
	};

	const missing =
		mode === 'youtube'
			? !found
				? 'Paste a YouTube link first'
				: !category
					? 'Choose a category'
					: ''
			: uploading
				? 'Uploading…'
				: !uploaded
					? 'Upload a video first'
					: !title.trim()
						? 'Give it a title'
						: !category
							? 'Choose a category'
							: '';

	const modeTab = (m: Mode, label: string, Icon: typeof Youtube) => (
		<button
			type='button'
			onClick={() => switchMode(m)}
			aria-pressed={mode === m}
			className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
				mode === m ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
			}`}
		>
			<Icon className='w-4 h-4' /> {label}
		</button>
	);

	return (
		<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
			<div className='flex flex-wrap items-center justify-between gap-3 mb-4'>
				<h2 className='text-lg font-semibold text-gray-900'>Add a video</h2>
				<div className='flex gap-2'>
					{modeTab('youtube', 'YouTube link', Youtube)}
					{modeTab('upload', 'Upload a video', Upload)}
				</div>
			</div>
			<div className='grid gap-6 md:grid-cols-[1fr_280px]'>
				<div className='space-y-4'>
					{mode === 'youtube' ? (
						<div>
							<label htmlFor='video-link' className='block text-sm font-medium text-gray-700 mb-1'>
								YouTube link or embed code
							</label>
							<textarea
								id='video-link'
								rows={2}
								value={link}
								onChange={(e) => setLink(e.target.value)}
								placeholder='https://www.youtube.com/watch?v=…  or  <iframe src="https://www.youtube.com/embed/…">'
								className={`${inputClass} font-mono text-sm`}
							/>
							{lookupError && <p className='mt-1 text-sm text-red-600'>{lookupError}</p>}
						</div>
					) : (
						<div>
							<p className='block text-sm font-medium text-gray-700 mb-1'>Video file</p>
							<div className='flex flex-wrap items-center gap-3'>
								<button
									type='button'
									onClick={upload}
									disabled={uploading}
									className='flex items-center gap-2 px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 disabled:opacity-50'
								>
									{uploading ? <Loader2 className='w-4 h-4 animate-spin' /> : <Upload className='w-4 h-4' />}
									{uploaded ? 'Replace video' : 'Choose a video to upload'}
								</button>
								{uploaded && (
									<span className='text-sm text-gray-600 truncate max-w-xs'>
										Uploaded: {uploaded.name || 'video'}
									</span>
								)}
							</div>
							<p className='mt-1 text-xs text-gray-500'>
								MP4, MOV, WebM and other common formats. It plays on the website only, not on YouTube.
							</p>
						</div>
					)}
					<div>
						<label htmlFor='video-title' className='block text-sm font-medium text-gray-700 mb-1'>
							Title{' '}
							<span className='font-normal text-gray-500'>
								{mode === 'youtube'
									? '(filled in from YouTube; change it if you like)'
									: '(started from the file name; change it if you like)'}
							</span>
						</label>
						<input
							id='video-title'
							value={title}
							onChange={(e) => {
								setTitle(e.target.value);
								setTitleTouched(true);
							}}
							className={inputClass}
						/>
					</div>
					<CategoryPicker name='new-category' value={category} onChange={setCategory} />
					<div>
						<label htmlFor='video-description' className='block text-sm font-medium text-gray-700 mb-1'>
							Description <span className='font-normal text-gray-500'>(optional)</span>
						</label>
						<textarea
							id='video-description'
							rows={3}
							value={description}
							onChange={(e) => setDescription(e.target.value)}
							className={inputClass}
						/>
					</div>
					<div className='flex flex-wrap items-center gap-3'>
						<button
							type='button'
							disabled={!!missing || saving}
							onClick={() => save('published')}
							className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed'
						>
							<Send className='w-4 h-4' /> Publish
						</button>
						<button
							type='button'
							disabled={!!missing || saving}
							onClick={() => save('draft')}
							className='px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed'
						>
							Save as draft
						</button>
						{missing && <span className='text-sm text-gray-500'>{missing}</span>}
					</div>
				</div>

				<div className='rounded-lg border border-dashed border-gray-300 bg-gray-50 aspect-video md:aspect-auto md:h-44 flex items-center justify-center overflow-hidden'>
					{looking || uploading ? (
						<Loader2 className='w-6 h-6 animate-spin text-gray-400' />
					) : mode === 'youtube' && found ? (
						<img src={youtubeThumbnail(found.youtube_id)} alt='' className='w-full h-full object-cover' />
					) : mode === 'upload' && uploaded ? (
						<video
							src={cloudinaryPlayback(uploaded.url)}
							poster={cloudinaryPoster(uploaded.url)}
							controls
							playsInline
							preload='metadata'
							className='w-full h-full object-contain bg-black'
						/>
					) : (
						<div className='text-center text-gray-400 text-sm px-4'>
							{mode === 'youtube' ? <Youtube className='w-8 h-8 mx-auto mb-1' /> : <Film className='w-8 h-8 mx-auto mb-1' />}
							The video preview appears here
						</div>
					)}
				</div>
			</div>
		</div>
	);
};

/** One video in the list, with inline editing */
const VideoRow = ({
	video,
	onChanged,
	onDeleted,
}: {
	video: MediaVideo;
	onChanged: (v: MediaVideo) => void;
	onDeleted: (id: number) => void;
}) => {
	const { showToast } = useToast();
	const [editing, setEditing] = useState(false);
	const [busy, setBusy] = useState(false);
	const [title, setTitle] = useState(video.title);
	const [description, setDescription] = useState(video.description ?? '');
	const [category, setCategory] = useState<MediaCategory>(video.category);
	const published = video.status === 'published';

	const change = async (changes: Parameters<typeof mediaService.update>[1], done: string) => {
		setBusy(true);
		try {
			onChanged(await mediaService.update(video.id, changes));
			showToast(done, 'success');
			setEditing(false);
		} catch (err) {
			showToast(mediaError(err, 'Could not save the change. Please try again.'), 'error');
		} finally {
			setBusy(false);
		}
	};

	const remove = async () => {
		if (!window.confirm(`Delete "${video.title}" from the media page? This cannot be undone.`)) return;
		setBusy(true);
		try {
			await mediaService.remove(video.id);
			onDeleted(video.id);
			showToast('Video deleted', 'success');
		} catch (err) {
			showToast(mediaError(err, 'Could not delete the video.'), 'error');
			setBusy(false);
		}
	};

	return (
		<li className='p-4 flex flex-col sm:flex-row gap-4'>
			<a
				href={videoWatchUrl(video)}
				target='_blank'
				rel='noopener noreferrer'
				className='shrink-0 sm:w-48'
			>
				<img src={videoThumbnail(video)} alt='' className='w-full aspect-video object-cover rounded bg-gray-200' />
			</a>
			<div className='flex-1 min-w-0'>
				{editing ? (
					<div className='space-y-3'>
						<input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} aria-label='Title' />
						<CategoryPicker name={`category-${video.id}`} value={category} onChange={setCategory} />
						<textarea
							rows={3}
							value={description}
							onChange={(e) => setDescription(e.target.value)}
							placeholder='Description (optional)'
							className={inputClass}
							aria-label='Description'
						/>
						<div className='flex gap-2'>
							<button
								type='button'
								disabled={busy || !title.trim()}
								onClick={() => change({ title: title.trim(), description: description.trim(), category }, 'Video updated')}
								className='px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50'
							>
								Save
							</button>
							<button
								type='button'
								onClick={() => {
									setEditing(false);
									setTitle(video.title);
									setDescription(video.description ?? '');
									setCategory(video.category);
								}}
								className='px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50'
							>
								Cancel
							</button>
						</div>
					</div>
				) : (
					<>
						<div className='flex flex-wrap items-center gap-2 mb-1'>
							<span className='text-xs uppercase tracking-wide text-primary-600'>
								{mediaCategoryLabel(video.category)}
							</span>
							<span className='text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600'>
								{isUploadedVideo(video) ? 'Uploaded' : 'YouTube'}
							</span>
							<span
								className={`text-xs px-2 py-0.5 rounded-full ${
									published ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
								}`}
							>
								{published ? 'Published' : 'Draft'}
							</span>
						</div>
						<h3 className='font-semibold text-gray-900'>{video.title}</h3>
						{video.description && (
							<p className='text-sm text-gray-600 mt-1 line-clamp-2 whitespace-pre-line'>{video.description}</p>
						)}
					</>
				)}
			</div>
			{!editing && (
				<div className='flex sm:flex-col gap-1 shrink-0'>
					<button
						type='button'
						onClick={() => setEditing(true)}
						className='p-2 text-gray-500 hover:text-primary-600 hover:bg-gray-100 rounded'
						title='Edit'
						aria-label={`Edit ${video.title}`}
					>
						<Pencil className='w-4 h-4' />
					</button>
					<button
						type='button'
						disabled={busy}
						onClick={() =>
							change(
								{ status: published ? 'draft' : 'published' },
								published ? 'Video unpublished (kept as a draft)' : 'Video published to /media'
							)
						}
						className='p-2 text-gray-500 hover:text-primary-600 hover:bg-gray-100 rounded'
						title={published ? 'Unpublish' : 'Publish'}
						aria-label={`${published ? 'Unpublish' : 'Publish'} ${video.title}`}
					>
						{published ? <EyeOff className='w-4 h-4' /> : <Send className='w-4 h-4' />}
					</button>
					<button
						type='button'
						disabled={busy}
						onClick={remove}
						className='p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded'
						title='Delete'
						aria-label={`Delete ${video.title}`}
					>
						<Trash2 className='w-4 h-4' />
					</button>
				</div>
			)}
		</li>
	);
};

const AdminMediaPage = () => {
	const { showToast } = useToast();
	const [videos, setVideos] = useState<MediaVideo[] | null>(null);
	const [filter, setFilter] = useState<MediaCategory | 'all'>('all');

	useEffect(() => {
		mediaService
			.getAll()
			.then(setVideos)
			.catch((err) => {
				setVideos([]);
				showToast(mediaError(err, 'Could not load the videos.'), 'error');
			});
		// showToast is stable for the page's life
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const list = (videos ?? []).filter((v) => filter === 'all' || v.category === filter);

	return (
		<div className='min-h-screen bg-gray-50'>
			<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
				<div className='bg-white rounded-lg shadow-sm p-6 mb-6 flex flex-wrap items-center justify-between gap-4'>
					<div>
						<h1 className='text-2xl font-bold text-gray-900'>Media</h1>
						<p className='text-gray-600'>Videos on the public media page: YouTube links and uploads</p>
					</div>
					<Link
						to='/media'
						target='_blank'
						rel='noopener noreferrer'
						className='flex items-center gap-2 px-4 py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-colors'
					>
						<ExternalLink className='w-4 h-4' />
						View Media Page
					</Link>
				</div>

				<AddVideo onAdded={(v) => setVideos((vs) => [v, ...(vs ?? [])])} />

				<div className='bg-white rounded-lg shadow-sm'>
					<div className='p-4 border-b border-gray-200 flex flex-wrap gap-2'>
						{[{ slug: 'all' as const, label: 'All' }, ...MEDIA_CATEGORIES].map((c) => {
							const count = (videos ?? []).filter((v) => c.slug === 'all' || v.category === c.slug).length;
							return (
								<button
									key={c.slug}
									type='button'
									onClick={() => setFilter(c.slug)}
									className={`px-3 py-1.5 rounded-full text-sm ${
										filter === c.slug ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
									}`}
								>
									{c.label} <span className='opacity-70'>{count}</span>
								</button>
							);
						})}
					</div>
					{videos === null ? (
						<div className='p-12 flex justify-center'>
							<Loader2 className='w-6 h-6 animate-spin text-gray-400' />
						</div>
					) : list.length === 0 ? (
						<p className='p-12 text-center text-gray-500'>No videos here yet.</p>
					) : (
						<ul className='divide-y divide-gray-200'>
							{list.map((v) => (
								<VideoRow
									key={v.id}
									video={v}
									onChanged={(nv) => setVideos((vs) => (vs ?? []).map((x) => (x.id === nv.id ? nv : x)))}
									onDeleted={(id) => setVideos((vs) => (vs ?? []).filter((x) => x.id !== id))}
								/>
							))}
						</ul>
					)}
				</div>
			</div>
		</div>
	);
};

export default AdminMediaPage;
