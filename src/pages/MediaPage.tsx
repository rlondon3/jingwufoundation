import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import NewsletterCard from '../components/newsletter/NewsletterCard';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Link2, Play, Share2, X } from 'lucide-react';
import Seo from '../components/seo/Seo';
import LinkedText from '../components/common/LinkedText';
import { mediaVideoSeo } from '../seo/routes';
import { SITE_URL } from '../seo/site';
import { mediaService, MediaVideo } from '../services/mediaService';
import {
	MEDIA_CATEGORIES,
	isMediaCategory,
	mediaCategoryLabel,
	cloudinaryPlayback,
	cloudinaryPoster,
	isUploadedVideo,
	videoThumbnail,
	youtubeEmbedUrl,
	mediaVideoPath,
	mediaVideoIdFromParam,
} from '../content/media';

const heroImage =
	'https://res.cloudinary.com/dvao1isqe/image/upload/f_auto,q_auto,w_1920/v1797121846/blog-banners/iaj7bi1vtpmnihlqnitu.png';

type OpenVideo = (videos: MediaVideo[], index: number) => void;

/**
 * A video as its YouTube still with a play button. Pressing it opens the
 * player in a large window over the page; the player loads only then, so
 * the page stays fast and YouTube sets no cookies until someone plays.
 */
/** A plain click opens the player here; Ctrl/Cmd/middle-click still opens a tab */
const openHere = (onOpen: () => void) => (e: React.MouseEvent) => {
	if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
	e.preventDefault();
	onOpen();
};

const VideoCard = ({ video, onOpen }: { video: MediaVideo; onOpen: () => void }) => (
	<article className='group bg-white rounded-lg shadow-sm overflow-hidden flex flex-col'>
		<a
			href={mediaVideoPath(video)}
			onClick={openHere(onOpen)}
			aria-label={`Play: ${video.title}`}
			className='relative block aspect-video bg-black overflow-hidden focus:outline-none focus-visible:ring-4 focus-visible:ring-secondary-500'
		>
			<img
				src={videoThumbnail(video)}
				alt=''
				width={480}
				height={360}
				loading='lazy'
				decoding='async'
				className='w-full h-full object-cover transition-transform duration-500 group-hover:scale-105'
			/>
			<span className='absolute inset-0 bg-black/20 group-hover:bg-black/35 transition-colors' />
			<span className='absolute inset-0 flex items-center justify-center'>
				<span className='flex items-center justify-center w-16 h-16 rounded-full bg-secondary-600/90 text-white shadow-lg transition-transform group-hover:scale-110'>
					<Play className='w-7 h-7 ml-1' fill='currentColor' />
				</span>
			</span>
		</a>
		<div className='p-5 flex-1'>
			<p className='text-xs uppercase tracking-wide text-secondary-600 mb-1'>
				{mediaCategoryLabel(video.category)}
			</p>
			<h3 className='font-bold text-gray-900 leading-snug'>
				<a href={mediaVideoPath(video)} onClick={openHere(onOpen)} className='hover:text-secondary-700'>
					{video.title}
				</a>
			</h3>
			{video.description && (
				<p className='mt-2 text-sm text-gray-600 whitespace-pre-line line-clamp-4'>
					<LinkedText text={video.description} linkClassName='text-secondary-700 underline break-all hover:text-secondary-800' />
				</p>
			)}
		</div>
	</article>
);

const VideoGrid = ({ videos, onOpen }: { videos: MediaVideo[]; onOpen: OpenVideo }) => (
	<div className='grid gap-6 sm:grid-cols-2 lg:grid-cols-3'>
		{videos.map((v, i) => (
			<VideoCard key={v.id} video={v} onOpen={() => onOpen(videos, i)} />
		))}
	</div>
);

/** The player, large, over a dark backdrop; arrows step through the category */
/**
 * The video's own link: the phone's share sheet where there is one,
 * otherwise copy. The link is shown too, so it can be copied by hand.
 */
