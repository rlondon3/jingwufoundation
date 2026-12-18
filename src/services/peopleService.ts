import api from './api';

/** One person, merged across every table that holds an email (admin only) */
export interface Person {
	key: string;
	email: string;
	emails: string[];
	name: string | null;
	member: { id: number; joined: string; active: boolean } | null;
	newsletter: 'subscribed' | 'unsubscribed' | null;
	learning_interest: string | null;
	ebooks: { resource_id: number; title: string | null; at: string; how: 'stripe' | 'paypal' | 'gift' | 'member' }[];
	courses: { title: string; at: string }[];
	classes: { title: string; status: string; at: string }[];
	bookings: { type: string; status: string; at: string }[];
	feedback: { resource_id: number; title: string; status: string; at: string }[];
	/** Ebooks they bought that they haven't been asked about */
	not_asked: { resource_id: number; title: string | null }[];
	first_seen: string | null;
	last_activity: string | null;
}

const peopleService = {
	list: async (): Promise<Person[]> => (await api.get('/admin/people')).data,
};

export default peopleService;
