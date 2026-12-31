import { useEffect, useState } from 'react';
import {
	CalendarClock,
	ArrowDown,
	ArrowUp,
	ChevronDown,
	ChevronRight,
	Eye,
	EyeOff,
	FileText,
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
import { formatScheduled, toLocalInput } from '../utils/schedule';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { AdminPlaylist, AdminPlaylistArticle, playlistError, playlistService, PlaylistVideo } from '../services/playlistService';
import { widgetSigning } from '../utils/cloudinaryUpload';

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

const MODES: { key: Mode; label: string; icon: React.ReactNode }[] = [
	{ key: 'cloudinary', label: 'Cloudinary link', icon: <Link2 className='w-4 h-4' /> },
	{ key: 'upload', label: 'Upload a file', icon: <Upload className='w-4 h-4' /> },
	{ key: 'youtube', label: 'YouTube link', icon: <Youtube className='w-4 h-4' /> },
];

/** What the API needs for a video's source */
const sourceFields = (mode: Mode, link: string) =>
	mode === 'youtube' ? { link: link.trim() } : { video_url: link.trim(), uploaded: mode === 'upload' };

/** Where a video comes from: a YouTube link, a Cloudinary address, or a new upload */
const VideoSourceInput = ({
	mode,
	setMode,
	link,
	setLink,
	onTitleHint,
}: {
	mode: Mode;
	setMode: (m: Mode) => void;
	link: string;
	setLink: (l: string) => void;
	/** A title worked out from the file name, for the caller to use if the title is untouched */
	onTitleHint: (title: string) => void;
}) => {
	const { showToast } = useToast();
	const [uploading, setUploading] = useState(false);

	useEffect(loadUploadWidget, []);

	const setSource = (value: string) => {
		setLink(value);
		if (mode !== 'youtube' && value.includes('res.cloudinary.com')) onTitleHint(titleFromUrl(value.trim()));
	};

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
						if (name) onTitleHint(titleFromFilename(name));
					} else if (result?.event === 'close') {
						setUploading(false);
					}
				}
			)
			.open();
	};

	return (
		<>
			<div className='flex flex-wrap gap-2 mb-3'>
				{MODES.map((m) => (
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
		</>
	);
};

/** A link students see as a button under the video, e.g. to the article it goes with */
/** A video set to appear later: its publish time is still ahead */
const isScheduled = (v: PlaylistVideo) => !!v.publish_at && new Date(v.publish_at).getTime() > Date.now();

/** When students first see the video ("" = right away), in the admin's time zone */
const PublishAtField = ({ value, setValue }: { value: string; setValue: (v: string) => void }) => (
	<div className='flex flex-wrap items-center gap-2 text-sm'>
		<CalendarClock className='w-4 h-4 text-gray-500' />
		<span className='text-gray-700'>Show to students</span>
		<input
			type='datetime-local'
			value={value}
			onChange={(e) => setValue(e.target.value)}
			aria-label='Show to students at'
			className='px-2 py-1 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-red-500 focus:border-transparent'
		/>
		{value ? (
			<button type='button' onClick={() => setValue('')} className='text-secondary-600 hover:underline'>
				Show now instead
			</button>
		) : (
			<span className='text-gray-500'>now (or pick a date and time)</span>
		)}
	</div>
);

/** A datetime-local value as the API's time (null: now) */
const publishAtValue = (local: string) => (local ? new Date(local).toISOString() : null);

const LinkFields = ({
	url,
	setUrl,
	label,
	setLabel,
}: {
	url: string;
	setUrl: (v: string) => void;
	label: string;
	setLabel: (v: string) => void;
}) => (
	<div className='grid gap-3 sm:grid-cols-[2fr_1fr]'>
		<input
			type='url'
			value={url}
			onChange={(e) => setUrl(e.target.value)}
			placeholder='Link (optional), e.g. https://www.jingwufoundation.com/articles/…'
			aria-label='Link'
			className={inputClass}
		/>
		<input
			value={label}
			onChange={(e) => setLabel(e.target.value)}
			placeholder='Button text: Read more'
			aria-label='Link button text'
			maxLength={80}
			className={inputClass}
		/>
	</div>
);

const validLink = (url: string) => !url.trim() || /^https?:\/\/[^\s/]+\S*$/i.test(url.trim());

/** Add a video to the end of a playlist */
const AddVideo = ({ playlistId, onAdded }: { playlistId: number; onAdded: (v: PlaylistVideo) => void }) => {
	const { showToast } = useToast();
	const [mode, setMode] = useState<Mode>('cloudinary');
	const [link, setLink] = useState('');
	const [title, setTitle] = useState('');
	const [titleTouched, setTitleTouched] = useState(false);
	const [description, setDescription] = useState('');
	const [linkUrl, setLinkUrl] = useState('');
	const [linkLabel, setLinkLabel] = useState('');
	const [publishAt, setPublishAt] = useState('');
	const [saving, setSaving] = useState(false);

	const save = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!link.trim() || !title.trim()) return;
		if (!validLink(linkUrl)) {
			showToast('The link must be a full web address starting with https://', 'error');
			return;
		}
		setSaving(true);
		try {
			const video = await playlistService.addVideo(playlistId, {
				...sourceFields(mode, link),
				title: title.trim(),
				description: description.trim() || undefined,
				link_url: linkUrl.trim() || undefined,
				link_label: linkLabel.trim() || undefined,
				publish_at: publishAtValue(publishAt),
			});
			onAdded(video);
			setPublishAt('');
			setLinkUrl('');
			setLinkLabel('');
			setLink('');
			setTitle('');
			setTitleTouched(false);
			setDescription('');
			showToast(isScheduled(video) ? `Video added: students see it ${formatScheduled(video.publish_at!)}` : 'Video added', 'success');
		} catch (err) {
			showToast(playlistError(err, 'Could not add the video.'), 'error');
		} finally {
			setSaving(false);
		}
	};

	return (
		<form onSubmit={save} className='mt-4 rounded-lg border border-dashed border-gray-300 p-4 bg-gray-50'>
			<p className='m-0 mb-3 font-medium text-gray-900'>Add a video</p>
			<VideoSourceInput
				mode={mode}
				setMode={setMode}
				link={link}
				setLink={setLink}
				onTitleHint={(t) => !titleTouched && setTitle(t)}
			/>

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
			<div className='mt-3'>
				<LinkFields url={linkUrl} setUrl={setLinkUrl} label={linkLabel} setLabel={setLinkLabel} />
			</div>
			<div className='mt-3'>
				<PublishAtField value={publishAt} setValue={setPublishAt} />
			</div>
			<button
				type='submit'
				disabled={saving || !link.trim() || !title.trim()}
				className='mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-50'
			>
				{saving ? <Loader2 className='w-4 h-4 animate-spin' /> : <Plus className='w-4 h-4' />}
				{saving && mode !== 'youtube' ? 'Saving a private copy…' : 'Add to playlist'}
			</button>
			{mode !== 'youtube' && <PrivacyNote mode={mode} />}
		</form>
	);
};

