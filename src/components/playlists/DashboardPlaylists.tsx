import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, Copy, Crown, FileText, ListVideo, Lock, Mail, Play, Share2, Unlock, UserPlus, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useToast } from '../../contexts/ToastContext';
import { formatPrice, MembershipInfo } from '../../services/membershipService';
import {
	playlistError,
	playlistService,
	PlaylistVideo,
	StudentPlaylist,
} from '../../services/playlistService';
import { youtubeEmbedUrl } from '../../content/media';
import Linked from '../common/LinkedText';
import PassQAButton from '../membership/PassQA';
import VideoLightbox from '../media/VideoLightbox';
import { safeHref } from '../../utils/safeHtml';


/** "Dec 17, 2026" */
export const uploadedOn = (date: string) =>
	new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** The video in the big player: an upload plays in place; YouTube loads when pressed */
export const Player = ({ video, autoPlay = false }: { video: PlaylistVideo; autoPlay?: boolean }) => {
	const [started, setStarted] = useState(autoPlay);
	useEffect(() => setStarted(autoPlay), [video.id, autoPlay]);

	if (video.source === 'cloudinary' && video.play_url) {
		// play_url is a private, expiring link from the server
		return (
			<video
				key={video.id}
				controls
				controlsList='nodownload'
				onContextMenu={(e) => e.preventDefault()}
				playsInline
				autoPlay={autoPlay}
				preload='metadata'
				poster={video.poster_url ?? undefined}
				className='w-full h-full bg-black'
			>
				<source src={video.play_url} type='video/mp4' />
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

/** The Series Pass is open to new members (either plan) */
export const passOpen = (m?: MembershipInfo | null) => !!(m && (m.available || m.yearly_available));

/** Where a student gets the Series Pass */
export const PASS_PATH = '/app/series';

/** A locked video in the big player: its still, dimmed, with the way to unlock it */
export const LockedPlayer = ({
	video,
	playlist,
	onInvite,
	membership,
}: {
	video: PlaylistVideo;
	playlist: StudentPlaylist;
	onInvite: () => void;
	membership?: MembershipInfo | null;
}) => (
	<div className='relative w-full h-full'>
		<img src={video.thumbnail_url} alt='' className='w-full h-full object-cover blur-[2px] scale-105' />
		{!playlist.invites ? (
			// A preview of the Series: the rest is in the Series Pass
			<div className='absolute inset-0 bg-gray-900/70 flex flex-col items-center justify-center text-center px-6'>
				<span className='flex items-center justify-center w-14 h-14 rounded-full bg-white/15 text-white mb-4'>
					<Crown className='w-6 h-6' />
				</span>
				<p className='m-0 text-white text-lg sm:text-xl font-semibold'>Continue in the Series</p>
				<p className='mt-2 mb-5 text-white/80 text-sm sm:text-base max-w-md'>
					{playlist.series ? (
						<>
							This video continues in <span className='font-semibold text-white'>{playlist.series.title}</span>, with
							the Series Pass.
						</>
					) : (
						'This video continues with the Series Pass.'
					)}
				</p>
				<div className='flex flex-wrap justify-center gap-2'>
					{passOpen(membership) && (
						<Link
							to={PASS_PATH}
							className='inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white font-semibold no-underline'
						>
							<Crown className='w-5 h-5' />
							Get the Series Pass
						</Link>
					)}
					{playlist.series && (
						<Link
							to={`/app/course/${playlist.series.id}`}
							className='inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold no-underline'
						>
							See the Series
						</Link>
					)}
				</div>
			</div>
		) : (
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
		)}
	</div>
);

/** The invite window: the student's personal link, to copy or share */
export const InviteModal = ({ playlist, onClose }: { playlist: StudentPlaylist; onClose: () => void }) => {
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
 * The student dashboard's playlists: one hook holds the state, shared by
 * the featured player (main column) and the Playlists card (side column).
 */
export const usePlaylists = () => {
	const [playlists, setPlaylists] = useState<StudentPlaylist[]>([]);
	const [playlistId, setPlaylistId] = useState<number | null>(null);
	const [videoId, setVideoId] = useState<number | null>(null);
	const [inviting, setInviting] = useState<StudentPlaylist | null>(null);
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

	const select = useCallback((p: StudentPlaylist, v: PlaylistVideo) => {
		setPlaylistId(p.id);
		setVideoId(v.id);
	}, []);

	// /app?video=12 (from the bell): open that video in the player. A video
	// uploaded after the dashboard loaded needs one reload to be found.
	const [params, setParams] = useSearchParams();
	const wanted = Number(params.get('video')) || null;

	// /app?playlist=3 (back from one of its articles): open that playlist in the player
	const wantedPlaylist = Number(params.get('playlist')) || null;
	useEffect(() => {
		if (!wantedPlaylist || !loaded) return;
		const p = playlists.find((x) => x.id === wantedPlaylist);
		if (p) {
			setPlaylistId(p.id);
			setVideoId(p.videos[0]?.id ?? null);
			requestAnimationFrame(() =>
				document.getElementById('featured-playlist-video')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
			);
		}
		const next = new URLSearchParams(params);
		next.delete('playlist');
		setParams(next, { replace: true });
	}, [wantedPlaylist, loaded, playlists, params, setParams]);
	const reloadedFor = useRef<number | null>(null);
	useEffect(() => {
		if (!wanted || !loaded) return;
		const p = playlists.find((x) => x.videos.some((v) => v.id === wanted));
		if (!p && reloadedFor.current !== wanted) {
			reloadedFor.current = wanted;
			load();
			return;
		}
		if (p) {
			setPlaylistId(p.id);
			setVideoId(wanted);
			requestAnimationFrame(() =>
				document.getElementById('featured-playlist-video')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
			);
		}
		const next = new URLSearchParams(params);
		next.delete('video');
		setParams(next, { replace: true });
	}, [wanted, loaded, playlists, load, params, setParams]);
	const closeInvite = useCallback(() => {
		setInviting(null);
		load(); // pick up a friend who signed up meanwhile
	}, [load]);

	return { loaded, playlists, playlist, video, select, inviting, invite: setInviting, closeInvite };
};

export type PlaylistsState = ReturnType<typeof usePlaylists>;

/** Main column: the selected (at first, the featured) video, large */
export const FeaturedPlaylistVideo = ({
	state,
	membership,
}: {
	state: PlaylistsState;
	/** The Series membership offer, shown to students who aren't members */
	membership?: MembershipInfo | null;
}) => {
	const { loaded, playlist, video, invite, inviting, closeInvite } = state;
	if (!loaded || !playlist || !video) return null;
	const index = playlist.videos.findIndex((v) => v.id === video.id);

	return (
		<section id='featured-playlist-video' className='mb-8 scroll-mt-24' aria-labelledby='featured-heading'>
			<div className='mb-4'>
				<p className='m-0 text-xs font-semibold uppercase tracking-wider text-secondary-600'>Featured video</p>
				<h2 id='featured-heading' className='m-0 text-xl font-semibold text-gray-900'>
					{playlist.title}
				</h2>
			</div>

			<div className='rounded-xl overflow-hidden bg-black shadow-lg aspect-video'>
				{video.locked ? (
					<LockedPlayer video={video} playlist={playlist} onInvite={() => invite(playlist)} membership={membership} />
				) : (
					<Player video={video} />
				)}
			</div>

			<div className='mt-4'>
				<p className='m-0 text-sm text-gray-500'>
					Video {index + 1} of {playlist.videos.length}
					{video.created_at && (
						<>
							{' · '}
							<time dateTime={video.created_at}>Uploaded {uploadedOn(video.created_at)}</time>
						</>
					)}
				</p>
				<h3 className='m-0 text-lg font-semibold text-gray-900'>{video.title}</h3>
				<Link
					to={`/app/playlist/${playlist.id}?video=${video.id}`}
					className='mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline'
				>
					<ListVideo className='w-4 h-4' />
					Watch the whole playlist
				</Link>
				{playlist.description && (
					<p className='mt-1 mb-0 text-gray-700 whitespace-pre-line'>
						<Linked text={playlist.description} />
					</p>
				)}
				{video.description && (
					<p className='mt-2 mb-0 text-gray-600 whitespace-pre-line'>
						<Linked text={video.description} />
					</p>
				)}
				{video.link_url && (
					<a
						href={safeHref(video.link_url)}
						// Its own tab, so the video stays open behind it
						target='_blank'
						rel='noopener noreferrer'
						className='mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium no-underline'
					>
						{video.link_label || 'Read more'}
						<ArrowRight className='w-4 h-4' />
					</a>
				)}
			</div>

			{!playlist.unlocked && playlist.locked_count > 0 && !playlist.invites && (
				<div className='mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-secondary-200 bg-secondary-50 px-4 py-3'>
					<p className='m-0 text-sm text-gray-800'>
						<Crown className='inline w-4 h-4 mr-1.5 -mt-0.5 text-secondary-600' />
						That&apos;s the preview. {playlist.locked_count} more{' '}
						{playlist.locked_count === 1 ? 'video continues' : 'videos continue'}
						{playlist.series && (
							<>
								{' '}
								in{' '}
								<Link to={`/app/course/${playlist.series.id}`} className='font-medium text-primary-700 hover:underline'>
									{playlist.series.title}
								</Link>
								,
							</>
						)}{' '}
						with the Series Pass.
					</p>
					{passOpen(membership) && (
						<Link
							to={PASS_PATH}
							className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold no-underline'
						>
							<Crown className='w-4 h-4' />
							Get the Series Pass
						</Link>
					)}
				</div>
			)}

			{!playlist.unlocked && playlist.locked_count > 0 && playlist.invites && (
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
						onClick={() => invite(playlist)}
						className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold'
					>
						<UserPlus className='w-4 h-4' />
						Invite a friend
					</button>
				</div>
			)}

			{/* The playlist's article(s) placed right after this video */}
			{(playlist.articles ?? [])
				.filter((a) => a.after_video_id === video.id)
				.map((a) => (
					<Link
						key={a.id}
						to={`/app/articles/${a.slug}`}
						className='mt-4 flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 no-underline hover:border-secondary-400 hover:shadow-sm'
					>
						{a.locked ? (
							<Lock className='w-5 h-5 shrink-0 text-amber-600' aria-label='Series Pass members' />
						) : (
							<FileText className='w-5 h-5 shrink-0 text-secondary-600' />
						)}
						<span className='min-w-0 flex-1'>
							<span className='block text-xs font-semibold uppercase tracking-wider text-secondary-600'>
								Next in this playlist: article
							</span>
							<span className='block font-medium text-gray-900'>{a.title}</span>
						</span>
						<ArrowRight className='w-4 h-4 shrink-0 text-gray-400' />
					</Link>
				))}

			{membership?.available &&
				!membership.membership?.has_access &&
				!(!playlist.invites && !playlist.unlocked && playlist.locked_count > 0) && (
				<Link
					to='/app/series'
					className='mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900 no-underline hover:bg-primary-100'
				>
					<span>
						<Crown className='inline w-4 h-4 mr-1.5 -mt-0.5 text-secondary-600' />
						Want to go deeper? Get every Series with the Series Pass, {formatPrice(membership.price_cents)} a month.
					</span>
					<span className='inline-flex items-center gap-1 font-semibold'>
						See the Series <ArrowRight className='w-4 h-4' />
					</span>
				</Link>
			)}

			<AnimatePresence>{inviting && <InviteModal playlist={inviting} onClose={closeInvite} />}</AnimatePresence>
		</section>
	);
};

/** A playlist's articles placed after a video (or at the start: null), as rows among its videos */
const articlesAfter = (p: StudentPlaylist, videoId: number | null) =>
	(p.articles ?? [])
		.filter((a) => a.after_video_id === videoId)
		.map((a) => (
			<li key={`a${a.id}`}>
				<Link
					to={`/app/articles/${a.slug}`}
					className='w-full flex items-center gap-3 p-2 rounded-lg text-left no-underline hover:bg-gray-50'
				>
					<span className='shrink-0 w-24 aspect-video rounded flex items-center justify-center bg-secondary-50 border border-secondary-100'>
						{a.locked ? (
							<Lock className='w-5 h-5 text-amber-600' aria-label='Series Pass members' />
						) : (
							<FileText className='w-5 h-5 text-secondary-600' />
						)}
					</span>
					<span className='min-w-0'>
						<span className='block text-xs text-gray-500'>Article{a.locked ? ' · Series Pass' : ''}</span>
						<span className='block text-sm leading-snug text-gray-800'>{a.title}</span>
					</span>
				</Link>
			</li>
		));

/**
 * The playlists beside the video window: the one being watched is open (its
 * videos and articles); the others show just their names, and opening one
 * closes the other. Pressing a video plays it here without leaving the window.
 */
const ViewerPlaylists = ({
	playlists,
	playlistId,
	videoId,
	onPlay,
}: {
	playlists: StudentPlaylist[];
	playlistId: number;
	videoId: number;
	onPlay: (p: StudentPlaylist, v: PlaylistVideo) => void;
}) => {
	const [open, setOpen] = useState<number | null>(playlistId);
	// Follows the playlist being watched
	useEffect(() => setOpen(playlistId), [playlistId]);
	const currentRef = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		currentRef.current?.scrollIntoView({ block: 'nearest' });
	}, [videoId, open]);

	return (
		<nav aria-label='Playlists' className='text-white'>
			<p className='m-0 px-4 pt-3 pb-2 text-xs uppercase tracking-wide text-white/50'>Playlists</p>
			{playlists.map((p) => {
				const isOpen = open === p.id;
				const watching = p.id === playlistId;
				return (
					<div key={p.id} className='border-t border-white/10'>
						<button
							type='button'
							onClick={() => setOpen(isOpen ? null : p.id)}
							aria-expanded={isOpen}
							className={`w-full flex items-center gap-2 px-4 py-3 text-left hover:bg-white/5 ${watching ? 'text-secondary-300' : ''}`}
						>
							<span className='flex-1 min-w-0'>
								<span className='block font-medium leading-snug'>{p.title}</span>
								<span className='block text-xs text-white/50 mt-0.5'>
									{p.videos.length} {p.videos.length === 1 ? 'video' : 'videos'}
									{p.locked_count > 0 && <> · {p.locked_count} locked</>}
								</span>
							</span>
							<ChevronDown className={`w-4 h-4 shrink-0 text-white/50 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
						</button>
						{isOpen && (
							<ol className='list-none m-0 px-2 pb-3 space-y-1' aria-label={`${p.title} videos`}>
								{viewerArticlesAfter(p, null)}
								{p.videos
									.map((v, i) => {
										const playing = watching && v.id === videoId;
										return (
											<li key={v.id}>
												<button
													ref={playing ? currentRef : undefined}
													type='button'
													onClick={() => onPlay(p, v)}
													aria-current={playing ? 'true' : undefined}
													className={`w-full flex items-center gap-3 p-2 rounded-lg text-left ${
														playing ? 'bg-white/15 ring-1 ring-secondary-400' : 'hover:bg-white/10'
													}`}
												>
													<span className='relative shrink-0 w-24 aspect-video rounded overflow-hidden bg-white/10'>
														<img
															src={v.thumbnail_url}
															alt=''
															loading='lazy'
															className={`w-full h-full object-cover ${v.locked ? 'brightness-50' : ''}`}
														/>
														{v.locked ? (
															<span className='absolute inset-0 flex items-center justify-center'>
																<Lock className='w-4 h-4' aria-label='Locked' />
															</span>
														) : (
															playing && (
																<span className='absolute inset-0 flex items-center justify-center bg-black/40'>
																	<Play className='w-4 h-4' fill='currentColor' aria-label='Playing' />
																</span>
															)
														)}
													</span>
													<span className='min-w-0'>
														<span className='block text-xs text-white/50'>Video {i + 1}</span>
														<span className={`block text-sm leading-snug ${playing ? 'font-semibold' : 'text-white/85'}`}>
															{v.title}
														</span>
													</span>
												</button>
											</li>
										);
									})
									.flatMap((row, i) => [row, ...viewerArticlesAfter(p, p.videos[i].id)])}
							</ol>
						)}
					</div>
				);
			})}
		</nav>
	);
};

/** Articles in the video window's playlist column (they open the article) */
const viewerArticlesAfter = (p: StudentPlaylist, videoId: number | null) =>
	(p.articles ?? [])
		.filter((a) => a.after_video_id === videoId)
		.map((a) => (
			<li key={`a${a.id}`}>
				<Link
					to={`/app/articles/${a.slug}`}
					className='w-full flex items-center gap-3 p-2 rounded-lg text-left no-underline text-white hover:bg-white/10'
				>
					<span className='shrink-0 w-24 aspect-video rounded flex items-center justify-center bg-white/10'>
						{a.locked ? <Lock className='w-5 h-5 text-amber-300' aria-label='Series Pass members' /> : <FileText className='w-5 h-5 text-secondary-300' />}
					</span>
					<span className='min-w-0'>
						<span className='block text-xs text-white/50'>Article{a.locked ? ' · Series Pass' : ''}</span>
						<span className='block text-sm leading-snug text-white/85'>{a.title}</span>
					</span>
				</Link>
			</li>
		));

/** Side column: a card listing the playlists; pressing one opens its videos */
export const PlaylistsCard = ({
	state,
	membership,
}: {
	state: PlaylistsState;
	/** The Series Pass offer: where a preview playlist's locked videos point */
	membership?: MembershipInfo | null;
}) => {
	const { loaded, playlists, playlist: current, video: currentVideo, invite } = state;
	const [open, setOpen] = useState<number | null>(null);
	// The video open in the video window: its playlist and place in it
	const [viewing, setViewing] = useState<{ playlistId: number; index: number } | null>(null);
	const closeViewer = useCallback(() => setViewing(null), []);
	const setViewIndex = useCallback((i: number) => setViewing((v) => (v ? { ...v, index: i } : v)), []);
	// "Invite a friend" in the heading: choose which locked playlist the invite unlocks
	const [choosing, setChoosing] = useState(false);
	const chooserRef = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!choosing) return;
		const close = (e: MouseEvent | KeyboardEvent) => {
			if (e instanceof KeyboardEvent ? e.key === 'Escape' : !chooserRef.current?.contains(e.target as Node)) setChoosing(false);
		};
		document.addEventListener('mousedown', close);
		document.addEventListener('keydown', close);
		return () => {
			document.removeEventListener('mousedown', close);
			document.removeEventListener('keydown', close);
		};
	}, [choosing]);
	const opened = useRef(false);

	// Start with the playing video's playlist open
	useEffect(() => {
		if (!opened.current && current) {
			opened.current = true;
			setOpen(current.id);
		}
	}, [current]);

	// Only playlists that still unlock by invitation (the others preview the Series Pass)
	const lockedPlaylists = playlists.filter((p) => p.locked_count > 0 && p.invites);

	if (!loaded || playlists.length === 0) return null;

	// A video opens in the window over the page (the same one as the Media page),
	// so the list stays where it is
	const play = (p: StudentPlaylist, v: PlaylistVideo) =>
		setViewing({ playlistId: p.id, index: p.videos.findIndex((x) => x.id === v.id) });
	const viewingPlaylist = viewing ? playlists.find((p) => p.id === viewing.playlistId) : undefined;
	const viewingVideo = viewingPlaylist?.videos[viewing!.index];

	return (
		<section className='mb-8' aria-labelledby='playlists-heading'>
			<div className='flex items-center justify-between mb-6'>
				<h2 id='playlists-heading' className='text-xl font-semibold flex items-center gap-2'>
					<ListVideo className='w-5 h-5 text-primary-600' />
					Playlists
				</h2>
				{/* Anytime: a friend who joins unlocks the playlist of their choice for both (only while one is locked) */}
				{lockedPlaylists.length > 0 && (
					<div ref={chooserRef} className='relative'>
						<button
							type='button'
							onClick={() => setChoosing((o) => !o)}
							aria-expanded={choosing}
							aria-haspopup='menu'
							className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold'
						>
							<UserPlus className='w-4 h-4' />
							Invite a friend
						</button>
						{choosing && (
							<div
								role='menu'
								aria-label='Choose a playlist to unlock'
								className='absolute right-0 top-full mt-2 z-30 w-72 bg-white border border-gray-200 rounded-lg shadow-lg p-2'
							>
								<p className='m-0 px-2 pt-1 pb-2 text-xs text-gray-500'>
									Choose the playlist to unlock. When your friend joins, it unlocks for you both.
								</p>
								{lockedPlaylists.map((p) => (
									<button
										key={p.id}
										type='button'
										role='menuitem'
										onClick={() => {
											setChoosing(false);
											invite(p);
										}}
										className='w-full flex items-center justify-between gap-2 px-2 py-2 rounded-md text-left text-sm hover:bg-gray-50'
									>
										<span className='font-medium text-gray-900'>{p.title}</span>
										<span className='shrink-0 flex items-center gap-1 text-xs text-gray-500'>
											<Lock className='w-3 h-3' /> {p.locked_count}
										</span>
									</button>
								))}
							</div>
						)}
					</div>
				)}
			</div>
			{/* A fixed height: more playlists scroll inside the card instead of lengthening the page */}
			<div
				tabIndex={0}
				role='region'
				aria-label='Playlists'
				className='bg-white border border-primary-300 rounded-lg shadow-sm divide-y divide-gray-100 max-h-[32rem] overflow-y-auto overscroll-contain focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400'
			>
				{playlists.map((p) => {
					const isOpen = open === p.id;
					const lockedCount = p.videos.filter((v) => v.locked).length;
					return (
						<div key={p.id}>
							<div className='sticky top-0 z-10 flex items-center gap-3 px-4 py-2 bg-white border-b border-gray-100'>
								<div className='flex-1 min-w-0'>
									<button
										type='button'
										onClick={() => setOpen(isOpen ? null : p.id)}
										aria-expanded={isOpen}
										aria-controls={`playlist-${p.id}-videos`}
										className='block w-full text-left font-medium text-gray-900 hover:text-primary-800 min-h-[32px]'
									>
										{p.title}
									</button>
									<span className='flex flex-wrap items-center gap-1 text-xs text-gray-500'>
										<Link
											to={`/app/playlist/${p.id}`}
											className='inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline'
										>
											<ListVideo className='w-3 h-3' />
											Open playlist
										</Link>
										{' · '}
										{p.videos.length} {p.videos.length === 1 ? 'video' : 'videos'}
										{!!p.articles?.length && (
											<>
												{' · '}
												{p.articles.length} {p.articles.length === 1 ? 'article' : 'articles'}
											</>
										)}
										{' · '}
										{lockedCount > 0 ? (
											<>
												<Lock className='w-3 h-3' /> {lockedCount} locked
											</>
										) : (
											<>
												<Unlock className='w-3 h-3' /> All unlocked
											</>
										)}
																		</span>
								</div>
								<button
									type='button'
									onClick={() => setOpen(isOpen ? null : p.id)}
									tabIndex={-1}
									aria-hidden='true'
									className='shrink-0 w-11 h-11 -mr-2 flex items-center justify-center text-gray-400 hover:text-gray-600'
								>
									<ChevronDown className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
								</button>
							</div>
							<AnimatePresence initial={false}>
								{isOpen && (
									<motion.div
										id={`playlist-${p.id}-videos`}
										initial={{ height: 0, opacity: 0 }}
										animate={{ height: 'auto', opacity: 1 }}
										exit={{ height: 0, opacity: 0 }}
										transition={{ duration: 0.2 }}
										className='overflow-hidden'
									>
										<ol className='list-none m-0 px-2 pb-3 space-y-1' aria-label={`${p.title} videos and articles`}>
											{articlesAfter(p, null)}
											{p.videos.map((v, i) => {
												const playing = current?.id === p.id && currentVideo?.id === v.id;
												return (
													<li key={v.id}>
														<button
															type='button'
															onClick={() => play(p, v)}
															aria-current={playing ? 'true' : undefined}
															className={`w-full flex items-center gap-3 p-2 rounded-lg text-left ${
																playing ? 'bg-primary-50 ring-1 ring-primary-300' : 'hover:bg-gray-50'
															}`}
														>
															<span className='relative shrink-0 w-24 aspect-video rounded overflow-hidden bg-gray-200'>
																<img
																	src={v.thumbnail_url}
																	alt=''
																	loading='lazy'
																	className={`w-full h-full object-cover ${v.locked ? 'brightness-50' : ''}`}
																/>
																{v.locked ? (
																	<span className='absolute inset-0 flex items-center justify-center text-white'>
																		<Lock className='w-4 h-4' aria-label='Locked' />
																	</span>
																) : (
																	playing && (
																		<span className='absolute inset-0 flex items-center justify-center text-white bg-black/30'>
																			<Play className='w-4 h-4' fill='currentColor' aria-label='Playing' />
																		</span>
																	)
																)}
															</span>
															<span className='min-w-0'>
																<span className='block text-xs text-gray-500'>
																	Video {i + 1}
																	{v.created_at && (
																		<>
																			{' · '}
																			<time dateTime={v.created_at}>{uploadedOn(v.created_at)}</time>
																		</>
																	)}
																</span>
																<span
																	className={`block text-sm leading-snug ${playing ? 'font-semibold text-gray-900' : 'text-gray-800'}`}
																>
																	{v.title}
																</span>
															</span>
														</button>
													</li>
												);
											}).flatMap((row, i) => [row, ...articlesAfter(p, p.videos[i].id)])}
										</ol>
										{lockedCount > 0 && !p.invites && passOpen(membership) && (
											<div className='px-4 pb-4'>
												<Link
													to={PASS_PATH}
													className='w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold no-underline'
												>
													<Crown className='w-4 h-4' />
													Continue with the Series Pass
												</Link>
											</div>
										)}
										{lockedCount > 0 && p.invites && (
											<div className='px-4 pb-4'>
												<button
													type='button'
													onClick={() => invite(p)}
													className='w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold'
												>
													<UserPlus className='w-4 h-4' />
													Invite a friend to unlock
												</button>
											</div>
										)}
									</motion.div>
								)}
							</AnimatePresence>
						</div>
					);
				})}
			</div>
			<AnimatePresence>
				{viewingPlaylist && viewingVideo && (
					<VideoLightbox
						label={viewingVideo.title}
						itemKey={viewingVideo.id}
						index={viewing!.index}
						count={viewingPlaylist.videos.length}
						onIndex={setViewIndex}
						onClose={closeViewer}
						sidebar={
							<ViewerPlaylists
								playlists={playlists}
								playlistId={viewingPlaylist.id}
								videoId={viewingVideo.id}
								onPlay={play}
							/>
						}
						player={
							<div className='absolute inset-0'>
								{viewingVideo.locked ? (
									<LockedPlayer
										video={viewingVideo}
										playlist={viewingPlaylist}
										membership={membership}
										onInvite={() => {
											closeViewer();
											invite(viewingPlaylist);
										}}
									/>
								) : (
									<Player video={viewingVideo} autoPlay />
								)}
							</div>
						}
					>
						<p className='m-0 text-xs uppercase tracking-wide text-secondary-400'>
							{viewingPlaylist.title}
							<span className='text-white/50'>
								{' '}
								· {viewing!.index + 1} / {viewingPlaylist.videos.length}
								{viewingVideo.created_at && <> · Uploaded {uploadedOn(viewingVideo.created_at)}</>}
							</span>
						</p>
						<h2 className='mt-1 mb-0 text-lg sm:text-xl font-bold'>{viewingVideo.title}</h2>
						{viewingVideo.description && (
							<p className='mt-2 mb-0 text-sm sm:text-base text-white/80 whitespace-pre-line'>
								<Linked text={viewingVideo.description} linkClassName='text-secondary-300 underline break-all hover:text-white' />
							</p>
						)}
						{viewingVideo.link_url && !viewingVideo.locked && (
							<a
								href={safeHref(viewingVideo.link_url)}
								target='_blank'
								rel='noopener noreferrer'
								className='mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary-600 hover:bg-secondary-700 text-white text-sm font-medium no-underline'
							>
								{viewingVideo.link_label || 'Read more'}
								<ArrowRight className='w-4 h-4' />
							</a>
						)}
						{/* Series Pass members: ask about what they're watching */}
						<div className='mt-4'>
							<PassQAButton className='text-sm' />
						</div>
					</VideoLightbox>
				)}
			</AnimatePresence>
		</section>
	);
};
