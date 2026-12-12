import { useEffect, useState } from 'react';
import {
	ArrowDown,
	ArrowUp,
	ChevronDown,
	ChevronRight,
	Eye,
	EyeOff,
	ImageIcon,
	Link2,
	ListVideo,
	Loader2,
	Lock,
	Pencil,
	Plus,
	Star,
	Trash2,
	Upload,
	Youtube,
} from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { AdminPlaylist, playlistError, playlistService, PlaylistVideo } from '../services/playlistService';

const inputClass =
	'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500';

// The Cloudinary upload widget (the same one the media page and lesson editor use)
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

/** "full_form-take2" -> "Full form take2" */
const titleFromFilename = (name: string) => {
	const words = name.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
};

/** A Cloudinary address pasted in: a starting title from its file name */
const titleFromUrl = (url: string) => {
	const file = url.split('/').pop()?.replace(/\.[a-z0-9]+$/i, '').replace(/_[a-z0-9]{6}$/i, '') ?? '';
	return titleFromFilename(file);
};

type Mode = 'youtube' | 'cloudinary' | 'upload';

/** Add a video to the end of a playlist: a YouTube link, a Cloudinary address, or a new upload */
const AddVideo = ({ playlistId, onAdded }: { playlistId: number; onAdded: (v: PlaylistVideo) => void }) => {
	const { showToast } = useToast();
	const [mode, setMode] = useState<Mode>('cloudinary');
	const [link, setLink] = useState('');
	const [title, setTitle] = useState('');
	const [titleTouched, setTitleTouched] = useState(false);
	const [description, setDescription] = useState('');
	const [uploading, setUploading] = useState(false);
	const [saving, setSaving] = useState(false);

	useEffect(loadUploadWidget, []);

	const setSource = (value: string) => {
		setLink(value);
		if (!titleTouched && mode !== 'youtube' && value.includes('res.cloudinary.com')) setTitle(titleFromUrl(value.trim()));
	};

	const upload = () => {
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
					folder: 'playlists',
					sources: ['local'],
					multiple: false,
					resourceType: 'video',
					clientAllowedFormats: ['mp4', 'mov', 'm4v', 'webm', 'avi', 'mkv'],
					maxFileSize: 2000000000,
				},
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
				(error: any, result: any) => {
					if (error) {
						setUploading(false);
						showToast(error.statusText || error.message || 'The upload failed.', 'error');
					} else if (result?.event === 'success') {
						setUploading(false);
						setLink(result.info.secure_url);
						const name = result.info.original_filename || '';
						if (!titleTouched && name) setTitle(titleFromFilename(name));
					} else if (result?.event === 'close') {
						setUploading(false);
					}
				}
			)
			.open();
	};

	const save = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!link.trim() || !title.trim()) return;
		setSaving(true);
		try {
			const video = await playlistService.addVideo(playlistId, {
				...(mode === 'youtube' ? { link: link.trim() } : { video_url: link.trim(), uploaded: mode === 'upload' }),
				title: title.trim(),
				description: description.trim() || undefined,
			});
			onAdded(video);
			setLink('');
			setTitle('');
			setTitleTouched(false);
			setDescription('');
			showToast('Video added', 'success');
		} catch (err) {
			showToast(playlistError(err, 'Could not add the video.'), 'error');
		} finally {
			setSaving(false);
		}
	};

	const modes: { key: Mode; label: string; icon: React.ReactNode }[] = [
		{ key: 'cloudinary', label: 'Cloudinary link', icon: <Link2 className='w-4 h-4' /> },
		{ key: 'upload', label: 'Upload a file', icon: <Upload className='w-4 h-4' /> },
		{ key: 'youtube', label: 'YouTube link', icon: <Youtube className='w-4 h-4' /> },
	];

	return (
		<form onSubmit={save} className='mt-4 rounded-lg border border-dashed border-gray-300 p-4 bg-gray-50'>
			<p className='m-0 mb-3 font-medium text-gray-900'>Add a video</p>
			<div className='flex flex-wrap gap-2 mb-3'>
				{modes.map((m) => (
					<button
						key={m.key}
						type='button'
						onClick={() => {
							setMode(m.key);
							setLink('');
						}}
						className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm ${
							mode === m.key ? 'bg-primary-600 border-primary-600 text-white' : 'bg-white border-gray-300 text-gray-700'
						}`}
					>
						{m.icon}
						{m.label}
					</button>
				))}
			</div>

			{mode === 'upload' ? (
				<div className='flex flex-wrap items-center gap-3'>
					<button
						type='button'
						onClick={upload}
						disabled={uploading}
						className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-800 hover:bg-gray-100 disabled:opacity-60'
					>
						{uploading ? <Loader2 className='w-4 h-4 animate-spin' /> : <Upload className='w-4 h-4' />}
						{uploading ? 'Uploading…' : link ? 'Choose a different file' : 'Choose a video file'}
					</button>
					{link && <span className='text-sm text-green-700'>Uploaded</span>}
				</div>
			) : (
				<input
					value={link}
					onChange={(e) => setSource(e.target.value)}
					placeholder={
						mode === 'youtube'
							? 'https://www.youtube.com/watch?v=…'
							: 'https://res.cloudinary.com/…/video/upload/…/MyVideo.mp4'
					}
					aria-label={mode === 'youtube' ? 'YouTube link' : 'Cloudinary video address'}
					className={inputClass}
				/>
			)}

			<div className='grid gap-3 sm:grid-cols-2 mt-3'>
				<input
					value={title}
					onChange={(e) => {
						setTitle(e.target.value);
						setTitleTouched(true);
					}}
					placeholder='Title'
					aria-label='Video title'
					className={inputClass}
				/>
				<input
					value={description}
					onChange={(e) => setDescription(e.target.value)}
					placeholder='Description (optional)'
					aria-label='Video description'
					className={inputClass}
				/>
			</div>
			<button
				type='submit'
				disabled={saving || !link.trim() || !title.trim()}
				className='mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-50'
			>
				{saving ? <Loader2 className='w-4 h-4 animate-spin' /> : <Plus className='w-4 h-4' />}
				{saving && mode !== 'youtube' ? 'Saving a private copy…' : 'Add to playlist'}
			</button>
			{mode !== 'youtube' && (
				<p className='mt-2 mb-0 text-xs text-gray-500'>
					Students play a private copy through links that expire, so the video can't be opened outside the
					dashboard. {mode === 'upload' ? 'An upload is moved into private storage.' : 'The address you paste stays as it is (for example in an article).'}
				</p>
			)}
		</form>
	);
};

/** "75" -> "1:15" */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Pick the moment of an uploaded video its thumbnail (and the player's still) comes from */
const ThumbnailPicker = ({ video, onSaved }: { video: PlaylistVideo; onSaved: (v: PlaylistVideo) => void }) => {
	const { showToast } = useToast();
	const current = Number(video.thumb_offset ?? 2);
	const [custom, setCustom] = useState(String(current));
	const [saving, setSaving] = useState<number | null>(null);

	const choose = async (at: number) => {
		if (!Number.isFinite(at) || at < 0) {
			showToast('Enter the number of seconds into the video, for example 2.', 'error');
			return;
		}
		setSaving(at);
		try {
			onSaved(await playlistService.updateVideo(video.id, { thumb_offset: at }));
			setCustom(String(at));
			showToast('Thumbnail changed', 'success');
		} catch (err) {
			showToast(playlistError(err, 'Could not change the thumbnail.'), 'error');
		} finally {
			setSaving(null);
		}
	};

	return (
		<div className='basis-full min-w-0 w-full mt-1 rounded-lg bg-gray-50 border border-gray-200 p-3'>
			<p className='m-0 mb-2 text-sm text-gray-700'>
				Pick the frame students see before the video plays. 0:02 is usually your title card.
			</p>
			<div className='flex gap-2 overflow-x-auto pb-1'>
				{(video.still_choices ?? []).map((c) => {
					const selected = c.at === current;
					return (
						<button
							key={c.at}
							type='button'
							onClick={() => choose(c.at)}
							disabled={saving !== null}
							aria-pressed={selected}
							className={`shrink-0 w-32 text-left rounded-md overflow-hidden border-2 bg-white ${
								selected ? 'border-primary-600' : 'border-transparent hover:border-gray-300'
							}`}
						>
							<img src={c.url} alt='' loading='lazy' className='w-full aspect-video object-cover bg-gray-200' />
							<span className='flex items-center justify-between px-1.5 py-0.5 text-xs text-gray-700'>
								{clock(c.at)}
								{saving === c.at ? <Loader2 className='w-3 h-3 animate-spin' /> : selected && <Star className='w-3 h-3 text-primary-600' fill='currentColor' />}
							</span>
						</button>
					);
				})}
			</div>
			<div className='mt-2 flex flex-wrap items-center gap-2 text-sm'>
				<label htmlFor={`thumb-${video.id}`} className='text-gray-700'>
					Or seconds into the video:
				</label>
				<input
					id={`thumb-${video.id}`}
					type='number'
					min={0}
					step={0.5}
					value={custom}
					onChange={(e) => setCustom(e.target.value)}
					className='w-24 px-2 py-1 border border-gray-300 rounded-md'
				/>
				<button
					type='button'
					onClick={() => choose(Number(custom))}
					disabled={saving !== null || custom === '' || Number(custom) === current}
					className='px-3 py-1 rounded-md bg-primary-600 text-white disabled:opacity-40'
				>
					Use this moment
				</button>
			</div>
		</div>
	);
};

/** One playlist: its settings, its videos in order, and adding more */
const PlaylistEditor = ({
	playlist,
	onChange,
	onDeleted,
	onFeatured,
}: {
	playlist: AdminPlaylist;
	onChange: (p: AdminPlaylist) => void;
	onDeleted: () => void;
	onFeatured: (videoId: number | null) => void;
}) => {
	const { showToast } = useToast();
	const [open, setOpen] = useState(playlist.videos.length === 0);
	const [title, setTitle] = useState(playlist.title);
	const [description, setDescription] = useState(playlist.description ?? '');
	const [freeCount, setFreeCount] = useState(String(playlist.free_count));
	const [editingVideo, setEditingVideo] = useState<number | null>(null);
	const [pickingThumb, setPickingThumb] = useState<number | null>(null);
	const [videoTitle, setVideoTitle] = useState('');
	const [busy, setBusy] = useState(false);

	const dirty =
		title.trim() !== playlist.title ||
		description.trim() !== (playlist.description ?? '') ||
		Number(freeCount) !== playlist.free_count;

	const saveSettings = async () => {
		const free = Number(freeCount);
		if (!title.trim() || !Number.isInteger(free) || free < 0) {
			showToast('Give the playlist a title and a free-video count of 0 or more.', 'error');
			return;
		}
		setBusy(true);
		try {
			const updated = await playlistService.update(playlist.id, {
				title: title.trim(),
				description: description.trim(),
				free_count: free,
			});
			onChange({ ...playlist, ...updated, videos: playlist.videos });
			showToast('Playlist saved', 'success');
		} catch (err) {
			showToast(playlistError(err, 'Could not save the playlist.'), 'error');
		} finally {
			setBusy(false);
		}
	};

	const togglePublished = async () => {
		const status = playlist.status === 'published' ? 'draft' : 'published';
		if (status === 'published' && playlist.videos.length === 0) {
			showToast('Add a video before publishing.', 'error');
			return;
		}
		try {
			const updated = await playlistService.update(playlist.id, { status });
			onChange({ ...playlist, ...updated, videos: playlist.videos });
			showToast(status === 'published' ? 'Published to student dashboards' : 'Unpublished', 'success');
		} catch (err) {
			showToast(playlistError(err, 'Could not change the status.'), 'error');
		}
	};

	const remove = async () => {
		if (!window.confirm(`Delete "${playlist.title}" and its ${playlist.videos.length} videos? Their private copies and unlocks are deleted too.`)) return;
		try {
			await playlistService.remove(playlist.id);
			onDeleted();
			showToast('Playlist deleted', 'success');
		} catch (err) {
			showToast(playlistError(err, 'Could not delete the playlist.'), 'error');
		}
	};

	const move = async (index: number, delta: number) => {
		const videos = [...playlist.videos];
		const target = index + delta;
		if (target < 0 || target >= videos.length) return;
		[videos[index], videos[target]] = [videos[target], videos[index]];
		onChange({ ...playlist, videos });
		try {
			await playlistService.reorder(playlist.id, videos.map((v) => v.id));
		} catch (err) {
			onChange(playlist);
			showToast(playlistError(err, 'Could not reorder.'), 'error');
		}
	};

	const removeVideo = async (v: PlaylistVideo) => {
		const note = v.source === 'cloudinary' ? ' Its private copy is deleted too.' : '';
		if (!window.confirm(`Remove "${v.title}" from this playlist?${note}`)) return;
		try {
			await playlistService.removeVideo(v.id);
			onChange({ ...playlist, videos: playlist.videos.filter((x) => x.id !== v.id) });
		} catch (err) {
			showToast(playlistError(err, 'Could not remove the video.'), 'error');
		}
	};

	const saveVideoTitle = async (v: PlaylistVideo) => {
		if (!videoTitle.trim()) return;
		try {
			const updated = await playlistService.updateVideo(v.id, { title: videoTitle.trim() });
			onChange({ ...playlist, videos: playlist.videos.map((x) => (x.id === v.id ? { ...x, ...updated } : x)) });
			setEditingVideo(null);
		} catch (err) {
			showToast(playlistError(err, 'Could not rename the video.'), 'error');
		}
	};

	const published = playlist.status === 'published';

	return (
		<div className='bg-white rounded-lg shadow-sm'>
			<div className='flex flex-wrap items-center gap-3 p-4'>
				<button
					type='button'
					onClick={() => setOpen(!open)}
					aria-expanded={open}
					className='flex items-center gap-2 flex-1 min-w-[12rem] text-left'
				>
					{open ? <ChevronDown className='w-5 h-5 text-gray-500' /> : <ChevronRight className='w-5 h-5 text-gray-500' />}
					<span className='font-semibold text-gray-900 text-lg'>{playlist.title}</span>
				</button>
				<span
					className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
						published ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700'
					}`}
				>
					{published ? 'Published' : 'Draft'}
				</span>
				<span className='text-sm text-gray-600'>
					{playlist.videos.length} {playlist.videos.length === 1 ? 'video' : 'videos'} · {playlist.free_count} free ·{' '}
					{playlist.unlock_count} {playlist.unlock_count === 1 ? 'unlock' : 'unlocks'}
				</span>
				<button
					type='button'
					onClick={togglePublished}
					className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 text-sm text-gray-700 hover:bg-gray-50'
				>
					{published ? <EyeOff className='w-4 h-4' /> : <Eye className='w-4 h-4' />}
					{published ? 'Unpublish' : 'Publish'}
				</button>
				<button
					type='button'
					onClick={remove}
					aria-label={`Delete ${playlist.title}`}
					className='p-2 rounded-lg text-red-600 hover:bg-red-50'
				>
					<Trash2 className='w-4 h-4' />
				</button>
			</div>

			{open && (
				<div className='border-t border-gray-100 p-4'>
					<div className='grid gap-3 md:grid-cols-[1fr_1fr_10rem_auto] items-end'>
						<label className='block'>
							<span className='block text-sm font-medium text-gray-700 mb-1'>Title</span>
							<input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
						</label>
						<label className='block'>
							<span className='block text-sm font-medium text-gray-700 mb-1'>Description</span>
							<input value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
						</label>
						<label className='block'>
							<span className='block text-sm font-medium text-gray-700 mb-1'>Free videos</span>
							<input
								type='number'
								min={0}
								value={freeCount}
								onChange={(e) => setFreeCount(e.target.value)}
								className={inputClass}
							/>
						</label>
						<button
							type='button'
							onClick={saveSettings}
							disabled={!dirty || busy}
							className='px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-40'
						>
							Save
						</button>
					</div>
					<p className='mt-2 mb-0 text-sm text-gray-500'>
						The first {playlist.free_count} {playlist.free_count === 1 ? 'video plays' : 'videos play'} for every
						student. The rest unlock when the student invites a friend who signs up and confirms their email.
					</p>

					<ol className='mt-5 space-y-2 list-none p-0'>
						{playlist.videos.map((v, i) => {
							const free = i < playlist.free_count;
							return (
								<li key={v.id} className='flex flex-wrap items-center gap-3 min-w-0 rounded-lg border border-gray-200 p-2'>
									<span className='w-6 text-center text-sm font-semibold text-gray-500'>{i + 1}</span>
									<img src={v.thumbnail_url} alt='' className='w-28 aspect-video object-cover rounded bg-gray-200' />
									<div className='flex-1 min-w-[10rem]'>
										{editingVideo === v.id ? (
											<div className='flex gap-2'>
												<input
													value={videoTitle}
													onChange={(e) => setVideoTitle(e.target.value)}
													onKeyDown={(e) => {
														if (e.key === 'Enter') saveVideoTitle(v);
														if (e.key === 'Escape') setEditingVideo(null);
													}}
													autoFocus
													aria-label='Video title'
													className={inputClass}
												/>
												<button
													type='button'
													onClick={() => saveVideoTitle(v)}
													className='px-3 py-1.5 rounded-lg bg-primary-600 text-white text-sm'
												>
													Save
												</button>
											</div>
										) : (
											<p className='m-0 font-medium text-gray-900'>{v.title}</p>
										)}
										<p className='m-0 mt-0.5 text-xs text-gray-500 flex items-center gap-1'>
											{free ? (
												'Free'
											) : (
												<>
													<Lock className='w-3 h-3' /> Unlocks with an invite
												</>
											)}
											{' · '}
											{v.source === 'youtube' ? 'YouTube' : 'Uploaded'}
										</p>
									</div>
									<button
										type='button'
										onClick={() => onFeatured(v.is_featured ? null : v.id)}
										aria-pressed={!!v.is_featured}
										title={v.is_featured ? 'Featured on the student dashboard' : 'Make this the featured video'}
										className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm border ${
											v.is_featured
												? 'bg-amber-50 border-amber-300 text-amber-800'
												: 'border-gray-200 text-gray-600 hover:bg-gray-50'
										}`}
									>
										<Star className='w-4 h-4' fill={v.is_featured ? 'currentColor' : 'none'} />
										{v.is_featured ? 'Featured' : 'Feature'}
									</button>
									<div className='flex'>
										<button
											type='button'
											onClick={() => move(i, -1)}
											disabled={i === 0}
											aria-label='Move up'
											className='p-2 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-30'
										>
											<ArrowUp className='w-4 h-4' />
										</button>
										<button
											type='button'
											onClick={() => move(i, 1)}
											disabled={i === playlist.videos.length - 1}
											aria-label='Move down'
											className='p-2 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-30'
										>
											<ArrowDown className='w-4 h-4' />
										</button>
										{v.source === 'cloudinary' && (
											<button
												type='button'
												onClick={() => setPickingThumb(pickingThumb === v.id ? null : v.id)}
												aria-label='Change thumbnail'
												aria-expanded={pickingThumb === v.id}
												title='Change thumbnail'
												className={`p-2 rounded hover:bg-gray-100 ${pickingThumb === v.id ? 'text-primary-700 bg-primary-50' : 'text-gray-600'}`}
											>
												<ImageIcon className='w-4 h-4' />
											</button>
										)}
										<button
											type='button'
											onClick={() => {
												setEditingVideo(v.id);
												setVideoTitle(v.title);
											}}
											aria-label='Rename'
											className='p-2 rounded text-gray-600 hover:bg-gray-100'
										>
											<Pencil className='w-4 h-4' />
										</button>
										<button
											type='button'
											onClick={() => removeVideo(v)}
											aria-label='Remove from playlist'
											className='p-2 rounded text-red-600 hover:bg-red-50'
										>
											<Trash2 className='w-4 h-4' />
										</button>
									</div>
									{pickingThumb === v.id && (
										<ThumbnailPicker
											video={v}
											onSaved={(updated) =>
												onChange({ ...playlist, videos: playlist.videos.map((x) => (x.id === v.id ? { ...x, ...updated } : x)) })
											}
										/>
									)}
								</li>
							);
						})}
					</ol>

					<AddVideo
						playlistId={playlist.id}
						onAdded={(v) => onChange({ ...playlist, videos: [...playlist.videos, v] })}
					/>
				</div>
			)}
		</div>
	);
};

/** /app/admin/playlists: video series for the student dashboard */
const AdminPlaylistsPage = () => {
	const { showToast } = useToast();
	const [playlists, setPlaylists] = useState<AdminPlaylist[] | null>(null);
	const [newTitle, setNewTitle] = useState('');
	const [creating, setCreating] = useState(false);

	useEffect(() => {
		playlistService
			.getAll()
			.then(setPlaylists)
			.catch((err) => {
				setPlaylists([]);
				showToast(playlistError(err, 'Could not load playlists.'), 'error');
			});
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const create = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!newTitle.trim()) return;
		setCreating(true);
		try {
			const p = await playlistService.create({ title: newTitle.trim(), free_count: 1 });
			setPlaylists((list) => [p, ...(list ?? [])]);
			setNewTitle('');
		} catch (err) {
			showToast(playlistError(err, 'Could not create the playlist.'), 'error');
		} finally {
			setCreating(false);
		}
	};

	const setFeatured = async (videoId: number | null) => {
		try {
			await playlistService.setFeatured(videoId);
			setPlaylists((list) =>
				(list ?? []).map((p) => ({ ...p, videos: p.videos.map((v) => ({ ...v, is_featured: v.id === videoId })) }))
			);
			showToast(videoId ? 'Featured on the student dashboard' : 'No featured video', 'success');
		} catch (err) {
			showToast(playlistError(err, 'Could not change the featured video.'), 'error');
		}
	};

	return (
		<div className='min-h-screen bg-gray-50'>
			<div className='max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
				<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
					<h1 className='text-2xl font-bold text-gray-900 flex items-center gap-2'>
						<ListVideo className='w-6 h-6' />
						Playlists
					</h1>
					<p className='text-gray-600'>
						Video series on the student dashboard. The featured video plays at the top; students unlock a series by
						inviting a friend.
					</p>
					<form onSubmit={create} className='mt-4 flex flex-wrap gap-2'>
						<input
							value={newTitle}
							onChange={(e) => setNewTitle(e.target.value)}
							placeholder='New playlist title, e.g. Internal Power Training'
							aria-label='New playlist title'
							className={`${inputClass} flex-1 min-w-[16rem]`}
						/>
						<button
							type='submit'
							disabled={creating || !newTitle.trim()}
							className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-50'
						>
							<Plus className='w-4 h-4' />
							Create playlist
						</button>
					</form>
				</div>

				{playlists === null ? (
					<div className='flex justify-center py-12'>
						<Loader2 className='w-8 h-8 animate-spin text-gray-400' />
					</div>
				) : playlists.length === 0 ? (
					<p className='text-center text-gray-500 py-12'>No playlists yet. Create one above.</p>
				) : (
					<div className='space-y-4'>
						{playlists.map((p) => (
							<PlaylistEditor
								key={p.id}
								playlist={p}
								onChange={(updated) => setPlaylists((list) => (list ?? []).map((x) => (x.id === p.id ? updated : x)))}
								onDeleted={() => setPlaylists((list) => (list ?? []).filter((x) => x.id !== p.id))}
								onFeatured={setFeatured}
							/>
						))}
					</div>
				)}
			</div>
		</div>
	);
};

export default AdminPlaylistsPage;
