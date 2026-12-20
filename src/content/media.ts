import { courseSlug } from '../seo/courses';

/**
 * The /media page's video categories. The slug is what the backend stores
 * (media_videos.category) and what ?category= in the address takes.
 */
export const MEDIA_CATEGORIES = [
	{
		slug: 'talks',
		label: 'Talks',
		blurb: 'Lectures, interviews and conversations on the internal arts.',
	},
	{
		slug: 'demonstrations',
		label: 'Demonstrations',
		blurb: 'Forms, weapons and applications shown at full intent.',
	},
	{
		slug: 'teaching-moments',
		label: 'Teaching Moments',
		blurb: 'Corrections, drills and explanations from class.',
	},
] as const;

export type MediaCategory = (typeof MEDIA_CATEGORIES)[number]['slug'];

export const mediaCategoryLabel = (slug: string) =>
	MEDIA_CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;

export const isMediaCategory = (slug: unknown): slug is MediaCategory =>
	MEDIA_CATEGORIES.some((c) => c.slug === slug);

/** YouTube's still for a video; hqdefault exists for every video, maxres doesn't */
export const youtubeThumbnail = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeWatchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
/** The video id in a YouTube link (watch, youtu.be, shorts, embed or live), or null */
export const youtubeIdFrom = (url?: string | null): string | null => {
	if (!url) return null;
	const m = url.match(
		/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
	);
	return m ? m[1] : null;
};

/** The privacy-enhanced player: no YouTube cookies until the visitor presses play */
export const youtubeEmbedUrl = (id: string) =>
	`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;

/*
 * Uploaded videos (Cloudinary). The stored address is the original upload;
 * Cloudinary makes the versions below from it on first request:
 * - a poster: a still from 10% into the video, as a JPEG
 * - playback: MP4 at automatic quality, so .mov and other formats play in
 *   every browser
 */
const withTransform = (url: string, transform: string, ext: string) =>
	url.replace('/video/upload/', `/video/upload/${transform}/`).replace(/\.[a-z0-9]+$/i, `.${ext}`);

export const cloudinaryPoster = (url: string) => withTransform(url, 'so_10p,w_640,c_limit,q_auto', 'jpg');
export const cloudinaryPlayback = (url: string) => withTransform(url, 'q_auto', 'mp4');

interface VideoLike {
	source?: 'youtube' | 'cloudinary';
	youtube_id?: string | null;
	video_url?: string | null;
}

export const isUploadedVideo = (v: VideoLike) => v.source === 'cloudinary' && !!v.video_url;

/** The card's still: YouTube's thumbnail, or a frame from an upload */
export const videoThumbnail = (v: VideoLike) =>
	isUploadedVideo(v) ? cloudinaryPoster(v.video_url!) : youtubeThumbnail(v.youtube_id ?? '');

/** Where the video can be watched outside the media page */
export const videoWatchUrl = (v: VideoLike) =>
	isUploadedVideo(v) ? cloudinaryPlayback(v.video_url!) : youtubeWatchUrl(v.youtube_id ?? '');

/**
 * Each video's own address, to share: /media/12-push-hands-demonstration.
 * The number finds the video, so the link keeps working if it's renamed
 * (the old wording redirects to the new).
 */
export const mediaVideoPath = (v: { id: number | string; title: string }) => {
	const slug = courseSlug(v.title);
	return `/media/${v.id}${slug ? `-${slug}` : ''}`;
};

/** The video id in a /media/:video segment ("12-push-hands" or "12"), if any */
export const mediaVideoIdFromParam = (param: string): number | null => {
	const m = /^(\d+)(?:-|$)/.exec(param);
	return m ? Number(m[1]) : null;
};
