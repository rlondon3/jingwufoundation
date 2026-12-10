import api from './api';
import type { MediaCategory } from '../content/media';

export interface MediaVideo {
	id: number;
	/** youtube: plays from YouTube; cloudinary: a file uploaded to Cloudinary */
	source: 'youtube' | 'cloudinary';
	youtube_id: string | null;
	video_url: string | null;
	title: string;
	description?: string | null;
	category: MediaCategory;
	status?: 'draft' | 'published';
	published_at?: string | null;
	created_at?: string;
	updated_at?: string;
}

export interface VideoLookup {
	youtube_id: string;
	title: string | null;
	channel: string | null;
}

export interface NewVideo {
	/** A YouTube link, an <iframe> embed code, or the bare video id */
	link?: string;
	/** Or: the address of a video uploaded to Cloudinary */
	video_url?: string;
	title?: string;
	description?: string;
	category: MediaCategory;
	status: 'draft' | 'published';
}

export type VideoChanges = Partial<Pick<MediaVideo, 'title' | 'description' | 'category' | 'status'>>;

export const mediaService = {
	getPublished: async (category?: MediaCategory): Promise<MediaVideo[]> =>
		(await api.get('/media/videos', { params: category ? { category } : undefined })).data,

	// Admin
	getAll: async (): Promise<MediaVideo[]> => (await api.get('/admin/media/videos')).data,
	lookup: async (link: string): Promise<VideoLookup> =>
		(await api.post('/admin/media/lookup', { link })).data,
	create: async (video: NewVideo): Promise<MediaVideo> =>
		(await api.post('/admin/media/videos', video)).data,
	update: async (id: number, changes: VideoChanges): Promise<MediaVideo> =>
		(await api.put(`/admin/media/videos/${id}`, changes)).data,
	remove: async (id: number): Promise<void> => {
		await api.delete(`/admin/media/videos/${id}`);
	},
};

/** The server's message for a failed request, or a fallback */
export const mediaError = (err: unknown, fallback: string): string =>
	(err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? fallback;
