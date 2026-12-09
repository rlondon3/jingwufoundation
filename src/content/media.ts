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
/** The privacy-enhanced player: no YouTube cookies until the visitor presses play */
export const youtubeEmbedUrl = (id: string) =>
	`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
