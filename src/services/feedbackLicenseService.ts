import api from './api';

/**
 * Feedback license (rolls out 2027-01-01): members give first and last name,
 * art and years, and agree that feedback may be published as
 * "First L., Art, N years". Mirrors the backend's utilis/publicName.js.
 */

export const FEEDBACK_CONSENT_TEXT =
	'I agree that any feedback I send to the Jing Wu Foundation may be published in its advertising and promotional material, together with my first name, last initial, art and years of training.';

export const FEEDBACK_NOTICE_TEXT =
	'Feedback you send may be published with your first name, last initial, art and years of training.';

export const MAX_YEARS = 80;

const NAME = /^[\p{L}\p{M}](?:[\p{L}\p{M} '’-]*[\p{L}\p{M}])?$/u;
const URLISH = /(https?:\/\/|www\.|\.[a-z]{2,}(\/|\b))/i;

/** Same checks as the server, so mistakes show before sending */
export const nameError = (value: string, label: string): string | null => {
	const v = value.trim();
	if (!v) return `Please enter your ${label}.`;
	if ([...v].length < 2 || [...v].length > 40) return `Your ${label} must be 2 to 40 characters.`;
	if (/\d/.test(v)) return `Your ${label} can't contain numbers.`;
	if (URLISH.test(v)) return `Your ${label} can't be a web address.`;
	if (!NAME.test(v)) return `Your ${label} can only use letters, spaces, hyphens and apostrophes.`;
	return null;
};

export const artError = (value: string): string | null => {
	const v = value.trim();
	if ([...v].length < 2 || [...v].length > 120) return 'Please enter the art or arts you practice (2 to 120 characters).';
	if (URLISH.test(v) || /[<>]/.test(v)) return "The art you practice can't contain a web address or < >.";
	return null;
};

export const yearsError = (value: string): string | null => {
	const n = Number(value.trim());
	if (value.trim() === '' || !Number.isInteger(n) || n < 0 || n > MAX_YEARS) {
		return `Years of training must be a whole number from 0 to ${MAX_YEARS}.`;
	}
	return null;
};

export const profileError = (f: { first_name: string; last_name: string; art: string; years: string }) =>
	nameError(f.first_name, 'first name') || nameError(f.last_name, 'last name') || artError(f.art) || yearsError(f.years);

/** "Rich M., Taijiquan, 25 years" */
export const attributionPreview = (f: { first_name: string; last_name: string; art: string; years: string }) => {
	const first = f.first_name.trim();
	const initial = [...f.last_name.trim()][0];
	const years = Number(f.years);
	if (!first || !initial || !f.art.trim() || f.years.trim() === '') return '';
	return `${first} ${initial.toLocaleUpperCase()}., ${f.art.trim()}, ${years} ${years === 1 ? 'year' : 'years'}`;
};

export interface FeedbackProfile {
	required: boolean;
	terms_version: string;
	effective_date: string;
	first_name: string;
	last_name: string;
	art: string;
	years: number | null;
	feedback_consent: boolean;
	attribution: string | null;
}

export interface MessageTestimonialStatus {
	message_id: number;
	consent: 'before' | 'after' | 'no_consent';
	can_publish: boolean;
	reason: string | null;
	attribution: string | null;
	testimonials: { id: number; testimonial_text: string; course_id: number | null; live: boolean }[];
}

export const apiError = (error: unknown, fallback: string) =>
	(error as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

const feedbackLicenseService = {
	async profile(userId: number): Promise<FeedbackProfile> {
		return (await api.get(`/user/${userId}/feedback-profile`)).data;
	},
	async complete(
		userId: number,
		body: { first_name: string; last_name: string; art: string; years: number; feedback_consent: true; terms_accepted: true }
	): Promise<{ required: false; attribution: string; name: string }> {
		return (await api.put(`/user/${userId}/feedback-profile`, body)).data;
	},

	// Admin
	async attribution(userId: number) {
		return (await api.get(`/admin/users/${userId}/attribution`)).data as {
			public_name: string | null;
			attribution: string | null;
			feedback_consent: boolean;
			feedback_consent_at: string | null;
			terms_version: string | null;
			name_flagged: boolean;
		};
	},
	async setNameFlag(userId: number, flagged: boolean) {
		return (await api.put(`/admin/users/${userId}/name-flag`, { name_flagged: flagged })).data;
	},
	async messageStatus(conversationId: number): Promise<MessageTestimonialStatus[]> {
		return (await api.get('/admin/testimonials/messages', { params: { conversation_id: conversationId } })).data;
	},
	async publishMessage(messageId: number, excerpt: string, courseId: number | null) {
		return (await api.post('/admin/testimonials/from-message', { message_id: messageId, excerpt, course_id: courseId })).data;
	},
	async setTestimonialPublic(id: number, isPublic: boolean) {
		return (await api.put(`/admin/testimonials/${id}/public`, { is_public: isPublic })).data;
	},
	async termsEmailStatus() {
		return (await api.get('/admin/terms-update-email')).data as {
			terms_version: string;
			effective_date: string;
			pending: number;
			sent: number;
			last_sent_at: string | null;
			failed: number;
			email_configured: boolean;
			preview: { subject: string; text: string };
		};
	},
	async sendTermsEmail() {
		return (await api.post('/admin/terms-update-email/send', { confirm: true })).data as { sent: number; failed: number };
	},
};

export default feedbackLicenseService;
