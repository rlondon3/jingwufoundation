import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Crown, FileText, Lock, Play, UserPlus } from 'lucide-react';
import { playlistService, type PlaylistArticle, type PlaylistVideo, type StudentPlaylist } from '../services/playlistService';
import { useMembership } from '../components/membership/MembershipPanel';
import { formatPrice } from '../services/membershipService';
import {
	InviteModal,
	LockedPlayer,
	PASS_PATH,
	opensByPicking,
	passOpen,
	Player,
	uploadedOn,
} from '../components/playlists/DashboardPlaylists';
import Linked from '../components/common/LinkedText';
import PassQAButton from '../components/membership/PassQA';
import { safeHref } from '../utils/safeHtml';

/** A playlist's articles placed after a video (null: at the start), as rows in the sidebar */
const ArticleRows = ({ articles }: { articles: PlaylistArticle[] }) => (
	<>
		{articles.map((a) => (
			<Link
				key={`a${a.id}`}
				to={`/app/articles/${a.slug}`}
				className='flex items-center gap-3 pl-4 pr-4 py-2.5 min-h-[52px] border-l-[3px] border-transparent no-underline hover:bg-gray-50'
			>
				<span className='shrink-0 w-20 aspect-video rounded flex items-center justify-center bg-secondary-50 border border-secondary-100'>
					{a.locked ? (
						<Lock className='w-4 h-4 text-amber-600' aria-label='Series Pass members' />
					) : (
						<FileText className='w-4 h-4 text-secondary-600' aria-hidden='true' />
					)}
				</span>
				<span className='min-w-0'>
					<span className='block text-xs text-gray-500'>Article{a.locked ? ' · Series Pass' : ''}</span>
					<span className='block text-sm text-gray-900 leading-snug'>{a.title}</span>
				</span>
			</Link>
		))}
	</>
);

/**
 * A playlist in the same layout as the course player: its videos (and
 * articles) in the left sidebar, the video large, Previous / Next.
 * /app/playlist/:playlistId?video=12
 */
