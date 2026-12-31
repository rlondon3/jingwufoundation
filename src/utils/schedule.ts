/** Times set ahead (scheduled publishing), shown in the admin's own time zone */

/** "2026-12-23T09:00" in the browser's time zone, for <input type="datetime-local"> */
export const toLocalInput = (d: Date) => {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** "Tue, Dec 23, 9:00 AM PST" */
export const formatScheduled = (iso: string) =>
	new Date(iso).toLocaleString(undefined, {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		year: new Date(iso).getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
		hour: 'numeric',
		minute: '2-digit',
		timeZoneName: 'short',
	});
