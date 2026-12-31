import api from './api';

/** The signed-in student's Series membership */
export interface Membership {
	status: string;
	/** The Pass gives access right now (paying, or cancelled with paid time left) */
	has_access: boolean;
	provider: 'stripe' | 'paypal' | 'granted';
	current_period_end: string;
	/** Cancelled: no more renewals; access lasts until current_period_end */
	cancel_at_period_end: boolean;
	price_cents: number;
	plan: 'monthly' | 'yearly';
}

/** A course a monthly member chose: it opens a module a month while it's current */
export interface PassCourseChoice {
	course_id: number;
	title: string;
	released_modules: number;
	module_count: number;
	next_release_at: string | null;
	is_current: boolean;
}

export interface PassCourses {
	choices: PassCourseChoice[];
	switches_left: number;
	next_switch_at: string | null;
}

export interface MembershipInfo {
	/** Monthly plan open to new members (enabled, with a price) */
	available: boolean;
	price_cents: number;
	yearly_available: boolean;
	yearly_price_cents: number;
	/** Course pages offer the yearly Pass next to buying the course (admin switch, and yearly offered) */
	yearly_on_courses?: boolean;
	/** The automatic renewal terms shown next to the Join buttons, word for word what a member agrees to */
	renewal_terms?: { monthly: string | null; yearly: string | null };
	membership: Membership | null;
	/** Monthly members only */
	courses: PassCourses | null;
	/** Monthly members only: the one Series they picked, and when they may switch it */
	series: SeriesPick | null;
}

export interface SeriesPick {
	course_id: number | null;
	title: string | null;
	picked_at: string | null;
	/** Set while a switch isn't allowed yet (once a month) */
	next_switch_at: string | null;
	/** Series they switched away from: open as far as released while theirs; picking one again opens it all */
	kept: number[];
}

export interface AdminMember {
	user_id: number;
	name: string;
	email: string;
	status: string;
	provider: 'stripe' | 'paypal' | 'granted';
	current_period_end: string;
	cancel_at_period_end: boolean;
	price_cents: number;
	has_access: boolean;
	created_at: string;
}

export interface AdminMembership {
	enabled: boolean;
	price_cents: number;
	available: boolean;
	yearly_price_cents: number;
	yearly_available: boolean;
	yearly_on_courses: boolean;
	members: AdminMember[];
}

/** "$29" or "$29.50" */
export { SIGNUPS_CLOSED_NOTE } from '../content/seriesPass';

/** A plan picked on /elearning before signing up: the dashboard opens on it, ready to pay */
export const PENDING_JOIN_KEY = 'passJoin';

export const formatPrice = (cents: number) =>
	`$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;

export const formatDate = (iso: string) =>
	new Date(iso).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

export const membershipError = (err: unknown, fallback: string) =>
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	(err as any)?.response?.data?.error || fallback;

export const membershipService = {
	get: async (): Promise<MembershipInfo> => (await api.get('/membership')).data,
	/** Opens the provider's payment page */
	checkout: async (provider: 'stripe' | 'paypal', plan: 'monthly' | 'yearly' = 'monthly'): Promise<void> => {
		// Only the Join buttons call this, and they open once the renewal terms are agreed to
		const { url } = (await api.post('/membership/checkout', { provider, plan, renewal_consent: true })).data;
		window.location.href = url;
	},
	confirm: async (params: { session_id?: string; subscription_id?: string }): Promise<Membership | null> =>
		(await api.post('/membership/confirm', params)).data.membership,
	cancel: async (): Promise<Membership | null> => (await api.post('/membership/cancel')).data.membership,
	resume: async (): Promise<Membership | null> => (await api.post('/membership/resume')).data.membership,
	/** Monthly: choose (or switch to) the course the Pass opens a module a month */
	chooseCourse: async (courseId: number): Promise<PassCourses> =>
		(await api.post('/membership/courses', { course_id: courseId })).data,
	/** Monthly: pick (or switch) the one Series the Pass opens */
	pickSeries: async (courseId: number): Promise<SeriesPick> =>
		(await api.post('/membership/series', { course_id: courseId })).data,
	/** Admin: give a member a Monthly Pass until a day (YYYY-MM-DD), no payment */
	give: async (userId: number, until: string): Promise<Membership> =>
		(await api.post('/admin/membership/grant', { user_id: userId, until })).data.membership,
	/** Admin: end a Pass they gave */
	removeGiven: async (userId: number): Promise<void> => {
		await api.delete(`/admin/membership/grant/${userId}`);
	},

	adminGet: async (): Promise<AdminMembership> => (await api.get('/admin/membership')).data,
	adminSave: async (changes: {
		enabled?: boolean;
		price_cents?: number;
		yearly_price_cents?: number;
		yearly_on_courses?: boolean;
	}): Promise<AdminMembership> =>
		(await api.put('/admin/membership', changes)).data,
};
