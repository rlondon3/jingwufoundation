import api from './api';

export interface PlaylistVideo {
	id: number;
	playlist_id: number;
	title: string;
	description?: string | null;
	/** A link shown with the video, e.g. to its article; link_label is the button text */
	link_url?: string | null;
	link_label?: string | null;
	source: 'youtube' | 'cloudinary';
	/** Null when the video is locked for this student */
	youtube_id: string | null;
	/** Students, uploaded videos: an expiring link to the private copy (null when locked) */
	play_url?: string | null;
	poster_url?: string | null;
	/** Admin only: the Cloudinary address the video was added from */
	video_url?: string | null;
	/** Admin only, uploads: seconds into the video the thumbnail is taken from (2 = the title card) */
	thumb_offset?: number | string;
	duration?: number | string | null;
	/** Admin only, uploads: frames to pick the thumbnail from */
	still_choices?: { at: number; url: string }[];
	thumbnail_url: string;
	locked?: boolean;
	/** Locked until the student gives the course feedback that's due (a Series with blocking feedback) */
	feedback_required?: boolean;
	is_featured?: boolean;
	/** Admin only: hidden from students until this time */
	publish_at?: string | null;
	position?: number;
	created_at?: string;
}

export interface StudentPlaylist {
	id: number;
	title: string;
	description?: string | null;
	free_count: number;
	unlocked: boolean;
	locked_count: number;
	/** Friends who signed up through this student's link but haven't confirmed yet */
	pending_invites: number;
	/** After the free videos: invite a friend to unlock (true), or a preview of the Series Pass (false) */
	invites: boolean;
	/** The published Series this playlist previews, if any */
	series: { id: number; title: string; is_current?: boolean } | null;
	videos: PlaylistVideo[];
	/** Articles placed in the playlist, each after a video (null: at the start) */
	articles: PlaylistArticle[];
}

/** An article in a playlist, among its videos */
export interface PlaylistArticle {
	id: number;
	title: string;
	slug: string;
	excerpt: string;
	/** The article's banner, shown as its thumbnail */
	banner_image?: string | null;
	banner_focus?: string | null;
	after_video_id: number | null;
	/** A Series Pass article, for a student without the Pass */
	locked: boolean;
}

export interface AdminPlaylist {
	id: number;
	title: string;
	description?: string | null;
	free_count: number;
	status: 'draft' | 'published';
	unlock_count: number;
	/** After the free videos: invite a friend to unlock (true), or a preview of the Series Pass (false) */
	invites_enabled: boolean;
	videos: PlaylistVideo[];
	/** The Series it belongs to: its videos come from that Series' video lessons */
	course_id?: number | null;
	series_title?: string | null;
	/** Articles placed in the playlist (written in Articles), each after a video or at the start */
	articles?: AdminPlaylistArticle[];
	created_at?: string;
}

export interface AdminPlaylistArticle {
	id: number;
	title: string;
	slug: string;
	status: 'draft' | 'published';
	visibility: 'public' | 'signed_in' | 'series_pass';
	after_video_id: number | null;
}

export interface NewPlaylistVideo {
	/** A YouTube link or embed code */
	link?: string;
	/** Or: the address of a video uploaded to Cloudinary */
	video_url?: string;
	/** True when video_url was uploaded just for this playlist: it's moved to private storage, not copied */
	uploaded?: boolean;
	title: string;
	description?: string;
	link_url?: string;
	link_label?: string;
	/** Hidden from students until this time (null: shown now) */
	publish_at?: string | null;
}

/** A video uploaded since the student last opened the bell */
export interface NewVideo {
	id: number;
	title: string;
	playlist_id: number;
	playlist_title: string;
	uploaded_at: string;
}

export interface InviteStatus {
	needs_confirmation: boolean;
	email: string;
	playlist_title: string | null;
}

