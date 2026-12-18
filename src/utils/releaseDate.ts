/**
 * A Coming soon course's release date. The API sends it as "YYYY-MM-DD" or a
 * timestamp starting with that; only the day matters, read in local time so it
 * never shifts a day across time zones.
 */
export const parseReleaseDate = (value?: string | null): Date | null => {
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
	return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};

/** "2027-01-15..." -> "2027-01-15", for date inputs */
export const releaseDateValue = (value?: string | null) => /^\d{4}-\d{2}-\d{2}/.exec(value ?? '')?.[0] ?? '';

/**
 * "Coming Jan 15, 2027" while the release date is today or later; "Coming soon"
 * without one, or once it has passed and the course still isn't out.
 */
export const comingSoonLabel = (releaseDate?: string | null, now: Date = new Date()) => {
	const day = parseReleaseDate(releaseDate);
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	if (!day || day < today) return 'Coming soon';
	return `Coming ${day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
};
