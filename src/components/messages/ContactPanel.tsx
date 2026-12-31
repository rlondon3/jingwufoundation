import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, HelpCircle, MessageCircleQuestion, Newspaper, Send } from 'lucide-react';
import api from '../../services/api';
import { PassQAModal, type PassQaStatus } from '../membership/PassQA';

/** GET /messages/instructor */
export interface InstructorStatus {
	instructor_id: number | null;
	is_admin?: boolean;
	with_instructor?: boolean;
	/** Writing to the instructor directly: only as a reply to their message */
	direct?: {
		allowed: boolean;
		restricted: boolean;
		/** While direct messaging is off: when it comes back */
		restricted_until?: string | null;
		reply_to_id: number | null;
		reply_until: string | null;
	} | null;
	/** Where a practice question goes */
	practice?: 'qa' | 'free_feedback' | 'pass_offer';
	qa?: PassQaStatus;
}

export const loadInstructorStatus = async (withId?: number): Promise<InstructorStatus> =>
	(await api.get('/messages/instructor', { params: withId ? { with: withId } : {} })).data;

const nextDate = (d?: string) =>
	d ? new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : '';

const Option = ({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) => (
	<div className='rounded-lg border border-gray-200 bg-white p-4'>
		<p className='m-0 flex items-center gap-2 font-medium text-gray-900'>
			{icon}
			{title}
		</p>
		<div className='mt-2 text-sm text-gray-600'>{children}</div>
	</div>
);

/**
 * What members see in place of starting a chat with the instructor (and in
 * place of the message box once they've replied, or if direct messaging is
 * off): what Messages is for, and where each kind of question goes.
 */
const ContactPanel: React.FC<{
	status: InstructorStatus;
	onSent?: () => void;
	onQaChange?: (s: PassQaStatus) => void;
	/** In a Messages folder: only that folder's way to write (Feedback: practice; Support) */
	only?: 'practice' | 'support';
}> = ({ status, onSent, onQaChange, only }) => {
	const [qaOpen, setQaOpen] = useState(false);
	const [question, setQuestion] = useState('');
	const [sending, setSending] = useState(false);
	const [sent, setSent] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const sendFeedback = async () => {
		setSending(true);
		setError(null);
		try {
			await api.post('/messages/feedback-question', { text: question });
			setSent(true);
			setQuestion('');
			onSent?.();
		} catch (err: any) {
			setError(err?.response?.data?.error || 'Could not send your question. Please try again.');
		} finally {
			setSending(false);
		}
	};

	const qa = status.qa;
	return (
		<div className='space-y-3'>
			{!only && (
				<div>
					<h3 className='m-0 text-base font-semibold text-gray-900'>How to reach Jing Wu Pai</h3>
					<p className='m-0 mt-1 text-sm text-gray-600'>
						Messages are for help. Each kind of question has its own place, so it reaches the right queue and gets answered.
					</p>
				</div>
			)}

			{only !== 'practice' && (
			<Option icon={<HelpCircle className='h-5 w-5 text-secondary-600' />} title='Help with the site, your account or billing'>
				<p className='m-0'>Something not working, a login or account problem, a charge or a cancellation.</p>
				<Link to='/app/support' className='mt-2 inline-block rounded-lg bg-secondary-600 px-3 py-1.5 font-medium text-white hover:bg-secondary-700'>
					Open Support
				</Link>
				<p className='m-0 mt-2 text-xs text-gray-500'>Requests and their answers are in the Support folder of Messages.</p>
			</Option>
			)}

			{only !== 'support' && (
			<Option
				icon={<MessageCircleQuestion className='h-5 w-5 text-secondary-600' />}
				title='A question about practice or the course material'
			>
				<p className='m-0'>
					<Newspaper className='mr-1.5 inline h-4 w-4 align-[-2px]' />
					Many are already answered in the{' '}
					<Link to='/app/articles' className='text-secondary-700 underline'>
						Articles
					</Link>
					. Please check there first.
				</p>

				{status.practice === 'qa' &&
					(qa?.used ? (
						<p className='m-0 mt-2'>
							You've used this month's Series Pass Q&amp;A. The next one opens on {nextDate(qa.next_on)}.
						</p>
					) : (
						<>
							<p className='m-0 mt-2'>Ask it in your monthly Series Pass Q&amp;A: up to five questions, answered in writing.</p>
							<button
								type='button'
								onClick={() => setQaOpen(true)}
								className='mt-2 rounded-lg bg-secondary-600 px-3 py-1.5 font-medium text-white hover:bg-secondary-700'
							>
								Open my Q&amp;A
							</button>
						</>
					))}

				{status.practice === 'free_feedback' &&
					(sent ? (
						<p className='m-0 mt-2 font-medium text-gray-800'>Sent. Your question and the answer are in the Feedback folder of Messages.</p>
					) : (
						<div className='mt-2'>
							<p className='m-0'>
								Send it as a feedback question. Feedback is free during the current free period; when it ends, feedback
								questions are part of the Series Pass.
							</p>
							<textarea
								value={question}
								onChange={(e) => setQuestion(e.target.value)}
								rows={4}
								maxLength={5000}
								placeholder='Your question about practice or the material…'
								className='mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-secondary-500 focus:ring-2 focus:ring-secondary-500'
							/>
							{error && <p className='m-0 mt-1 text-red-700'>{error}</p>}
							<button
								type='button'
								onClick={sendFeedback}
								disabled={sending || question.trim().length < 10}
								className='mt-2 inline-flex items-center gap-1.5 rounded-lg bg-secondary-600 px-3 py-1.5 font-medium text-white hover:bg-secondary-700 disabled:opacity-50'
							>
								<Send className='h-4 w-4' />
								{sending ? 'Sending…' : 'Send feedback question'}
							</button>
						</div>
					))}

				{status.practice === 'pass_offer' && (
					<>
						<p className='m-0 mt-2'>
							Personal feedback on practice is part of the Series Pass: monthly written Q&amp;A, and on the yearly Pass a
							video review of your practice.
						</p>
						<Link to='/app/series-pass' className='mt-2 inline-flex items-center gap-1.5 rounded-lg bg-secondary-600 px-3 py-1.5 font-medium text-white hover:bg-secondary-700'>
							<BookOpen className='h-4 w-4' />
							See the Series Pass
						</Link>
					</>
				)}
			</Option>
			)}

			{qaOpen && (
				<PassQAModal
					onClose={() => setQaOpen(false)}
					onSent={(s) => {
						onQaChange?.(s);
						setQaOpen(false);
						onSent?.();
					}}
				/>
			)}
		</div>
	);
};

export default ContactPanel;
