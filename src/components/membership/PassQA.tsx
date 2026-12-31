import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle, Loader2, MessageCircleQuestion, X } from 'lucide-react';
import api from '../../services/api';
import { membershipError } from '../../services/membershipService';
import FeedbackScope from './FeedbackScope';

import FeedbackNotice from '../feedbackLicense/FeedbackNotice';
/** The Series Pass's monthly Q&A session (Written Guidance) */
export interface PassQaStatus {
	eligible: boolean;
	plan?: 'monthly' | 'yearly' | null;
	/** Not a member: whether the Series Pass is open to join (off = free period) */
	pass_open?: boolean;
	used?: boolean;
	/** 'YYYY-MM-DD': when the next one opens */
	next_on?: string;
}

export const nextOn = (day?: string) =>
	day ? new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric' }) : 'next month';

export const usePassQa = () => {
	const [status, setStatus] = useState<PassQaStatus | null>(null);
	const load = useCallback(() => {
		api
			.get('/membership/qa')
			.then((r) => setStatus(r.data))
			.catch(() => setStatus(null));
	}, []);
	useEffect(load, [load]);
	return { status, setStatus, reload: load };
};

const FIELD = 'w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500';

/** The questions form: up to 5 written questions, answered in Messages */
export const PassQAModal = ({
	onClose,
	onSent,
	initialQuestion,
	fromMessageId,
}: {
	onClose: () => void;
	onSent: (s: PassQaStatus) => void;
	/** A message flagged as a feedback request: it becomes question 1 */
	initialQuestion?: string;
	fromMessageId?: number;
}) => {
	const [form, setForm] = useState({ current_level: '', practice_duration: '', main_challenges: '', additional_context: '' });
	const [questions, setQuestions] = useState([(initialQuestion || '').slice(0, 2000), '', '', '', '']);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sent, setSent] = useState(false);
	const asked = questions.filter((q) => q.trim()).length;

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!asked) return setError('Write at least one question.');
		setBusy(true);
		setError(null);
		try {
			const { data } = await api.post('/membership/qa', {
				...form,
				questions,
				...(fromMessageId ? { from_message_id: fromMessageId } : {}),
			});
			setSent(true);
			onSent(data);
		} catch (err) {
			setError(membershipError(err, 'Could not send your questions. Please try again.'));
		} finally {
			setBusy(false);
		}
	};

	return createPortal(
		<div
			className='fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4'
			role='dialog'
			aria-modal='true'
			aria-labelledby='pass-qa-title'
			onClick={onClose}
			// Keys stay here (a video window behind listens for arrows and Escape)
			onKeyDown={(e) => {
				e.stopPropagation();
				if (e.key === 'Escape') onClose();
			}}
		>
			<div className='w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-white text-gray-900 shadow-xl' onClick={(e) => e.stopPropagation()}>
				<div className='flex items-start justify-between gap-4 border-b border-gray-200 p-5'>
					<div>
						<h2 id='pass-qa-title' className='m-0 text-lg font-semibold'>
							Your monthly Q&amp;A session
						</h2>
						<p className='m-0 mt-1 text-sm text-gray-600'>
							Up to 5 written questions. You'll get a written answer in Messages within 72 hours.
						</p>
					</div>
					<button type='button' onClick={onClose} aria-label='Close' className='text-gray-400 hover:text-gray-600'>
						<X className='h-5 w-5' />
					</button>
				</div>
				{sent ? (
					<div className='p-8 text-center'>
						<CheckCircle className='mx-auto h-12 w-12 text-green-500' />
						<p className='m-0 mt-3 font-semibold'>Your questions are sent.</p>
						<p className='m-0 mt-1 text-gray-600'>Your answer will arrive in Messages within 72 hours.</p>
						<button type='button' onClick={onClose} className='mt-5 px-5 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium'>
							Done
						</button>
					</div>
				) : (
					<form onSubmit={submit} className='space-y-4 p-5'>
						<div className='grid gap-4 sm:grid-cols-2'>
							<label className='block text-sm'>
								<span className='mb-1 block font-medium text-gray-700'>Current level</span>
								<input className={FIELD} value={form.current_level} onChange={(e) => setForm({ ...form, current_level: e.target.value })} />
							</label>
							<label className='block text-sm'>
								<span className='mb-1 block font-medium text-gray-700'>How long practicing</span>
								<input className={FIELD} value={form.practice_duration} onChange={(e) => setForm({ ...form, practice_duration: e.target.value })} />
							</label>
						</div>
						<label className='block text-sm'>
							<span className='mb-1 block font-medium text-gray-700'>Main challenges</span>
							<textarea rows={2} className={FIELD} value={form.main_challenges} onChange={(e) => setForm({ ...form, main_challenges: e.target.value })} />
						</label>
						{questions.map((q, i) => (
							<label key={i} className='block text-sm'>
								<span className='mb-1 block font-medium text-gray-700'>
									Question {i + 1}
									{i === 0 ? (fromMessageId ? ' (from your message)' : '') : ' (optional)'}
								</span>
								<textarea
									rows={2}
									className={FIELD}
									value={q}
									onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? e.target.value : x)))}
								/>
							</label>
						))}
						<label className='block text-sm'>
							<span className='mb-1 block font-medium text-gray-700'>Anything else that would help (optional)</span>
							<textarea rows={2} className={FIELD} value={form.additional_context} onChange={(e) => setForm({ ...form, additional_context: e.target.value })} />
							<FeedbackNotice className='mt-1' />
						</label>
						<FeedbackScope />
						{error && <p className='m-0 text-sm text-red-600'>{error}</p>}
						<div className='flex justify-end gap-2'>
							<button type='button' onClick={onClose} className='px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50'>
								Cancel
							</button>
							<button
								type='submit'
								disabled={busy || !asked}
								className='inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-60'
							>
								{busy && <Loader2 className='h-4 w-4 animate-spin' />}
								Send questions
							</button>
						</div>
					</form>
				)}
			</div>
		</div>,
		document.body
	);
};

/**
 * "Book a Q&A session": Series Pass members only (nothing for anyone else),
 * disabled once this month's session is used.
 */
const PassQAButton = ({ className = '' }: { className?: string }) => {
	const { status, setStatus } = usePassQa();
	const [open, setOpen] = useState(false);
	if (!status?.eligible) return null;
	const used = !!status.used;
	return (
		<>
			<button
				type='button'
				onClick={() => setOpen(true)}
				disabled={used}
				title={used ? `You've used this month's Q&A session. The next one opens ${nextOn(status.next_on)}.` : undefined}
				className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 bg-secondary-600 text-white hover:bg-secondary-700 disabled:hover:bg-secondary-600 ${className}`}
			>
				<MessageCircleQuestion className='h-4 w-4' />
				{used ? `Q&A used · next on ${nextOn(status.next_on)}` : 'Book a Q&A session'}
			</button>
			{open && <PassQAModal onClose={() => setOpen(false)} onSent={setStatus} />}
		</>
	);
};

export default PassQAButton;
