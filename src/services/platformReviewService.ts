import api from './api';

export type PlatformReview = { id: number; name: string; location: string | null; rating: number | null; text: string; created_at: string };
export type PlatformReviews = { count: number; average: number | null; reviews: PlatformReview[] };
export type ReviewQuestion = { id: number; question_text: string; question_type: 'text' | 'yes_no'; is_required: boolean };
export type ReviewPrompt = { id: number; questions: ReviewQuestion[] } | null;
export type ReviewAnswer = { question_id: number; response_text?: string; response_boolean?: boolean };
export type AdminPlatformReview = {
	id: number;
	user_id: number | null;
	rating: number | null;
	text: string;
	is_published: boolean;
	// Feedback you received directly and added yourself (null: the member wrote it)
	received_via: ReceivedVia | null;
	received_on: string | null;
	author_name: string | null;
	share_consent: boolean;
	created_at: string;
	updated_at: string | null;
	name: string | null;
	username: string;
	email: string;
	answers: { question: string; text: string | null; yes: boolean | null }[];
};
export type ReceivedVia = 'email' | 'text' | 'in_person' | 'phone' | 'social' | 'other';
export const RECEIVED_VIA: { value: ReceivedVia; label: string }[] = [
	{ value: 'email', label: 'Email' },
	{ value: 'text', label: 'Text message' },
	{ value: 'in_person', label: 'In person' },
	{ value: 'phone', label: 'Phone call' },
	{ value: 'social', label: 'Social media' },
	{ value: 'other', label: 'Other' },
];
export type ReceivedFeedback = {
	text: string;
	author_name?: string;
	user_id?: number | null;
	rating?: number | null;
	received_via: ReceivedVia;
	received_on?: string | null;
	share_consent: boolean;
	publish: boolean;
};
export type ReviewRequest = {
	id: number;
	user_id: number;
	source: 'trigger' | 'admin';
	requested_at: string;
	snoozed_until: string | null;
	name: string | null;
	username: string;
};
export type AdminPlatformReviews = {
	reviews: AdminPlatformReview[];
	requests: ReviewRequest[];
	declined: number;
	questions: ReviewQuestion[];
	settings: { trigger_lessons: number };
};

export const platformReviewError = (err: unknown, fallback: string) =>
	(err as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

/**
 * Reviews of Jing Wu Pai E-Learning (shown on /elearning once published).
 * Members are asked on their dashboard: after the lessons set by the admin,
 * or when the admin asks them.
 */
const platformReviewService = {
	list: async (): Promise<PlatformReviews> => (await api.get('/platform-reviews')).data,
	prompt: async (): Promise<ReviewPrompt> => (await api.get('/me/platform-review/prompt')).data.request,
	submit: async (rating: number, text: string, answers: ReviewAnswer[]) => {
		await api.post('/me/platform-review', { rating, text, answers });
	},
	later: async () => {
		await api.post('/me/platform-review/later');
	},
	decline: async () => {
		await api.post('/me/platform-review/decline');
	},

	admin: async (): Promise<AdminPlatformReviews> => (await api.get('/admin/platform-reviews')).data,
	setTrigger: async (trigger_lessons: number) => (await api.put('/admin/platform-reviews/settings', { trigger_lessons })).data,
	addQuestion: async (q: { question_text: string; question_type: 'text' | 'yes_no'; is_required: boolean }) =>
		(await api.post('/admin/platform-reviews/questions', q)).data,
	removeQuestion: async (id: number) => {
		await api.delete(`/admin/platform-reviews/questions/${id}`);
	},
	ask: async (user_ids: number[]): Promise<{ asked: number }> => (await api.post('/admin/platform-reviews/requests', { user_ids })).data,
	cancelRequest: async (id: number) => {
		await api.delete(`/admin/platform-reviews/requests/${id}`);
	},
	setPublished: async (id: number, is_published: boolean) => (await api.put(`/admin/platform-reviews/${id}`, { is_published })).data,
	setConsent: async (id: number, share_consent: boolean) => (await api.put(`/admin/platform-reviews/${id}`, { share_consent })).data,
	addReceived: async (f: ReceivedFeedback) => (await api.post('/admin/platform-reviews/received', f)).data,
	remove: async (id: number) => {
		await api.delete(`/admin/platform-reviews/${id}`);
	},
};

export default platformReviewService;
