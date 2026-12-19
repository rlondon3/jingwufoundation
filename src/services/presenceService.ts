import api from './api';

export interface PresenceMember {
	id: number;
	name: string;
	username: string;
	email: string;
	avatar?: string | null;
	last_seen_at: string;
}

export interface Presence {
	/** Seen within the last online_minutes */
	online: PresenceMember[];
	/** Seen since midnight Pacific, most recent first */
	today: PresenceMember[];
	online_minutes: number;
}

export const presenceService = {
	/** "I have the site open": sent about once a minute while signed in */
	heartbeat: () => api.post('/me/heartbeat').then(() => undefined),
	/** Admin: who is online now and who was on today */
	get: () => api.get<Presence>('/admin/presence').then((r) => r.data),
};
