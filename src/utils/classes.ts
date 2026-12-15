/** Shared by the classes page and its server-rendered copy (server/body.ts). */

/** Where in-person classes meet; used in headings and search descriptions */
export const IN_PERSON_AREAS = 'Shasta Lake and Sacramento, CA';

export type BillingPeriod = 'month' | 'session' | 'once';

const PERIOD_SUFFIX: Record<BillingPeriod, string> = {
	month: ' / month',
	session: ' / session',
	once: '',
};

export const BILLING_PERIOD_LABELS: Record<BillingPeriod, string> = {
	month: 'Per month',
	session: 'Per session',
	once: 'One-time',
};

/** "$80.00 / month" */
export const classPriceLabel = (price: unknown, period?: string | null): string => {
	const amount = `$${Number(price ?? 0).toFixed(2)}`;
	return amount + (PERIOD_SUFFIX[(period as BillingPeriod) ?? 'month'] ?? PERIOD_SUFFIX.month);
};

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export interface SessionLike {
	day_of_week?: string | null;
	start_time?: string | null;
	end_time?: string | null;
}

/** Sessions with a day and times, Monday first */
export const sortedSessions = <T extends SessionLike>(sessions?: T[] | null): T[] =>
	(sessions ?? [])
		.filter((s) => s && s.day_of_week && s.start_time && s.end_time)
		.sort(
			(a, b) =>
				DAYS.indexOf(String(a.day_of_week).toLowerCase()) - DAYS.indexOf(String(b.day_of_week).toLowerCase()) ||
				String(a.start_time).localeCompare(String(b.start_time))
		);

/** A YouTube / Vimeo page address as an embeddable player address (the class video) */
export const convertToEmbedUrl = (url: string) => {
	// YouTube watch URL
	if (url.includes('youtube.com/watch?v=')) {
		const videoId = url.split('v=')[1]?.split('&')[0];
		return `https://www.youtube.com/embed/${videoId}`;
	}
	// YouTube short URL
	if (url.includes('youtu.be/')) {
		const videoId = url.split('youtu.be/')[1]?.split('?')[0];
		return `https://www.youtube.com/embed/${videoId}`;
	}
	// Vimeo
	if (url.includes('vimeo.com/') && !url.includes('player.vimeo.com')) {
		const videoId = url.split('vimeo.com/')[1]?.split('?')[0];
		return `https://player.vimeo.com/video/${videoId}`;
	}
	// Already an embed address, or another format
	return url;
};
