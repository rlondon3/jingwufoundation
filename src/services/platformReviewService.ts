import api from './api';

export type PlatformReview = { id: number; name: string; location: string | null; rating: number; text: string; created_at: string };
export type PlatformReviews = { count: number; average: number | null; reviews: PlatformReview[] };
export type MyPlatformReview = { id: number; rating: number; text: string; is_published: boolean; created_at: string } | null;
export type AdminPlatformReview = {
	id: number;
	user_id: number;
	rating: number;
	text: string;
	is_published: boolean;
	created_at: string;
	updated_at: string | null;
	name: string | null;
	username: string;
	email: string;
};

export const platformReviewError = (err: unknown, fallback: string) =>
	(err as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

/** Reviews of Jing Wu Pai E-Learning itself (shown on /elearning once you publish them) */
const platformReviewService = {
	list: async (): Promise<PlatformReviews> => (await api.get('/platform-reviews')).data,
	mine: async (): Promise<MyPlatformReview> => (await api.get('/me/platform-review')).data.review,
	save: async (rating: number, text: string): Promise<MyPlatformReview> => (await api.put('/me/platform-review', { rating, text })).data.review,
	adminList: async (): Promise<AdminPlatformReview[]> => (await api.get('/admin/platform-reviews')).data.reviews,
	setPublished: async (id: number, is_published: boolean) => (await api.put(`/admin/platform-reviews/${id}`, { is_published })).data,
	remove: async (id: number) => {
		await api.delete(`/admin/platform-reviews/${id}`);
	},
};

export default platformReviewService;