export const playlistService = {
	// Students
	/** A fresh play link for a private video (the one sent runs out after 20 minutes) */
	freshPlayUrl: async (videoId: number): Promise<string | null> =>
		((await api.get(`/playlist-videos/${videoId}/play-url`)).data as { play_url?: string }).play_url ?? null,

	getForStudent: async (): Promise<{ playlists: StudentPlaylist[]; featured_video_id: number | null }> => {
		const data = (await api.get('/playlists')).data;
		// Locked YouTube stills come from the API itself, as a path
		const base = (api.defaults.baseURL || '').replace(/\/$/, '');
		for (const p of data.playlists) {
			for (const v of p.videos) if (v.thumbnail_url.startsWith('/')) v.thumbnail_url = base + v.thumbnail_url;
		}
		return data;
	},
	/** New videos for the bell: how many, and the newest few */
	newVideos: async (): Promise<{ count: number; videos: NewVideo[] }> => (await api.get('/playlists/new')).data,
	/** The student opened the bell */
	markVideosSeen: async (): Promise<void> => {
		await api.post('/playlists/seen');
	},
	getInvite: async (playlistId: number): Promise<{ code: string; url: string }> =>
		(await api.post(`/playlists/${playlistId}/invite`)).data,
	inviteInfo: async (code: string): Promise<{ playlist_title: string; inviter_first_name: string }> =>
		(await api.get(`/invites/${encodeURIComponent(code)}`)).data,
	verifyEmail: async (token: string): Promise<{ verified: boolean; unlocked_playlist: string | null }> =>
		(await api.post('/user/verify-email', { token })).data,
	inviteStatus: async (): Promise<InviteStatus> => (await api.get('/user/invite-status')).data,
	resendConfirmation: async (): Promise<{ sent: boolean; verified?: boolean }> =>
		(await api.post('/user/resend-confirmation')).data,

	// Admin
	getAll: async (): Promise<AdminPlaylist[]> => (await api.get('/admin/playlists')).data,
	create: async (p: { title: string; description?: string; free_count?: number }): Promise<AdminPlaylist> =>
		(await api.post('/admin/playlists', p)).data,
	update: async (
		id: number,
		changes: Partial<Pick<AdminPlaylist, 'title' | 'description' | 'free_count' | 'status' | 'invites_enabled'>>
	): Promise<AdminPlaylist> => (await api.put(`/admin/playlists/${id}`, changes)).data,
	remove: async (id: number): Promise<void> => {
		await api.delete(`/admin/playlists/${id}`);
	},
	addVideo: async (playlistId: number, video: NewPlaylistVideo): Promise<PlaylistVideo> =>
		(await api.post(`/admin/playlists/${playlistId}/videos`, video)).data,
	updateVideo: async (
		id: number,
		changes: { thumb_offset?: number; playlist_id?: number } & Partial<NewPlaylistVideo>
	): Promise<PlaylistVideo> =>
		(await api.put(`/admin/playlist-videos/${id}`, changes)).data,
	removeVideo: async (id: number): Promise<void> => {
		await api.delete(`/admin/playlist-videos/${id}`);
	},
	/** An article's place among the playlist's videos: after this video, or at the start (null) */
	placeArticle: async (playlistId: number, articleId: number, afterVideoId: number | null): Promise<void> => {
		await api.put(`/admin/playlists/${playlistId}/articles/${articleId}`, { after_video_id: afterVideoId });
	},
	/** Take an article out of the playlist; the article itself is kept */
	unlinkArticle: async (playlistId: number, articleId: number): Promise<void> => {
		await api.delete(`/admin/playlists/${playlistId}/articles/${articleId}`);
	},
	/** "Turn into a Series": a new unpublished Series made from the playlist (marked Now teaching) */
	makeSeries: async (playlistId: number): Promise<{ course_id: number; module_id: number; lessons: number }> =>
		(await api.post(`/admin/playlists/${playlistId}/make-series`)).data,

	/** "Make a playlist" from a Series: a draft playlist that follows it */
	makeForSeries: async (courseId: number | string): Promise<{ id: number; title: string }> =>
		(await api.post(`/admin/courses/${courseId}/playlist`)).data,

	/** "Start from a playlist": its videos become lessons of the Series, which it then follows */
	toSeries: async (playlistId: number, courseId: number | string): Promise<{ module_id: number; lessons: number }> =>
		(await api.post(`/admin/playlists/${playlistId}/series`, { course_id: Number(courseId) })).data,
	reorder: async (playlistId: number, order: number[]): Promise<void> => {
		await api.put(`/admin/playlists/${playlistId}/order`, { order });
	},
	setFeatured: async (videoId: number | null): Promise<void> => {
		await api.put('/admin/playlist-featured', { video_id: videoId });
	},
};

/** The server's message for a failed request, or a fallback */
export const playlistError = (err: unknown, fallback: string): string =>
	(err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? fallback;
