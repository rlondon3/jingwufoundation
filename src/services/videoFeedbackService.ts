import api from './api';

/** One practice video sent for review (yearly Series Pass) */
export interface VideoReview {
	id: number;
	month: string;
	created_at: string;
	note: string | null;
	youtube_url: string | null;
	/** Expiring play link for an uploaded video; null once removed */
	video_url: string | null;
	video_deleted: boolean;
	duration_seconds: number | null;
	reply_text: string | null;
	reply_youtube_url: string | null;
	reply_video_url: string | null;
	replied_at: string | null;
	/** Admin list only */
	user_id?: number;
	name?: string;
	email?: string;
}

export interface VideoFeedbackStatus {
	eligible: boolean;
	used: boolean;
	next_on: string;
	max_seconds: number;
	reviews: VideoReview[];
}

interface SignedUpload {
	cloud: string;
	api_key: string;
	folder: string;
	timestamp: number;
	type: string;
	signature: string;
}

export const MAX_VIDEO_SECONDS = 5 * 60;
const CHUNK = 20 * 1024 * 1024;

/** A video file's length in seconds, read in the browser */
export const videoDuration = (file: File) =>
	new Promise<number>((resolve, reject) => {
		const url = URL.createObjectURL(file);
		const v = document.createElement('video');
		v.preload = 'metadata';
		v.onloadedmetadata = () => {
			const d = v.duration;
			URL.revokeObjectURL(url);
			// Some recordings report Infinity until played; the server checks again
			resolve(Number.isFinite(d) ? d : 0);
		};
		v.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error('That file could not be read as a video.'));
		};
		v.src = url;
	});

/** One chunk to Cloudinary, with progress */
const sendChunk = (url: string, form: FormData, headers: Record<string, string>, onProgress: (loaded: number) => void) =>
	new Promise<Record<string, unknown>>((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open('POST', url);
		Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
		xhr.upload.onprogress = (e) => onProgress(e.loaded);
		xhr.onload = () => {
			let body: Record<string, unknown> = {};
			try {
				body = JSON.parse(xhr.responseText);
			} catch {
				/* empty */
			}
			if (xhr.status >= 200 && xhr.status < 300) resolve(body);
			else reject(new Error((body.error as { message?: string })?.message || `Upload failed (${xhr.status})`));
		};
		xhr.onerror = () => reject(new Error('The upload was interrupted. Please try again.'));
		xhr.send(form);
	});

export const videoFeedbackService = {
	get: async (): Promise<VideoFeedbackStatus> => (await api.get('/video-feedback')).data,

	/**
	 * Upload a video straight into private storage (in 20 MB pieces, so large
	 * phone videos work). Returns its id for submit/reply.
	 */
	upload: async (file: File, onProgress: (fraction: number) => void): Promise<string> => {
		const signed: SignedUpload = (await api.post('/video-feedback/upload')).data;
		const url = `https://api.cloudinary.com/v1_1/${signed.cloud}/video/upload`;
		const uploadId = `vf-${Date.now()}-${Math.random().toString(36).slice(2)}`;
		let result: Record<string, unknown> = {};
		for (let start = 0; start < file.size; start += CHUNK) {
			const end = Math.min(start + CHUNK, file.size);
			const form = new FormData();
			form.append('file', file.slice(start, end), file.name);
			form.append('api_key', signed.api_key);
			form.append('folder', signed.folder);
			form.append('timestamp', String(signed.timestamp));
			form.append('type', signed.type);
			form.append('signature', signed.signature);
			const headers: Record<string, string> =
				file.size > CHUNK ? { 'X-Unique-Upload-Id': uploadId, 'Content-Range': `bytes ${start}-${end - 1}/${file.size}` } : {};
			result = await sendChunk(url, form, headers, (loaded) => onProgress((start + loaded) / file.size));
		}
		onProgress(1);
		if (!result.public_id) throw new Error('The upload did not finish. Please try again.');
		return String(result.public_id);
	},

	submit: async (body: { youtube_url?: string; video_id?: string; note?: string }): Promise<VideoReview> =>
		(await api.post('/video-feedback', body)).data.review,

	adminList: async (): Promise<VideoReview[]> => (await api.get('/admin/video-feedback')).data.reviews,
	reply: async (id: number, body: { text?: string; youtube_url?: string; video_id?: string }): Promise<VideoReview> =>
		(await api.post(`/admin/video-feedback/${id}/reply`, body)).data.review,
	deleteVideo: async (id: number): Promise<VideoReview> => (await api.delete(`/admin/video-feedback/${id}/video`)).data.review,
};

export const feedbackError = (err: unknown, fallback: string) =>
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	(err as any)?.response?.data?.error || (err as Error)?.message || fallback;