const PlaylistPlayerPage = () => {
	const { playlistId } = useParams();
	const [params, setParams] = useSearchParams();
	const membership = useMembership().info;
	const [playlist, setPlaylist] = useState<StudentPlaylist | null>(null);
	const [loaded, setLoaded] = useState(false);
	const [inviting, setInviting] = useState(false);

	const load = () =>
		playlistService
			.getForStudent()
			.then((d) => setPlaylist(d.playlists.find((p) => String(p.id) === playlistId) ?? null))
			.catch(() => setPlaylist(null))
			.finally(() => setLoaded(true));
	useEffect(() => {
		load();
	}, [playlistId]); // eslint-disable-line react-hooks/exhaustive-deps

	if (!loaded) {
		return (
			<div className='flex justify-center items-center h-64'>
				<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500' />
			</div>
		);
	}
	if (!playlist || playlist.videos.length === 0) {
		return (
			<div className='p-6 max-w-xl mx-auto text-center'>
				<p className='text-gray-700'>This playlist isn't available.</p>
				<Link to='/app' className='text-primary-700 underline'>
					Back to the dashboard
				</Link>
			</div>
		);
	}

	const videos = playlist.videos;
	const wanted = Number(params.get('video'));
	const index = Math.max(0, videos.findIndex((v) => v.id === wanted));
	const video = videos[index];
	const previous = index > 0 ? videos[index - 1] : null;
	const next = index < videos.length - 1 ? videos[index + 1] : null;
	const articles = playlist.articles ?? [];
	const after = (id: number | null) => articles.filter((a) => a.after_video_id === id);
	const lockedCount = videos.filter((v) => v.locked).length;
	const previewOfPass = !playlist.unlocked && playlist.locked_count > 0 && !playlist.invites;
	// Monthly member on a Series they haven't picked: picking it opens the rest
	const byPicking = opensByPicking(playlist, membership);
	const unlockTo = byPicking && playlist.series ? `/app/course/${playlist.series.id}` : PASS_PATH;

	const go = (v: PlaylistVideo | null) => {
		if (!v) return;
		setParams({ video: String(v.id) });
		window.scrollTo({ top: 0, behavior: 'smooth' });
	};

	const navButton =
		'inline-flex items-center gap-1 px-4 min-h-[44px] rounded-lg border border-primary-200 bg-white text-primary-800 hover:bg-primary-50 disabled:opacity-40 disabled:cursor-not-allowed';

	return (
		<div>
			<header className='bg-primary-700 text-white px-4 md:px-6 py-3 flex flex-wrap items-center gap-x-6 gap-y-2'>
				<Link to='/app' className='inline-flex items-center gap-1 min-h-[44px] text-sm text-primary-100 hover:text-white no-underline'>
					<ChevronLeft className='w-4 h-4' />
					Dashboard
				</Link>
				<div className='flex-1 min-w-[200px]'>
					<p className='m-0 text-xs uppercase tracking-wide text-primary-100'>
						Playlist
						{playlist.series?.is_current && (
							<span className='ml-2 px-2 py-0.5 rounded-full bg-secondary-500 text-white font-semibold'>Now teaching</span>
						)}
					</p>
					<p className='m-0 text-base md:text-lg font-semibold truncate'>{playlist.title}</p>
				</div>
				<span className='text-sm text-primary-100'>
					{videos.length} {videos.length === 1 ? 'video' : 'videos'}
					{lockedCount > 0 && <> · {lockedCount} locked</>}
				</span>
				{playlist.series && (
					<Link
						to={`/app/course/${playlist.series.id}`}
						className='px-4 min-h-[40px] inline-flex items-center rounded-lg bg-white text-primary-800 text-sm font-semibold hover:bg-primary-50 no-underline'
					>
						See the Series
					</Link>
				)}
			</header>

			<div className='flex flex-col lg:flex-row-reverse'>
				<main className='flex-1 min-w-0 p-3 md:p-6'>
					<div className='max-w-5xl mx-auto space-y-4'>
						<div className='rounded-xl overflow-hidden bg-black aspect-video relative'>
							<div className='absolute inset-0'>
								{video.locked && video.feedback_required && playlist.series ? (
									<div className='w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center text-white bg-black/80'>
										<p className='m-0 text-lg font-semibold'>Your course feedback comes first</p>
										<p className='m-0 text-sm text-gray-200 max-w-md'>
											Share your thoughts on {playlist.series.title} to keep watching.
										</p>
										<Link
											to={`/app/course/${playlist.series.id}`}
											className='px-5 py-2.5 rounded-lg bg-secondary-500 text-white font-semibold hover:bg-secondary-600 no-underline'
										>
											Give your feedback
										</Link>
									</div>
								) : video.locked ? (
									<LockedPlayer video={video} playlist={playlist} membership={membership} onInvite={() => setInviting(true)} />
								) : (
									<Player video={video} />
								)}
							</div>
						</div>

						<div className='flex flex-wrap items-center gap-3'>
							<div className='flex-1 min-w-[240px]'>
								<p className='m-0 text-sm text-gray-500'>
									Video {index + 1} of {videos.length}
									{video.created_at && (
										<>
											{' · '}
											<time dateTime={video.created_at}>Uploaded {uploadedOn(video.created_at)}</time>
										</>
									)}
								</p>
								<h1 className='m-0 mt-1 text-xl md:text-2xl font-semibold text-gray-900'>{video.title}</h1>
							</div>
							<div className='flex flex-wrap gap-2'>
								<button type='button' onClick={() => go(previous)} disabled={!previous} className={navButton}>
									<ChevronLeft className='w-4 h-4' />
									<span className='sr-only sm:not-sr-only'>Previous</span>
								</button>
								<button
									type='button'
									onClick={() => go(next)}
									disabled={!next}
									className='inline-flex items-center gap-1 px-4 min-h-[44px] rounded-lg bg-secondary-500 text-white font-medium hover:bg-secondary-600 disabled:opacity-40 disabled:cursor-not-allowed'
								>
									Next
									<ChevronRight className='w-4 h-4' />
								</button>
							</div>
						</div>
						{next && <p className='m-0 text-sm text-gray-500'>Up next: {next.title}</p>}

						{/* The playlist's article(s) placed right after this video */}
						{after(video.id).map((a) => (
							<Link
								key={a.id}
								to={`/app/articles/${a.slug}`}
								className='flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 no-underline hover:border-secondary-400'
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

						<div className='pt-2 border-t border-gray-200 space-y-3'>
							{video.description && (
								<p className='m-0 text-gray-700 whitespace-pre-line'>
									<Linked text={video.description} />
								</p>
							)}
							{video.link_url && !video.locked && (
								<a
									href={safeHref(video.link_url)}
									target='_blank'
									rel='noopener noreferrer'
									className='inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium no-underline'
								>
									{video.link_label || 'Read more'}
									<ArrowRight className='w-4 h-4' />
								</a>
							)}
							{playlist.description && (
								<div>
									<h2 className='m-0 mb-1 text-base font-semibold text-gray-900'>About this playlist</h2>
									<p className='m-0 text-gray-700 whitespace-pre-line'>
										<Linked text={playlist.description} />
									</p>
								</div>
							)}
							{/* Series Pass members: ask about what they're watching */}
							<PassQAButton className='text-sm' />
						</div>

						{previewOfPass && (
							<div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border border-secondary-200 bg-secondary-50 px-4 py-3'>
								<p className='m-0 text-sm text-gray-800'>
									<Crown className='inline w-4 h-4 mr-1.5 -mt-0.5 text-secondary-600' />
									{playlist.locked_count} more {playlist.locked_count === 1 ? 'video continues' : 'videos continue'}
									{playlist.series && <> in {playlist.series.title},</>}{' '}
									{byPicking ? 'open when it is your Series.' : 'with the Series Pass.'}
								</p>
								{(passOpen(membership) || byPicking) && (
									<Link
										to={unlockTo}
										className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold no-underline'
									>
										<Crown className='w-4 h-4' />
										{byPicking ? 'Make it my Series' : 'Get the Series Pass'}
									</Link>
								)}
							</div>
						)}
						{membership?.available && !membership.membership?.has_access && !previewOfPass && (
							<Link
								to={PASS_PATH}
								className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900 no-underline hover:bg-primary-100'
							>
								<span>
									<Crown className='inline w-4 h-4 mr-1.5 -mt-0.5 text-secondary-600' />
									Want to go deeper? Open a full Series of your choice with the Series Pass, {formatPrice(membership.price_cents)} a month.
								</span>
								<span className='inline-flex items-center gap-1 font-semibold'>
									See the Series <ArrowRight className='w-4 h-4' />
								</span>
							</Link>
						)}
					</div>
				</main>

				<aside
					className='lg:w-80 shrink-0 bg-white border-t lg:border-t-0 lg:border-r border-gray-200 lg:sticky lg:top-16 lg:self-start lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto'
					aria-label='Playlist videos'
				>
					<div className='px-5 pt-5 pb-3 border-b border-gray-200'>
						<h2 className='m-0 text-base font-semibold'>In this playlist</h2>
						<p className='m-0 mt-1 text-sm text-gray-500'>
							{videos.length} {videos.length === 1 ? 'video' : 'videos'}
							{!!articles.length && (
								<>
									{' · '}
									{articles.length} {articles.length === 1 ? 'article' : 'articles'}
								</>
							)}
						</p>
					</div>
					<ArticleRows articles={after(null)} />
					{videos.map((v, i) => {
						const current = v.id === video.id;
						return (
							<div key={v.id}>
								<button
									type='button'
									onClick={() => go(v)}
									aria-current={current ? 'true' : undefined}
									className={`w-full flex items-center gap-3 pl-4 pr-4 py-2.5 min-h-[52px] text-left border-l-[3px] ${
										current ? 'bg-secondary-50 border-secondary-700' : 'border-transparent hover:bg-gray-50'
									}`}
								>
									<span className='relative shrink-0 w-20 aspect-video rounded overflow-hidden bg-gray-200'>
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
											current && (
												<span className='absolute inset-0 flex items-center justify-center text-white bg-black/30'>
													<Play className='w-4 h-4' fill='currentColor' aria-label='Playing' />
												</span>
											)
										)}
									</span>
									<span className='min-w-0'>
										<span className='block text-xs text-gray-500'>Video {i + 1}</span>
										<span className={`block text-sm leading-snug text-gray-900 ${current ? 'font-semibold' : ''}`}>
											{v.title}
										</span>
									</span>
								</button>
								<ArticleRows articles={after(v.id)} />
							</div>
						);
					})}
					{lockedCount > 0 && !playlist.invites && (passOpen(membership) || byPicking) && (
						<div className='p-4 border-t border-gray-100'>
							<Link
								to={unlockTo}
								className='w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold no-underline'
							>
								<Crown className='w-4 h-4' />
								{byPicking ? 'Make it my Series' : 'Continue with the Series Pass'}
							</Link>
						</div>
					)}
					{lockedCount > 0 && playlist.invites && (
						<div className='p-4 border-t border-gray-100'>
							<button
								type='button'
								onClick={() => setInviting(true)}
								className='w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white text-sm font-semibold'
							>
								<UserPlus className='w-4 h-4' />
								Invite a friend to unlock
							</button>
						</div>
					)}
				</aside>
			</div>

			<AnimatePresence>
				{inviting && (
					<InviteModal
						playlist={playlist}
						onClose={() => {
							setInviting(false);
							load(); // pick up a friend who signed up meanwhile
						}}
					/>
				)}
			</AnimatePresence>
		</div>
	);
};

export default PlaylistPlayerPage;
