import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Lock, Mail, Play, Share2, UserPlus, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import {
	playlistError,
	playlistService,
	PlaylistVideo,
	StudentPlaylist,
} from '../../services/playlistService';
import { cloudinaryPlayback, cloudinaryPoster, youtubeEmbedUrl } from '../../content/media';

/** The video in the big player: an upload plays in place; YouTube loads when pressed */
const Player = ({ video }: { video: PlaylistVideo }) => {
	const [started, setStarted] = useState(false);
	useEffect(() => setStarted(false), [video.id]);

	if (video.source === 'cloudinary' && video.video_url) {
		return (
			<video
				key={video.id}
				controls
				playsInline
				preload='metadata'
				poster={cloudinaryPoster(video.video_url).replace('w_640', 'w_1280')}
				className='w-full h-full bg-black'
			>
				<source src={cloudinaryPlayback(video.video_url)} type='video/mp4' />
			</video>
		);
	}
	if (video.youtube_id) {
		return started ? (
			<iframe
				src={youtubeEmbedUrl(video.youtube_id)}
				title={video.title}
				allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
				allowFullScreen
				className='w-full h-full border-0'
			/>
		) : (
			<button
				type='button'
				onClick={() => setStarted(true)}
				aria-label={`Play ${video.title}`}
				className='group relative w-full h-full'
			>
				<img src={video.thumbnail_url} alt='' className='w-full h-full object-cover' />
				<span className='absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors'>
					<span className='flex items-center justify-center w-16 h-16 rounded-full bg-white/90 text-gray-900 shadow-lg'>
						<Play className='w-7 h-7 ml-1' fill='currentColor' />
					</span>
				</span>
			</button>
		);
	}
	return null;
};

/** A locked video in the big player: its still, dimmed, with the way to unlock it */
const LockedPlayer = ({
	video,
	playlist,
	onInvite,
}: {
	video: PlaylistVideo;
	playlist: StudentPlaylist;
	onInvite: () => void;
}) => (
	<div className='relative w-full h-full'>
		<img src={video.thumbnail_url} alt='' className='w-full h-full object-cover blur-[2px] scale-105' />
		<div className='absolute inset-0 bg-gray-900/70 flex flex-col items-center justify-center text-center px-6'>
			<span className='flex items-center justify-center w-14 h-14 rounded-full bg-white/15 text-white mb-4'>
				<Lock className='w-6 h-6' />
			</span>
			<p className='m-0 text-white text-lg sm:text-xl font-semibold'>This video is locked</p>
			<p className='mt-2 mb-5 text-white/80 text-sm sm:text-base max-w-md'>
				Invite a friend to Jing Wu Pai E-Learning. When they join, the whole{' '}
				<span className='font-semibold text-white'>{playlist.title}</span> series unlocks for you both.
			</p>
			<button
				type='button'
				onClick={onInvite}
				className='inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white font-semibold'
			>
				<UserPlus className='w-5 h-5' />
				Invite a friend to unlock
			</button>
		</div>
	</div>
);