const PrivacyNote = ({ mode }: { mode: Mode }) => (
	<p className='mt-2 mb-0 text-xs text-gray-500'>
		Students play a private copy through links that expire, so the video can't be opened outside the dashboard.{' '}
		{mode === 'upload'
			? 'An upload is moved into private storage.'
			: 'The address you paste is removed once its private copy is saved, unless the site uses it elsewhere (for example in an article).'}
	</p>
);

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

/** Edit everything about one video: title, description, the video itself, its playlist and its thumbnail */
const VideoEditor = ({
	video,
	playlists,
	onSaved,
	onClose,
}: {
	video: PlaylistVideo;
	playlists: { id: number; title: string }[];
	onSaved: (v: PlaylistVideo) => void;
	onClose: () => void;
}) => {
	const { showToast } = useToast();
	const [title, setTitle] = useState(video.title);
	const [description, setDescription] = useState(video.description ?? '');
	const [playlistId, setPlaylistId] = useState(video.playlist_id);
	const [linkUrl, setLinkUrl] = useState(video.link_url ?? '');
	const [linkLabel, setLinkLabel] = useState(video.link_label ?? '');
	const startPublishAt = isScheduled(video) ? toLocalInput(new Date(video.publish_at!)) : '';
	const [publishAt, setPublishAt] = useState(startPublishAt);
	const [replacing, setReplacing] = useState(false);
	const [mode, setMode] = useState<Mode>(video.source === 'youtube' ? 'youtube' : 'cloudinary');
	const [link, setLink] = useState('');
	const [saving, setSaving] = useState(false);

	const newSource = replacing && link.trim() !== '';
	const dirty =
		title.trim() !== video.title ||
		description.trim() !== (video.description ?? '') ||
		playlistId !== video.playlist_id ||
		linkUrl.trim() !== (video.link_url ?? '') ||
		linkLabel.trim() !== (video.link_label ?? '') ||
		publishAt !== startPublishAt ||
		newSource;

	const save = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!title.trim()) {
			showToast('Give the video a title.', 'error');
			return;
		}
		if (!validLink(linkUrl)) {
			showToast('The link must be a full web address starting with https://', 'error');
			return;
		}
		setSaving(true);
		try {
			const updated = await playlistService.updateVideo(video.id, {
				title: title.trim(),
				description: description.trim(),
				link_url: linkUrl.trim(),
				link_label: linkLabel.trim(),
				...(publishAt !== startPublishAt ? { publish_at: publishAtValue(publishAt) } : {}),
				...(playlistId !== video.playlist_id ? { playlist_id: playlistId } : {}),
				...(newSource ? sourceFields(mode, link) : {}),
			});
			onSaved(updated);
			const to = playlists.find((p) => p.id === updated.playlist_id);
			showToast(updated.playlist_id !== video.playlist_id && to ? `Video moved to "${to.title}"` : 'Video saved', 'success');
			onClose();
		} catch (err) {
			showToast(playlistError(err, 'Could not save the video.'), 'error');
		} finally {
			setSaving(false);
		}
	};

	const current =
		video.source === 'youtube'
			? `YouTube: https://www.youtube.com/watch?v=${video.youtube_id}`
			: `Uploaded: ${video.video_url?.split('/').pop() ?? 'private copy'}`;

	return (
		<div className='basis-full min-w-0 w-full mt-1 rounded-lg border border-primary-200 bg-primary-50/40 p-3 space-y-3'>
			<form onSubmit={save} className='space-y-3'>
				<div className='grid gap-3 md:grid-cols-2'>
					<label className='block'>
						<span className='block text-sm font-medium text-gray-700 mb-1'>Title</span>
						<input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus className={inputClass} />
					</label>
					<label className='block'>
						<span className='block text-sm font-medium text-gray-700 mb-1'>Playlist</span>
						<select
							value={playlistId}
							onChange={(e) => setPlaylistId(Number(e.target.value))}
							className={`${inputClass} bg-white`}
						>
							{playlists.map((p) => (
								<option key={p.id} value={p.id}>
									{p.title}
								</option>
							))}
						</select>
					</label>
				</div>
				<label className='block'>
					<span className='block text-sm font-medium text-gray-700 mb-1'>Description</span>
					<textarea
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						rows={3}
						placeholder='Optional'
						className={inputClass}
					/>
				</label>
				<div>
					<span className='block text-sm font-medium text-gray-700 mb-1'>Link</span>
					<LinkFields url={linkUrl} setUrl={setLinkUrl} label={linkLabel} setLabel={setLinkLabel} />
					<p className='mt-1 mb-0 text-xs text-gray-500'>
						Shown as a button under the video, for example to the article it goes with. Addresses typed into the
						description are clickable too.
					</p>
				</div>

				<PublishAtField value={publishAt} setValue={setPublishAt} />

				<div>
					<span className='block text-sm font-medium text-gray-700 mb-1'>Video</span>
					<div className='flex flex-wrap items-center gap-2 text-sm text-gray-700 min-w-0'>
						<span className='break-all'>{current}</span>
						<button
							type='button'
							onClick={() => {
								setReplacing(!replacing);
								setLink('');
							}}
							className='px-2.5 py-1 rounded-md border border-gray-300 bg-white hover:bg-gray-50'
						>
							{replacing ? 'Keep this video' : 'Replace the video'}
						</button>
					</div>
					{replacing && (
						<div className='mt-3 rounded-lg border border-dashed border-gray-300 bg-white p-3'>
							<VideoSourceInput mode={mode} setMode={setMode} link={link} setLink={setLink} onTitleHint={() => {}} />
							{mode !== 'youtube' && <PrivacyNote mode={mode} />}
							<p className='mt-1 mb-0 text-xs text-gray-500'>
								The old video's private copy is deleted once the new one is saved, and the thumbnail goes back to 0:02.
							</p>
						</div>
					)}
				</div>

				<div className='flex flex-wrap gap-2'>
					<button
						type='submit'
						disabled={!dirty || saving}
						className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-40'
					>
						{saving && <Loader2 className='w-4 h-4 animate-spin' />}
						{saving && newSource && mode !== 'youtube' ? 'Saving a private copy…' : 'Save changes'}
					</button>
					<button
						type='button'
						onClick={onClose}
						className='px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
					>
						{dirty ? 'Cancel' : 'Close'}
					</button>
				</div>
			</form>

			{video.source === 'cloudinary' && !newSource && (
				<div>
					<span className='block text-sm font-medium text-gray-700 mb-1'>Thumbnail (saves as soon as you pick)</span>
					<ThumbnailPicker video={video} onSaved={onSaved} />
				</div>
			)}
		</div>
	);
};