const ShareVideo = ({ video }: { video: MediaVideo }) => {
	const link = `${SITE_URL}${mediaVideoPath(video)}`;
	const [copied, setCopied] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);
	useEffect(() => setCopied(false), [link]);
	const canShare =
		typeof navigator !== 'undefined' &&
		typeof navigator.share === 'function' &&
		window.matchMedia?.('(pointer: coarse)').matches;

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(link);
			setCopied(true);
			setTimeout(() => setCopied(false), 2500);
		} catch {
			// No clipboard access (older browser): select it to copy by hand
			inputRef.current?.select();
		}
	};

	return (
		<div className='mt-4 flex flex-wrap items-center justify-center gap-2'>
			<input
				ref={inputRef}
				readOnly
				value={link}
				aria-label='Link to this video'
				onFocus={(e) => e.currentTarget.select()}
				className='w-full sm:w-96 px-3 py-1.5 rounded-md bg-white/10 text-white/90 text-sm border border-white/20'
			/>
			{canShare && (
				<button
					type='button'
					onClick={() => navigator.share({ title: video.title, url: link }).catch(() => {})}
					className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-secondary-600 text-white text-sm font-medium hover:bg-secondary-700'
				>
					<Share2 className='w-4 h-4' /> Share
				</button>
			)}
			<button
				type='button'
				onClick={copy}
				className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/15 text-white text-sm font-medium hover:bg-white/25'
			>
				{copied ? <Check className='w-4 h-4' /> : <Link2 className='w-4 h-4' />}
				<span aria-live='polite'>{copied ? 'Link copied' : 'Copy link'}</span>
			</button>
		</div>
	);
};

