import api from './api';
import type { FeaturedFeedback } from './guidedFeedbackService';

/**
 * Reader feedback for publications (ebooks), on the course feedback pattern:
 * the admin emails buyers a private link, readers answer and get a one-time
 * discount code, and featured answers show on the publication page.
 */

export const DEFAULT_PUBLICATION_HEADING = 'What readers have said';
export const DEFAULT_READER_DISCOUNT = 20;

export interface PublicationFeatured extends FeaturedFeedback {
	/** False until any reader has answered: then the page shows nothing */
	has_feedback: boolean;
}

export interface PublicationQuestion {
	id: number;
	question_text: string;
	question_type: 'text' | 'yes_no';
	is_required: boolean;
	display_order?: number;
}

/** A question in the ebook editor's draft (no id until saved) */
export type DraftQuestion = Omit<PublicationQuestion, 'id'> & { id?: number };

export interface ReaderForm {
	resource_id: number;
	title: string;
	discount_percent: number;
	completed: boolean;
	questions: PublicationQuestion[];
	coupon_code?: string;
	coupon_expires_at?: string;
}

export interface ReaderAnswer {
	question_id: number;
	response_text?: string;
	response_boolean?: boolean;
}

export interface FeedbackRequest {
	id: number;
	email: string;
	discount_percent: number;
	sent_at: string | null;
	email_error: string | null;
	completed_at: string | null;
	reviewer_name: string | null;
	coupon_code: string | null;
	coupon_expires_at: string | null;
	coupon_redeemed_at: string | null;
	created_at: string;
}

export interface FeedbackResponse {
	id: number;
	question_id: number;
	question_text: string;
	question_type: 'text' | 'yes_no';
	response_text: string | null;
	response_boolean: boolean | null;
	is_featured: boolean;
	reviewer_name: string | null;
	email: string;
	completed_at: string;
}

/**
 * "Ask for feedback" on a Shop purchases row: the Reader feedback card opens
 * its Invite tab with that publication and email ticked.
 */
export const REQUEST_FEEDBACK_EVENT = 'request-reader-feedback';
export const requestReaderFeedback = (resourceId: number, email: string) =>
	window.dispatchEvent(new CustomEvent(REQUEST_FEEDBACK_EVENT, { detail: { resourceId, email } }));

/** The server's message, when it sent one */
export const apiError = (error: unknown, fallback: string) =>
	(error as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

const publicationFeedbackService = {
	// Public
	featured: async (resourceId: number): Promise<PublicationFeatured> =>
		(await api.get(`/resources/${resourceId}/featured-feedback`)).data,
	readerForm: async (token: string): Promise<ReaderForm> =>
		(await api.get(`/reader-feedback/${encodeURIComponent(token)}`)).data,
	submit: async (
		token: string,
		name: string,
		answers: ReaderAnswer[]
	): Promise<{ coupon_code: string | null; coupon_expires_at?: string; discount_percent: number }> =>
		(await api.post(`/reader-feedback/${encodeURIComponent(token)}`, { name, answers })).data,

	// Admin
	questions: async (resourceId: number): Promise<PublicationQuestion[]> =>
		(await api.get(`/admin/resources/${resourceId}/feedback/questions`)).data,
	addQuestion: async (resourceId: number, q: Omit<PublicationQuestion, 'id'>) =>
		(await api.post(`/admin/resources/${resourceId}/feedback/questions`, q)).data as PublicationQuestion,
	updateQuestion: async (id: number, q: Partial<PublicationQuestion>) =>
		(await api.put(`/admin/publication-feedback/questions/${id}`, q)).data as PublicationQuestion,
	removeQuestion: async (id: number) => api.delete(`/admin/publication-feedback/questions/${id}`),

	/**
	 * Save the ebook editor's draft: remove dropped questions, add new ones,
	 * update changed ones, and store the order shown.
	 */
	syncQuestions: async (resourceId: number, before: PublicationQuestion[], after: DraftQuestion[]) => {
		const kept = new Set(after.filter((q) => q.id).map((q) => q.id));
		for (const q of before) if (!kept.has(q.id)) await publicationFeedbackService.removeQuestion(q.id);
		for (const [i, q] of after.entries()) {
			const text = q.question_text.trim();
			if (text.length < 3) continue;
			if (!q.id) {
				const created = await publicationFeedbackService.addQuestion(resourceId, {
					question_text: text,
					question_type: q.question_type,
					is_required: q.is_required,
				});
				await publicationFeedbackService.updateQuestion(created.id, { display_order: i });
				continue;
			}
			const old = before.find((b) => b.id === q.id);
			if (
				!old ||
				old.question_text !== text ||
				old.question_type !== q.question_type ||
				old.is_required !== q.is_required ||
				old.display_order !== i
			) {
				await publicationFeedbackService.updateQuestion(q.id, {
					question_text: text,
					question_type: q.question_type,
					is_required: q.is_required,
					display_order: i,
				});
			}
		}
	},

	requests: async (resourceId: number): Promise<FeedbackRequest[]> =>
		(await api.get(`/admin/resources/${resourceId}/feedback/requests`)).data,
	send: async (
		resourceId: number,
		body: { emails: string[]; discount_percent: number; personal_note: string }
	): Promise<{ results: { email: string; ok: boolean; error?: string }[] }> =>
		(await api.post(`/admin/resources/${resourceId}/feedback/requests`, body)).data,
	resend: async (requestId: number) => api.post(`/admin/publication-feedback/requests/${requestId}/resend`),
	issueCode: async (requestId: number) => api.post(`/admin/publication-feedback/requests/${requestId}/issue-code`),
	removeRequest: async (requestId: number) => api.delete(`/admin/publication-feedback/requests/${requestId}`),

	responses: async (resourceId: number): Promise<FeedbackResponse[]> =>
		(await api.get(`/admin/resources/${resourceId}/feedback/responses`)).data,
	setFeatured: async (responseId: number, is_featured: boolean) =>
		api.put(`/admin/publication-feedback/responses/${responseId}/featured`, { is_featured }),
	setHeading: async (resourceId: number, heading: string) =>
		api.put(`/admin/resources/${resourceId}/feedback/featured-heading`, { heading }),
};

export default publicationFeedbackService;
