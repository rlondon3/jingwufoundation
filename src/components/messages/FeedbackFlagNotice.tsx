import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Flag } from 'lucide-react';
import api from '../../services/api';
import { Message } from '../../services/messageService';
import { nextOn, PassQAModal, PassQaStatus } from '../membership/PassQA';

export type FlagFields = Pick<
	Message,
	| 'feedback_flagged_at'
	| 'feedback_flag_case'
	| 'feedback_flag_plan'
	| 'feedback_flag_renews_on'
	| 'feedback_flag_response'
	| 'feedback_flag_responded_at'
>;

const PASS_LINK = '/app/series-pass';
// Worded as the outcome of a review: the notice appears when the message is reviewed, not when it's sent
const LEAD = 'This message was reviewed and identified as a request for personal feedback.';

const Card = ({ children }: { children: React.ReactNode }) => (
	<div className='mt-2 w-full max-w-md rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700'>
		<p className='m-0 mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500'>
			<Bot className='h-3.5 w-3.5' />
			Jing Wu Pai · Message review
		</p>
		{children}
	</div>
);

const Btn = ({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
	<button type='button' {...p} className={`rounded-lg px-3 py-1.5 font-medium disabled:opacity-60 ${p.className || ''}`}>
		{children}
	</button>
);

/**
 * Member: the automated notice under a message the admin flagged as a feedback
 * request. Chosen from the member's Series Pass as it is now: no Pass (offer to
 * join), this month's Q&A free (count this question toward it), or used (when
 * it renews, and the yearly Pass for monthly members).
 */
export const FeedbackFlagNotice = ({
	message,
	qa,
	onQaSent,
	onUpdate,
}: {
	message: Message;
	qa: PassQaStatus | null;
	onQaSent: (s: PassQaStatus) => void;
	onUpdate: (fields: Partial<FlagFields>) => void;
}) => {
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	if (!message.feedback_flagged_at || !qa) return null;

	if (message.feedback_flag_response === 'used_qa') {
		return (
			<Card>
				<p className='m-0'>
					This question is part of your monthly Q&amp;A session. Your answer will arrive here in Messages within 72 hours.
				</p>
			</Card>
		);
	}

	// Series Pass switched off ("free mode"): answered for now; explain what changes later
	if (!qa.eligible && qa.pass_open === false) {
		return (
			<Card>
				<p className='m-0'>{LEAD}</p>
				<p className='m-0 mt-2'>Reason: requests guidance on the member's own practice.</p>
				<p className='m-0 mt-2'>
					Status: delivered. Feedback requests are delivered during the current free period.
				</p>
				<p className='m-0 mt-2'>
					When the free period ends, feedback requests will no longer be delivered without a Series Pass.
				</p>
			</Card>
		);
	}

	if (!qa.eligible) {
		return (
			<Card>
				<p className='m-0'>
					{LEAD} Personal feedback from the instructor is part of the Series Pass, and your account doesn't currently
					include one.
				</p>
				<p className='m-0 mt-2'>
					Series Pass members send up to five written questions each month and receive a written answer within 72 hours,
					along with one Series of their choice in full. The yearly Pass adds every Series, course and ebook in full, and a monthly video
					review of your practice.
				</p>
				<Link to={PASS_LINK} className='mt-3 inline-block rounded-lg bg-secondary-600 px-3 py-1.5 font-medium text-white hover:bg-secondary-700'>
					See the Series Pass
				</Link>
			</Card>
		);
	}

	if (qa.used) {
		return (
			<Card>
				<p className='m-0'>
					{LEAD} Your Series Pass includes one Q&amp;A session a month, and this month's has been used. It renews on{' '}
					{nextOn(qa.next_on)}; please send your questions then.
				</p>
				{qa.plan === 'monthly' && (
					<>
						<p className='m-0 mt-2'>
							Looking for more guidance? The yearly Series Pass adds a monthly video review, where the instructor watches
							your practice and responds, along with every course and ebook in full.
						</p>
						<Link to={PASS_LINK} className='mt-3 inline-block rounded-lg bg-secondary-600 px-3 py-1.5 font-medium text-white hover:bg-secondary-700'>
							See the yearly Pass
						</Link>
					</>
				)}
			</Card>
		);
	}

	const decline = async () => {
		setBusy(true);
		try {
			const { data } = await api.put(`/messages/${message.id}/feedback-flag/decline`);
			onUpdate(data);
		} catch {
			/* leave the offer as it is */
		} finally {
			setBusy(false);
		}
	};

	return (
		<Card>
			<p className='m-0'>
				{LEAD} Your Series Pass includes a monthly Q&amp;A session of up to five written questions, and this month's is
				still available.
			</p>
			<p className='m-0 mt-2'>
				{message.feedback_flag_response === 'declined'
					? "You chose not to count this question. You can still use this month's session for it."
					: "Would you like to count this question toward this month's session? You can add up to four more."}
			</p>
			<div className='mt-3 flex flex-wrap gap-2'>
				<Btn onClick={() => setOpen(true)} className='bg-secondary-600 text-white hover:bg-secondary-700'>
					Use my monthly Q&amp;A
				</Btn>
				{message.feedback_flag_response !== 'declined' && (
					<Btn onClick={decline} disabled={busy} className='border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'>
						Not now
					</Btn>
				)}
			</div>
			{open && (
				<PassQAModal
					initialQuestion={message.text}
					fromMessageId={message.id}
					onClose={() => setOpen(false)}
					onSent={(s) => {
						onQaSent(s);
						onUpdate({ feedback_flag_response: 'used_qa', feedback_flag_responded_at: new Date().toISOString() });
					}}
				/>
			)}
		</Card>
	);
};

const CASE_LABEL: Record<string, string> = {
	free_period: 'free period: told it needs the Series Pass once the free period ends',
	no_pass: 'no Series Pass, offered the Pass',
	offer_qa: 'offered their monthly Q&A',
	quota_used: "this month's Q&A already used",
};
const RESPONSE_LABEL: Record<string, string> = { used_qa: 'used their Q&A', declined: 'said not now' };

/** Admin: flag or unflag a member's message, and what the member was told */
export const FeedbackFlagControl = ({
	message,
	onUpdate,
}: {
	message: Message;
	onUpdate: (fields: Partial<FlagFields>) => void;
}) => {
	const [busy, setBusy] = useState(false);
	const toggle = async () => {
		setBusy(true);
		try {
			const { data } = await api.put(`/admin/messages/${message.id}/feedback-flag`);
			onUpdate(data);
		} catch {
			/* keep as is */
		} finally {
			setBusy(false);
		}
	};
	if (message.feedback_flagged_at) return null;
	return (
		<button
			type='button'
			onClick={toggle}
			disabled={busy}
			className='p-1.5 rounded-full text-gray-400 hover:text-amber-600 hover:bg-gray-100 disabled:opacity-50'
			title='Flag as a feedback request (the member gets an automated notice)'
			aria-label='Flag as a feedback request'
		>
			<Flag className='w-4 h-4' />
		</button>
	);
};

/** Admin: the line under a flagged message */
export const FeedbackFlagStatus = ({
	message,
	onUpdate,
}: {
	message: Message;
	onUpdate: (fields: Partial<FlagFields>) => void;
}) => {
	const [busy, setBusy] = useState(false);
	if (!message.feedback_flagged_at) return null;
	const unflag = async () => {
		setBusy(true);
		try {
			const { data } = await api.delete(`/admin/messages/${message.id}/feedback-flag`);
			onUpdate(data);
		} catch {
			/* keep as is */
		} finally {
			setBusy(false);
		}
	};
	const c = message.feedback_flag_case || '';
	const r = message.feedback_flag_response;
	return (
		<p className='mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-amber-700'>
			<Flag className='h-3 w-3' />
			<span>
				Flagged as a feedback request · {CASE_LABEL[c] || c}
				{c === 'quota_used' && message.feedback_flag_plan === 'monthly' ? ', offered yearly' : ''}
				{c === 'offer_qa' ? ` · ${r ? RESPONSE_LABEL[r] : 'no answer yet'}` : r === 'used_qa' ? ' · used their Q&A' : ''}
			</span>
			<button type='button' onClick={unflag} disabled={busy} className='underline hover:text-amber-900 disabled:opacity-50'>
				Unflag
			</button>
		</p>
	);
};