const VideoModal = ({
	videos,
	index,
	onIndex,
	onClose,
}: {
	videos: MediaVideo[];
	index: number;
	onIndex: (i: number) => void;
	onClose: () => void;
}) => {
	const closeRef = useRef<HTMLButtonElement>(null);
	const video = videos[index];
	const many = videos.length > 1;
	const step = useCallback(
		(d: number) => onIndex((index + d + videos.length) % videos.length),
		[index, onIndex, videos.length]
	);

	useEffect(() => {
		closeRef.current?.focus();
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
			else if (many && e.key === 'ArrowRight') step(1);
			else if (many && e.key === 'ArrowLeft') step(-1);
		};
		window.addEventListener('keydown', onKey);
		return () => {
			document.body.style.overflow = prev;
			window.removeEventListener('keydown', onKey);
		};
	}, [many, onClose, step]);

	const arrow =
		'absolute top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 text-white hover:bg-white/25 hidden sm:block';

	return (
		<motion.div
			role='dialog'
			aria-modal='true'
			aria-label={video.title}
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			className='fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 sm:px-20'
			onClick={onClose}
		>
			<motion.div
				key={video.id}
				initial={{ scale: 0.96, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				transition={{ type: 'spring', stiffness: 260, damping: 26 }}
				className='w-full max-w-5xl'
				onClick={(e) => e.stopPropagation()}
			>
				{/* As wide as fits, but never taller than the screen leaves room for */}
				<div className='relative w-full aspect-video max-h-[75vh] mx-auto bg-black rounded-lg overflow-hidden shadow-2xl' style={{ maxWidth: 'calc(75vh * 16 / 9)' }}>
					{isUploadedVideo(video) ? (
						<video
							key={video.id}
							src={cloudinaryPlayback(video.video_url!)}
							poster={cloudinaryPoster(video.video_url!)}
							title={video.title}
							controls
							autoPlay
							playsInline
							preload='metadata'
							className='absolute inset-0 w-full h-full bg-black object-contain'
						/>
					) : (
						<iframe
							src={youtubeEmbedUrl(video.youtube_id ?? '')}
							title={video.title}
							className='absolute inset-0 w-full h-full'
							allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
							referrerPolicy='strict-origin-when-cross-origin'
							allowFullScreen
						/>
					)}
				</div>
				<div className='mt-4 text-white text-center mx-auto max-w-3xl'>
					<p className='text-xs uppercase tracking-wide text-secondary-400'>
						{mediaCategoryLabel(video.category)}
						{many && (
							<span className='text-white/50'>
								{' '}
								· {index + 1} / {videos.length}
							</span>
						)}
					</p>
					<h2 className='mt-1 text-lg sm:text-xl font-bold'>{video.title}</h2>
					{video.description && (
						<p className='mt-2 text-sm sm:text-base text-white/80 whitespace-pre-line'>
							<LinkedText text={video.description} linkClassName='text-secondary-300 underline break-all hover:text-white' />
						</p>
					)}
					<ShareVideo video={video} />
				</div>
			</motion.div>

			<button
				ref={closeRef}
				type='button'
				onClick={onClose}
				aria-label='Close video'
				className='absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/25'
			>
				<X className='w-6 h-6' />
			</button>
			{many && (
				<>
					<button
						type='button'
						onClick={(e) => {
							e.stopPropagation();
							step(-1);
						}}
						aria-label='Previous video'
						className={`${arrow} left-4`}
					>
						<ChevronLeft className='w-7 h-7' />
					</button>
					<button
						type='button'
						onClick={(e) => {
							e.stopPropagation();
							step(1);
						}}
						aria-label='Next video'
						className={`${arrow} right-4`}
					>
						<ChevronRight className='w-7 h-7' />
					</button>
				</>
			)}
		</motion.div>
	);
};

const MediaPage = () => {
	const [params, setParams] = useSearchParams();
	const requested = params.get('category');
	const category = isMediaCategory(requested) ? requested : null;

	const [videos, setVideos] = useState<MediaVideo[] | null>(null);
	const [failed, setFailed] = useState(false);

	// The open video comes from the address (/media/12-title), so every
	// video has its own link. The list it was opened from drives next/prev.
	const navigate = useNavigate();
	const { video: videoParam } = useParams();
	const openId = videoParam ? mediaVideoIdFromParam(videoParam) : null;
	const [playList, setPlayList] = useState<MediaVideo[] | null>(null);
	const search = params.toString() ? `?${params.toString()}` : '';
	const openVideo = useCallback<OpenVideo>(
		(list, index) => {
			setPlayList(list);
			navigate(`${mediaVideoPath(list[index])}${search}`);
		},
		[navigate, search]
	);
	const closeVideo = useCallback(() => navigate(`/media${search}`), [navigate, search]);
	const current = openId !== null ? videos?.find((v) => v.id === openId) : undefined;
	const list =
		current && playList?.some((v) => v.id === current.id)
			? playList
			: current
			? (videos ?? []).filter((v) => v.category === current.category)
			: [];
	const index = current ? list.findIndex((v) => v.id === current.id) : -1;
	const setIndex = useCallback(
		(i: number) => navigate(`${mediaVideoPath(list[i])}${search}`, { replace: true }),
		[list, navigate, search]
	);

	// An unknown or unpublished video goes back to the list; an old wording
	// of the address moves to the current one
	useEffect(() => {
		if (!videoParam || videos === null || failed) return;
		if (!current) navigate(`/media${search}`, { replace: true });
		else if (mediaVideoPath(current) !== `/media/${videoParam}`) {
			navigate(`${mediaVideoPath(current)}${search}`, { replace: true });
		}
	}, [videoParam, videos, failed, current, navigate, search]);

	useEffect(() => {
		mediaService
			.getPublished()
			.then(setVideos)
			.catch(() => {
				setFailed(true);
				setVideos([]);
			});
	}, []);

	const byCategory = useMemo(
		() =>
			MEDIA_CATEGORIES.map((c) => ({
				...c,
				videos: (videos ?? []).filter((v) => v.category === c.slug),
			})),
		[videos]
	);

	const choose = (slug: string | null) => {
		const next = new URLSearchParams(params);
		if (slug) next.set('category', slug);
		else next.delete('category');
		setParams(next, { replace: true });
	};

	const tabs = [{ slug: null, label: 'All' }, ...MEDIA_CATEGORIES];
	const shown = category ? byCategory.filter((c) => c.slug === category) : byCategory;

	return (
		<div className='min-h-screen bg-gray-50'>
			{current ? <Seo data={mediaVideoSeo(current)} /> : <Seo route='/media' />}

			{/* Banner: full width, showing only the lettering band of the Internal Power
			    Training image (about 58-96% of its height); the strip's shape keeps it
			    to that band at every screen width */}
			<div className='bg-black pt-16'>
				<div
					role='img'
					aria-label='Internal Power Training: Taijiquan, Xingyiquan, Baguazhang. By the Jing Wu Foundation'
					className='relative w-full bg-cover bg-no-repeat'
					style={{
						backgroundImage: `url(${heroImage})`,
						backgroundPosition: 'center 97%',
						aspectRatio: '16 / 3.4',
					}}
				>
					<div className='absolute inset-0 bg-black/50' />
				</div>
			</div>
			{/* The banner says what the page is; the main heading is for screen readers and search engines */}
			<h1 className='sr-only'>Media: talks, demonstrations and teaching videos from the Jing Wu Foundation</h1>

			{/* Videos, with the newsletter card in a sticky sidebar on wide screens */}
			<div className='max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-10 xl:gap-12'>
			<div className='min-w-0'>
				<nav aria-label='Video categories' className='flex flex-wrap justify-center gap-2 mb-10'>
					{tabs.map(({ slug, label }) => {
						const active = category === slug;
						const count = slug
							? byCategory.find((c) => c.slug === slug)?.videos.length
							: videos?.length;
						return (
							<button
								key={label}
								type='button'
								onClick={() => choose(slug)}
								aria-pressed={active}
								className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
									active
										? 'bg-secondary-600 text-white shadow'
										: 'bg-white text-gray-700 hover:bg-secondary-50 border border-gray-200'
								}`}
							>
								{label}
								{videos && <span className={active ? 'text-white/80' : 'text-gray-400'}> {count}</span>}
							</button>
						);
					})}
				</nav>

				{videos === null ? (
					<div className='flex justify-center py-20'>
						<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-secondary-600' />
					</div>
				) : failed ? (
					<p className='text-center text-gray-600 py-16'>
						The videos could not be loaded. Please try again in a moment.
					</p>
				) : (
					<div>
						{shown
							.filter((c) => c.videos.length > 0)
							.map((c, i) => (
								<React.Fragment key={c.slug}>
									{/* An orange rule between Talks, Demonstrations and Teaching Moments */}
									{i > 0 && <hr className='my-14 border-0 h-0.5 bg-secondary-500' />}
									<section aria-labelledby={`media-${c.slug}`}>
										<div className='mb-6'>
											<h2 id={`media-${c.slug}`} className='text-2xl md:text-3xl font-bold text-gray-900'>
												{c.label}
											</h2>
											<p className='text-gray-600 mt-1'>{c.blurb}</p>
										</div>
										<VideoGrid videos={c.videos} onOpen={openVideo} />
									</section>
								</React.Fragment>
							))}
						{category && shown[0]?.videos.length === 0 && (
							<p className='text-center text-gray-600 py-16'>
								No {shown[0].label.toLowerCase()} yet. Check back soon.
							</p>
						)}
						{!category && videos.length === 0 && (
							<p className='text-center text-gray-600 py-16'>Videos are coming soon.</p>
						)}
					</div>
				)}

				{/* After the videos on phones and tablets */}
				<div className='lg:hidden mt-14'>
					<NewsletterCard source='media' heading='Get new videos and articles by email' />
				</div>
			</div>

			<aside aria-label='Newsletter' className='hidden lg:block'>
				<div className='sticky top-24'>
					<NewsletterCard source='media' heading='Get new videos and articles by email' />
				</div>
			</aside>
			</div>
			<AnimatePresence>
				{current && index >= 0 && (
					<VideoModal videos={list} index={index} onIndex={setIndex} onClose={closeVideo} />
				)}
			</AnimatePresence>
		</div>
	);
};

export default MediaPage;
