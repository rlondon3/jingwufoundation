import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { mediaService, MediaVideo } from '../services/mediaService';
import {
	MEDIA_CATEGORIES,
	isMediaCategory,
	mediaCategoryLabel,
	youtubeEmbedUrl,
	youtubeThumbnail,
} from '../content/media';

const heroImage =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240646/lineage2_knxivv.jpg';

/**
 * A video as its YouTube still with a play button. The player itself loads
 * only when pressed: a page of embedded players would be slow, and YouTube
 * sets no cookies until then.
 */
const VideoCard = ({ video }: { video: MediaVideo }) => {
	const [playing, setPlaying] = useState(false);
	return (
		<article className='group bg-white rounded-lg shadow-sm overflow-hidden flex flex-col'>
			<div className='relative aspect-video bg-black'>
				{playing ? (
					<iframe
						src={youtubeEmbedUrl(video.youtube_id)}
						title={video.title}
						className='absolute inset-0 w-full h-full'
						allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
						referrerPolicy='strict-origin-when-cross-origin'
						allowFullScreen
					/>
				) : (
					<button
						type='button'
						onClick={() => setPlaying(true)}
						aria-label={`Play: ${video.title}`}
						className='absolute inset-0 w-full h-full focus:outline-none focus-visible:ring-4 focus-visible:ring-secondary-500'
					>
						<img
							src={youtubeThumbnail(video.youtube_id)}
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
					</button>
				)}
			</div>
			<div className='p-5 flex-1'>
				<p className='text-xs uppercase tracking-wide text-secondary-600 mb-1'>
					{mediaCategoryLabel(video.category)}
				</p>
				<h3 className='font-bold text-gray-900 leading-snug'>{video.title}</h3>
				{video.description && (
					<p className='mt-2 text-sm text-gray-600 whitespace-pre-line line-clamp-4'>
						{video.description}
					</p>
				)}
			</div>
		</article>
	);
};

const VideoGrid = ({ videos }: { videos: MediaVideo[] }) => (
	<div className='grid gap-6 sm:grid-cols-2 lg:grid-cols-3'>
		{videos.map((v) => (
			<VideoCard key={v.id} video={v} />
		))}
	</div>
);

const MediaPage = () => {
	const [params, setParams] = useSearchParams();
	const requested = params.get('category');
	const category = isMediaCategory(requested) ? requested : null;

	const [videos, setVideos] = useState<MediaVideo[] | null>(null);
	const [failed, setFailed] = useState(false);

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
			<Seo route='/media' />

			<div className='relative h-80 md:h-96 overflow-hidden'>
				<div
					className='absolute inset-0 bg-cover bg-center bg-no-repeat'
					style={{ backgroundImage: `url(${heroImage})` }}
				/>
				<div className='absolute inset-0 bg-black/75' />
				<div className='relative h-full flex items-center justify-center px-4'>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8 }}
						className='text-center text-white'
					>
						<h1 className='text-4xl md:text-5xl font-bold mb-4'>Media</h1>
						<p className='text-xl text-white/90 max-w-2xl mx-auto'>
							Talks, demonstrations and teaching moments from the Jing Wu Foundation
						</p>
					</motion.div>
				</div>
			</div>

			<div className='max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12'>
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
										<VideoGrid videos={c.videos} />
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
			</div>
		</div>
	);
};

export default MediaPage;