/** One playlist: its settings, its videos in order, and adding more */
const PlaylistEditor = ({
	playlist,
	onChange,
	onDeleted,
	onFeatured,
	allPlaylists,
	onVideoMoved,
}: {
	playlist: AdminPlaylist;
	onChange: (p: AdminPlaylist) => void;
	onDeleted: () => void;
	onFeatured: (videoId: number | null) => void;
	allPlaylists: { id: number; title: string; course_id?: number | null }[];
	/** A video was saved into another playlist */
	onVideoMoved: (v: PlaylistVideo) => void;
}) => {
	const { showToast } = useToast();
	const [open, setOpen] = useState(playlist.videos.length === 0);
	const [title, setTitle] = useState(playlist.title);
	const [description, setDescription] = useState(playlist.description ?? '');
	const [freeCount, setFreeCount] = useState(String(playlist.free_count));
	// After the free videos: invite a friend to unlock, or a preview of the Series Pass
	const [invites, setInvites] = useState(!!playlist.invites_enabled);
	const [editingVideo, setEditingVideo] = useState<number | null>(null);
	const [busy, setBusy] = useState(false);
	const navigate = useNavigate();
	const [confirmSeries, setConfirmSeries] = useState(false);

	/** "Turn into a Series": a weekly playlist becomes an unpublished Series; then review its details */
	const makeSeries = async () => {
		setBusy(true);
		try {
			const made = await playlistService.makeSeries(playlist.id);
			showToast(`"${playlist.title}" is now an unpublished Series. Check its details, then publish it.`, 'success');
			navigate(`/app/admin?edit=${made.course_id}`);
		} catch (err) {
			showToast(playlistError(err, 'Could not turn the playlist into a Series.'), 'error');
			setBusy(false);
			setConfirmSeries(false);
		}
	};

	const dirty =
		title.trim() !== playlist.title ||
		description.trim() !== (playlist.description ?? '') ||
		Number(freeCount) !== playlist.free_count ||
		invites !== !!playlist.invites_enabled;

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
				invites_enabled: invites,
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

	const articles = playlist.articles ?? [];
	/** A video left the playlist: its articles now follow the video before it (or go to the start) */
	const articlesWithout = (videoId: number) => {
		const i = playlist.videos.findIndex((x) => x.id === videoId);
		const before = i > 0 ? playlist.videos[i - 1].id : null;
		return articles.map((a) => (a.after_video_id === videoId ? { ...a, after_video_id: before } : a));
	};

	/** Move an article one step: past the video before it (up) or after it (down) */
	const moveArticle = async (a: AdminPlaylistArticle, delta: -1 | 1) => {
		const i = a.after_video_id == null ? -1 : playlist.videos.findIndex((x) => x.id === a.after_video_id);
		const target = i + delta;
		if (target < -1 || target >= playlist.videos.length) return;
		const after = target === -1 ? null : playlist.videos[target].id;
		const next = articles.map((x) => (x.id === a.id ? { ...x, after_video_id: after } : x));
		onChange({ ...playlist, articles: next });
		try {
			await playlistService.placeArticle(playlist.id, a.id, after);
		} catch (err) {
			onChange(playlist);
			showToast(playlistError(err, 'Could not move the article.'), 'error');
		}
	};

	const unlinkArticle = async (a: AdminPlaylistArticle) => {
		if (!window.confirm(`Take "${a.title}" out of this playlist? The article itself is kept in Articles.`)) return;
		try {
			await playlistService.unlinkArticle(playlist.id, a.id);
			onChange({ ...playlist, articles: articles.filter((x) => x.id !== a.id) });
		} catch (err) {
			showToast(playlistError(err, 'Could not take the article out.'), 'error');
		}
	};

	/** The playlist's articles placed after a video (or at the start: null), as rows among its videos */
	const articleRows = (videoId: number | null) =>
		articles
			.filter((a) => a.after_video_id === videoId)
			.map((a) => {
				const at = videoId == null ? -1 : playlist.videos.findIndex((x) => x.id === videoId);
				return (
					<li
						key={`a${a.id}`}
						className='flex flex-wrap items-center gap-3 min-w-0 rounded-lg border border-secondary-200 bg-secondary-50/40 p-2'
					>
						<span className='w-6' />
						<span className='w-28 aspect-video rounded flex items-center justify-center bg-white border border-secondary-100'>
							<FileText className='w-6 h-6 text-secondary-600' />
						</span>
						<div className='flex-1 min-w-[10rem]'>
							<p className='m-0 font-medium text-gray-900'>{a.title}</p>
							<p className='m-0 mt-0.5 text-xs text-gray-500'>
								Article · {a.status === 'published' ? 'Published' : 'Draft (students see it once published)'}
								{a.visibility === 'series_pass' && ' · Series Pass members'}
								{' · '}
								<Link to='/app/admin/blog' className='text-primary-700 hover:underline'>
									Edit in Articles
								</Link>
							</p>
						</div>
						<div className='flex'>
							<button
								type='button'
								onClick={() => moveArticle(a, -1)}
								disabled={at === -1}
								aria-label='Move up'
								className='p-2 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-30'
							>
								<ArrowUp className='w-4 h-4' />
							</button>
							<button
								type='button'
								onClick={() => moveArticle(a, 1)}
								disabled={at === playlist.videos.length - 1}
								aria-label='Move down'
								className='p-2 rounded text-gray-600 hover:bg-gray-100 disabled:opacity-30'
							>
								<ArrowDown className='w-4 h-4' />
							</button>
							<button
								type='button'
								onClick={() => unlinkArticle(a)}
								aria-label='Take out of the playlist'
								title='Take out of the playlist (the article is kept)'
								className='p-2 rounded text-red-600 hover:bg-red-50'
							>
								<Trash2 className='w-4 h-4' />
							</button>
						</div>
					</li>
				);
			});

	const removeVideo = async (v: PlaylistVideo) => {
		const note = v.source === 'cloudinary' ? ' Its private copy is deleted too.' : '';
		if (!window.confirm(`Remove "${v.title}" from this playlist?${note}`)) return;
		try {
			await playlistService.removeVideo(v.id);
			onChange({ ...playlist, videos: playlist.videos.filter((x) => x.id !== v.id), articles: articlesWithout(v.id) });
		} catch (err) {
			showToast(playlistError(err, 'Could not remove the video.'), 'error');
		}
	};

	const videoSaved = (updated: PlaylistVideo) => {
		if (updated.playlist_id !== playlist.id) {
			onChange({ ...playlist, articles: articlesWithout(updated.id) });
			onVideoMoved(updated);
		}
		else onChange({ ...playlist, videos: playlist.videos.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)) });
	};

	const published = playlist.status === 'published';
	// Its videos come from a Series: changed there, not here
	const fromSeries = playlist.course_id != null;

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
					{playlist.videos.length} {playlist.videos.length === 1 ? 'video' : 'videos'}
					{articles.length > 0 && ` · ${articles.length} ${articles.length === 1 ? 'article' : 'articles'}`} ·{' '}
					{playlist.free_count} free ·{' '}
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
				{fromSeries ? (
					playlist.series_title && <span className='text-sm text-gray-600'>Series: {playlist.series_title}</span>
				) : (
					<button
						type='button'
						onClick={() => setConfirmSeries(true)}
						disabled={busy || playlist.videos.length === 0}
						title={playlist.videos.length === 0 ? 'Add a video first' : undefined}
						className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary-300 text-sm text-primary-800 hover:bg-primary-50 disabled:opacity-50'
					>
						Turn into a Series
					</button>
				)}
				<ConfirmDialog
					isOpen={confirmSeries}
					title='Turn this playlist into a Series?'
					message={`A new Series, "${playlist.title}", is made from its ${playlist.videos.length} ${playlist.videos.length === 1 ? 'video' : 'videos'}, unpublished and marked Now teaching. The playlist stays as it is for students and from then on shows the Series' videos: add next week's video as a lesson of the Series, with its "Opens to students" date. You'll check the Series' details (description, level, image) before publishing it.`}
					confirmText={busy ? 'Making the Series…' : 'Turn into a Series'}
					cancelText='Not now'
					variant='info'
					onConfirm={makeSeries}
					onCancel={() => setConfirmSeries(false)}
				/>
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
					<div className='grid gap-3 md:grid-cols-[1fr_1fr_8rem_15rem_auto] items-end'>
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
						<label className='block'>
							<span className='block text-sm font-medium text-gray-700 mb-1'>After the free videos</span>
							<select
								value={invites ? 'invites' : 'pass'}
								onChange={(e) => setInvites(e.target.value === 'invites')}
								className={`${inputClass} bg-white`}
							>
								<option value='pass'>Series Pass preview</option>
								<option value='invites'>Invite to unlock</option>
							</select>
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
						student.{' '}
						{playlist.invites_enabled
							? 'The rest unlock when the student invites a friend who signs up and confirms their email (or with the Series Pass).'
							: "The playlist is a preview: the rest open with the Series Pass. Students who already unlocked it by invitation keep it."}
					</p>

					{fromSeries && (
						<p className='mt-4 mb-0 rounded-lg border border-secondary-200 bg-secondary-50 px-3 py-2 text-sm text-gray-800'>
							<ListVideo className='inline w-4 h-4 mr-1.5 -mt-0.5 text-secondary-600' />
							These are the videos of the Series <span className='font-semibold'>{playlist.series_title}</span>, in
							its order. Add, edit and arrange them in the Series (
							<Link to='/app/admin' className='text-primary-700 hover:underline'>
								Courses
							</Link>
							); this playlist follows. Only the Series Pass opens the Series itself.
						</p>
					)}

					<ol className='mt-5 space-y-2 list-none p-0'>
						{articleRows(null)}
						{playlist.videos.map((v, i) => {
							const free = i < playlist.free_count;
							return (
								<li key={v.id} className='flex flex-wrap items-center gap-3 min-w-0 rounded-lg border border-gray-200 p-2'>
									<span className='w-6 text-center text-sm font-semibold text-gray-500'>{i + 1}</span>
									<img src={v.thumbnail_url} alt='' className='w-28 aspect-video object-cover rounded bg-gray-200' />
									<div className='flex-1 min-w-[10rem]'>
										<p className='m-0 font-medium text-gray-900'>{v.title}</p>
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
										{isScheduled(v) && (
											<p className='m-0 mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 text-xs'>
												<CalendarClock className='w-3 h-3' /> Students see it {formatScheduled(v.publish_at!)}
											</p>
										)}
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
									{!fromSeries && (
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
											<button
												type='button'
												onClick={() => setEditingVideo(editingVideo === v.id ? null : v.id)}
												aria-label='Edit video'
												aria-expanded={editingVideo === v.id}
												title='Edit title, description, video, playlist and thumbnail'
												className={`p-2 rounded hover:bg-gray-100 ${editingVideo === v.id ? 'text-primary-700 bg-primary-50' : 'text-gray-600'}`}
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
									)}
									{editingVideo === v.id && (
										<VideoEditor
											video={v}
											// Videos can't be moved into a Series playlist: it follows its Series
											playlists={allPlaylists.filter((x) => x.course_id == null)}
											onSaved={videoSaved}
											onClose={() => setEditingVideo(null)}
										/>
									)}
								</li>
							);
						}).flatMap((row, i) => [row, ...articleRows(playlist.videos[i].id)])}
					</ol>

					{!fromSeries && (
						<AddVideo
							playlistId={playlist.id}
							onAdded={(v) => onChange({ ...playlist, videos: [...playlist.videos, v] })}
						/>
					)}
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
								allPlaylists={playlists}
								onVideoMoved={(moved) =>
									setPlaylists((list) =>
										(list ?? []).map((x) =>
											x.id === p.id
												? { ...x, videos: x.videos.filter((v) => v.id !== moved.id) }
												: x.id === moved.playlist_id
													? { ...x, videos: [...x.videos, moved] }
													: x
										)
									)
								}
							/>
						))}
					</div>
				)}
			</div>
		</div>
	);
};

export default AdminPlaylistsPage;