/** The invite window: the student's personal link, to copy or share */
const InviteModal = ({ playlist, onClose }: { playlist: StudentPlaylist; onClose: () => void }) => {
	const { showToast } = useToast();
	const [url, setUrl] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);
	const closeRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		closeRef.current?.focus();
		let cancelled = false;
		playlistService
			.getInvite(playlist.id)
			.then((r) => !cancelled && setUrl(r.url))
			.catch((err) => {
				if (cancelled) return;
				showToast(playlistError(err, 'Could not create your invite link.'), 'error');
				onClose();
			});
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
		window.addEventListener('keydown', onKey);
		return () => {
			cancelled = true;
			window.removeEventListener('keydown', onKey);
		};
	}, [playlist.id, onClose, showToast]);

	const message = `Join me on Jing Wu Pai E-Learning: sign up free and we both unlock the ${playlist.title} video series.`;

	const copy = async () => {
		if (!url) return;
		try {
			await navigator.clipboard.writeText(url);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			showToast('Copy failed. Select the link and copy it instead.', 'error');
		}
	};

	const share = async () => {
		if (!url) return;
		try {
			await navigator.share({ title: playlist.title, text: message, url });
		} catch {
			/* closed the share sheet */
		}
	};

	return (
		<motion.div
			role='dialog'
			aria-modal='true'
			aria-labelledby='invite-title'
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4'
			onClick={onClose}
		>
			<motion.div
				initial={{ scale: 0.95, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				className='relative w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 sm:p-8'
				onClick={(e) => e.stopPropagation()}
			>
				<button
					ref={closeRef}
					type='button'
					onClick={onClose}
					aria-label='Close'
					className='absolute top-3 right-3 p-2 rounded-full text-gray-500 hover:bg-gray-100'
				>
					<X className='w-5 h-5' />
				</button>
				<span className='flex items-center justify-center w-12 h-12 rounded-full bg-secondary-100 text-secondary-600 mb-4'>
					<UserPlus className='w-6 h-6' />
				</span>
				<h2 id='invite-title' className='text-2xl font-bold text-gray-900 pr-8'>
					Unlock {playlist.title}
				</h2>
				<p className='mt-2 text-gray-600'>
					Send this link to a friend. When they create a free account and confirm their email, all{' '}
					{playlist.videos.length} videos unlock for both of you.
				</p>

				<label htmlFor='invite-link' className='block mt-6 mb-1.5 text-sm font-medium text-gray-700'>
					Your invite link
				</label>
				<div className='flex gap-2'>
					<input
						id='invite-link'
						readOnly
						value={url ?? 'Creating your link…'}
						onFocus={(e) => e.target.select()}
						className='flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm text-gray-800'
					/>
					<button
						type='button'
						onClick={copy}
						disabled={!url}
						className='inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-50'
					>
						{copied ? <Check className='w-4 h-4' /> : <Copy className='w-4 h-4' />}
						{copied ? 'Copied' : 'Copy'}
					</button>
				</div>

				<div className='flex flex-wrap gap-2 mt-4'>
					{'share' in navigator && (
						<button
							type='button'
							onClick={share}
							disabled={!url}
							className='inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 disabled:opacity-50'
						>
							<Share2 className='w-4 h-4' />
							Share
						</button>
					)}
					<a
						href={url ? `mailto:?subject=${encodeURIComponent(`Unlock ${playlist.title} with me`)}&body=${encodeURIComponent(`${message}\n\n${url}`)}` : undefined}
						aria-disabled={!url}
						className='inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50'
					>
						<Mail className='w-4 h-4' />
						Email
					</a>
				</div>

				{playlist.pending_invites > 0 && (
					<p className='mt-5 mb-0 text-sm text-gray-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2'>
						{playlist.pending_invites === 1 ? 'A friend has' : `${playlist.pending_invites} friends have`} signed
						up with your link. The series unlocks as soon as they confirm their email.
					</p>
				)}
			</motion.div>
		</motion.div>
	);
};

/**
 * Student dashboard: the featured video large, the rest of its series as
 * thumbnails underneath, and the invite that unlocks a series.
 */
const PlaylistShowcase = () => {
	const [playlists, setPlaylists] = useState<StudentPlaylist[]>([]);
	const [playlistId, setPlaylistId] = useState<number | null>(null);
	const [videoId, setVideoId] = useState<number | null>(null);
	const [inviting, setInviting] = useState(false);
	const [loaded, setLoaded] = useState(false);
	const started = useRef(false);

	const load = useCallback(async () => {
		try {
			const data = await playlistService.getForStudent();
			const withVideos = data.playlists.filter((p) => p.videos.length > 0);
			setPlaylists(withVideos);
			// First load: open on the featured video (or the first series). Reloads keep the student's place.
			if (!started.current) {
				started.current = true;
				const featured = withVideos.find((p) => p.videos.some((v) => v.id === data.featured_video_id));
				const start = featured ?? withVideos[0];
				setPlaylistId(start?.id ?? null);
				setVideoId(featured ? data.featured_video_id : start?.videos[0]?.id ?? null);
			}
		} catch {
			setPlaylists([]);
		} finally {
			setLoaded(true);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const playlist = useMemo(() => playlists.find((p) => p.id === playlistId) ?? null, [playlists, playlistId]);
	const video = playlist?.videos.find((v) => v.id === videoId) ?? playlist?.videos[0] ?? null;
	const closeInvite = useCallback(() => {
		setInviting(false);
		load(); // pick up a friend who signed up meanwhile
	}, [load]);

	if (!loaded || !playlist || !video) return null;
	const index = playlist.videos.findIndex((v) => v.id === video.id);

	return (
		<section className='mb-10' aria-labelledby='featured-heading'>
			<div className='flex flex-wrap items-end justify-between gap-3 mb-4'>
				<div>
					<p className='m-0 text-xs font-semibold uppercase tracking-wider text-secondary-600'>Featured</p>
					<h2 id='featured-heading' className='m-0 text-2xl font-bold text-gray-900'>
						{playlist.title}
					</h2>
				</div>
				{playlists.length > 1 && (
					<div className='flex flex-wrap gap-2' role='tablist' aria-label='Series'>
						{playlists.map((p) => (
							<button
								key={p.id}
								type='button'
								role='tab'
								aria-selected={p.id === playlist.id}
								onClick={() => {
									setPlaylistId(p.id);
									setVideoId(p.videos[0]?.id ?? null);
								}}
								className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
									p.id === playlist.id
										? 'bg-primary-600 border-primary-600 text-white'
										: 'bg-white border-gray-300 text-gray-700 hover:border-primary-400'
								}`}
							>
								{p.title}
							</button>
						))}
					</div>
				)}
			</div>

			<div className='rounded-xl overflow-hidden bg-black shadow-lg aspect-video'>
				{video.locked ? (
					<LockedPlayer video={video} playlist={playlist} onInvite={() => setInviting(true)} />
				) : (
					<Player video={video} />
				)}
			</div>

			<div className='mt-4'>
				<p className='m-0 text-sm text-gray-500'>
					Video {index + 1} of {playlist.videos.length}
				</p>
				<h3 className='m-0 text-xl font-semibold text-gray-900'>{video.title}</h3>
				{video.description && <p className='mt-1 mb-0 text-gray-600 whitespace-pre-line'>{video.description}</p>}
			</div>

			{!playlist.unlocked && playlist.locked_count > 0 && (
				<div className='mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-secondary-200 bg-secondary-50 px-4 py-3'>
					<p className='m-0 text-sm text-gray-800'>
						<Lock className='inline w-4 h-4 mr-1.5 -mt-0.5 text-secondary-600' />
						{playlist.locked_count} more {playlist.locked_count === 1 ? 'video' : 'videos'} in this series.{' '}
						{playlist.pending_invites > 0
							? 'Your friend signed up: they unlock as soon as your friend confirms their email.'
							: 'Invite a friend to unlock them for you both.'}
					</p>
					<button
						type='button'
						onClick={() => setInviting(true)}
						className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold'
					>
						<UserPlus className='w-4 h-4' />
						Invite a friend
					</button>
				</div>
			)}

			<ol className='mt-5 flex gap-4 overflow-x-auto pb-2 list-none p-0 snap-x' aria-label={`${playlist.title} videos`}>
				{playlist.videos.map((v, i) => {
					const selected = v.id === video.id;
					return (
						<li key={v.id} className='shrink-0 w-48 sm:w-56 snap-start'>
							<button
								type='button'
								onClick={() => setVideoId(v.id)}
								aria-current={selected ? 'true' : undefined}
								className='group block w-full text-left focus:outline-none'
							>
								<span
									className={`relative block aspect-video rounded-lg overflow-hidden bg-gray-200 ring-2 transition ${
										selected ? 'ring-secondary-500' : 'ring-transparent group-hover:ring-gray-300 group-focus-visible:ring-secondary-400'
									}`}
								>
									<img
										src={v.thumbnail_url}
										alt=''
										loading='lazy'
										className={`w-full h-full object-cover ${v.locked ? 'brightness-50' : ''}`}
									/>
									<span className='absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-xs font-semibold'>
										{i + 1}
									</span>
									{v.locked && (
										<span className='absolute inset-0 flex items-center justify-center text-white'>
											<Lock className='w-6 h-6' aria-label='Locked' />
										</span>
									)}
								</span>
								<span className={`block mt-2 text-sm leading-snug ${selected ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
									{v.title}
								</span>
							</button>
						</li>
					);
				})}
			</ol>

			<AnimatePresence>{inviting && <InviteModal playlist={playlist} onClose={closeInvite} />}</AnimatePresence>
		</section>
	);
};

export default PlaylistShowcase;
