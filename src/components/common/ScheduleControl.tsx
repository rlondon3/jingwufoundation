import React, { useState } from 'react';
import { CalendarClock, X } from 'lucide-react';
import { formatScheduled, toLocalInput } from '../../utils/schedule';

/** Tomorrow at 9:00, a sensible first suggestion */
const suggestion = () => {
	const d = new Date();
	d.setDate(d.getDate() + 1);
	d.setHours(9, 0, 0, 0);
	return toLocalInput(d);
};

const errorText = (e: unknown, fallback: string) =>
	(e as { response?: { data?: { error?: string } } })?.response?.data?.error || (e instanceof Error && e.message) || fallback;

interface ScheduleControlProps {
	/** The time already set (ISO), or null */
	scheduledAt: string | null | undefined;
	/** What happens then, e.g. "Publishes" or "Publishes and emails subscribers" */
	what: string;
	/** Button text, e.g. "Schedule" */
	action?: string;
	onSchedule: (atIso: string) => Promise<unknown>;
	onCancel: () => Promise<unknown>;
	disabled?: boolean;
	/** Extra controls next to the time (e.g. an "also email" checkbox) */
	children?: React.ReactNode;
}

/**
 * Set, change or cancel a time for something to go out. Times are in the
 * admin's own time zone (shown with it).
 */
const ScheduleControl: React.FC<ScheduleControlProps> = ({ scheduledAt, what, action = 'Schedule', onSchedule, onCancel, disabled, children }) => {
	const [editing, setEditing] = useState(false);
	const [value, setValue] = useState(() => (scheduledAt ? toLocalInput(new Date(scheduledAt)) : suggestion()));
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	const run = async (fn: () => Promise<unknown>) => {
		setBusy(true);
		setError('');
		try {
			await fn();
			setEditing(false);
		} catch (e) {
			setError(errorText(e, 'That did not work. Please try again.'));
		} finally {
			setBusy(false);
		}
	};

	const save = () => {
		const at = new Date(value);
		if (!value || Number.isNaN(at.getTime())) return setError('Choose a date and time');
		if (at.getTime() < Date.now() + 60000) return setError('Choose a time at least a minute from now');
		return run(() => onSchedule(at.toISOString()));
	};

	if (scheduledAt && !editing) {
		return (
			<div className='flex flex-wrap items-center gap-2 text-sm'>
				<span className='inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-blue-50 text-blue-800'>
					<CalendarClock className='w-4 h-4' />
					{what} {formatScheduled(scheduledAt)}
				</span>
				<button type='button' onClick={() => setEditing(true)} disabled={busy || disabled} className='text-secondary-600 hover:underline disabled:opacity-50'>
					Change
				</button>
				<button type='button' onClick={() => run(onCancel)} disabled={busy || disabled} className='text-gray-600 hover:underline disabled:opacity-50'>
					{busy ? 'Cancelling…' : 'Cancel schedule'}
				</button>
				{error && <span className='w-full text-red-600'>{error}</span>}
			</div>
		);
	}

	return (
		<div className='space-y-1 text-sm'>
			<div className='flex flex-wrap items-center gap-2'>
				<CalendarClock className='w-4 h-4 text-gray-500' />
				<input
					type='datetime-local'
					value={value}
					min={toLocalInput(new Date())}
					onChange={(e) => setValue(e.target.value)}
					aria-label={`${what} at`}
					className='px-2 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
				/>
				{children}
				<button
					type='button'
					onClick={save}
					disabled={busy || disabled}
					className='px-3 py-1 rounded-lg border border-secondary-500 text-secondary-600 hover:bg-secondary-50 disabled:opacity-50'
				>
					{busy ? 'Saving…' : action}
				</button>
				{editing && (
					<button type='button' onClick={() => setEditing(false)} className='p-1 text-gray-400 hover:text-gray-600' aria-label='Keep the current time'>
						<X className='w-4 h-4' />
					</button>
				)}
			</div>
			{error && <p className='text-red-600'>{error}</p>}
		</div>
	);
};

export default ScheduleControl;
