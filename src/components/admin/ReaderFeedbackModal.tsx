import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquareQuote, Pencil, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import resourceService from '../../services/resourceService';
import shopPurchaseService, { type ShopPurchase } from '../../services/shopPurchaseService';
import publicationFeedbackService, {
	apiError,
	DEFAULT_PUBLICATION_HEADING,
	DEFAULT_READER_DISCOUNT,
	REQUEST_FEEDBACK_EVENT,
	type FeedbackRequest,
	type FeedbackResponse,
	type PublicationQuestion,
} from '../../services/publicationFeedbackService';

/**
 * Reader feedback for one ebook, in a window: invite readers (answering
 * earns a one-time discount code) and choose which answers show on the
 * book's page. The questions themselves are set in the ebook's editor
 * (Resources page). Opened from a Resources row, or by "Ask for feedback"
 * on Shop purchases / People through <ReaderFeedbackHost />.
 */

type Tab = 'invite' | 'answers';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : '');

export const ReaderFeedbackModal = ({
	resourceId,
	initialEmail,
	onClose,
	onEditQuestions,
}: {
	resourceId: number;
	/** Ticked on opening ("Ask for feedback" on a row) */
	initialEmail?: string;
	onClose: () => void;
	/** On the Resources page: open the ebook's editor to change the questions */
	onEditQuestions?: () => void;
}) => {
	const { showToast } = useToast();
	const [title, setTitle] = useState('');
	const [purchases, setPurchases] = useState<ShopPurchase[]>([]);
	const [tab, setTab] = useState<Tab>('invite');

	const [questions, setQuestions] = useState<PublicationQuestion[]>([]);
	const [requests, setRequests] = useState<FeedbackRequest[]>([]);
	const [responses, setResponses] = useState<FeedbackResponse[]>([]);

	const [picked, setPicked] = useState<Set<string>>(
		() => new Set(initialEmail ? [initialEmail.trim().toLowerCase()] : [])
	);
	const [extraEmails, setExtraEmails] = useState('');
	const [discount, setDiscount] = useState(DEFAULT_READER_DISCOUNT);
	const [note, setNote] = useState('');
	const [sending, setSending] = useState(false);

	const [heading, setHeading] = useState('');
	const [busy, setBusy] = useState<string | null>(null);

	useEffect(() => {
		resourceService
			.getResource(resourceId)
			.then((r) => {
				setTitle(r?.title || '');
				setHeading((r as { featured_feedback_heading?: string } | null)?.featured_feedback_heading || '');
			})
			.catch(() => {});
		shopPurchaseService
			.getPurchases()
			.then(setPurchases)
			.catch(() => {});
	}, [resourceId]);

	const load = useCallback(async () => {
		try {
			const [q, r, a] = await Promise.all([
				publicationFeedbackService.questions(resourceId),
				publicationFeedbackService.requests(resourceId),
				publicationFeedbackService.responses(resourceId),
			]);
			setQuestions(q);
			setRequests(r);
			setResponses(a);
		} catch (error) {
			showToast(apiError(error, 'Could not load reader feedback'), 'error');
		}
	}, [resourceId, showToast]);
	useEffect(() => {
		load();
	}, [load]);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [onClose]);

	// Buyers of this ebook (paid, gift or course add-on), one row per email
	const buyers = useMemo(() => {
		const seen = new Map<string, ShopPurchase>();
		for (const p of purchases) {
			const email = p.buyer_email?.toLowerCase();
			if (p.resource_id === resourceId && email && !seen.has(email)) seen.set(email, p);
		}
		return [...seen.entries()];
	}, [purchases, resourceId]);

	const requestFor = (email: string) => requests.find((r) => r.email.toLowerCase() === email);

	const typedEmails = extraEmails
		.split(/[\s,;]+/)
		.map((e) => e.trim().toLowerCase())
		.filter(Boolean);
	const badEmails = typedEmails.filter((e) => !EMAIL.test(e));
	const toSend = [...new Set([...picked, ...typedEmails.filter((e) => EMAIL.test(e))])];

	const send = async () => {
		if (!resourceId || !toSend.length || badEmails.length) return;
		setSending(true);
		try {
			const { results } = await publicationFeedbackService.send(resourceId, {
				emails: toSend,
				discount_percent: discount,
				personal_note: note,
			});
			const failed = results.filter((r) => !r.ok);
			showToast(
				failed.length
					? `Sent ${results.length - failed.length}; not sent: ${failed.map((f) => f.email).join(', ')}`
					: `Sent to ${results.length} reader${results.length === 1 ? '' : 's'}`,
				failed.length ? 'error' : 'success'
			);
			setPicked(new Set());
			setExtraEmails('');
			await load();
		} catch (error) {
			showToast(apiError(error, 'Could not send'), 'error');
		} finally {
			setSending(false);
		}
	};

	const act = async (key: string, fn: () => Promise<unknown>, ok: string) => {
		setBusy(key);
		try {
			await fn();
			showToast(ok, 'success');
			await load();
		} catch (error) {
			showToast(apiError(error, 'That did not work'), 'error');
		} finally {
			setBusy(null);
		}
	};

	// Answers grouped by reader
	const byReader = useMemo(() => {
		const groups = new Map<string, FeedbackResponse[]>();
		for (const r of responses) {
			const key = `${r.email}|${r.completed_at}`;
			groups.set(key, [...(groups.get(key) || []), r]);
		}
		return [...groups.values()];
	}, [responses]);
	const featuredCount = responses.filter((r) => r.is_featured).length;
	const answeredCount = requests.filter((r) => r.completed_at).length;

	const tabClass = (t: Tab) =>
		`px-3 py-1.5 rounded-lg text-sm font-medium ${
			tab === t ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-100'
		}`;

	return (
		<div className='fixed inset-0 bg-black/50 flex items-start sm:items-center justify-center z-50 p-4 overflow-y-auto' onClick={onClose}>
			<div
				className='bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6'
				onClick={(e) => e.stopPropagation()}
				role='dialog'
				aria-modal='true'
				aria-labelledby='reader-feedback-title'
			>
				<div className='flex items-start justify-between gap-4 mb-1'>
					<div className='flex items-center gap-2'>
						<MessageSquareQuote className='w-5 h-5 text-primary-600' />
						<h2 id='reader-feedback-title' className='text-lg font-semibold text-gray-900'>
							Reader feedback{title ? `: ${title}` : ''}
						</h2>
					</div>
					<button type='button' onClick={onClose} className='text-gray-400 hover:text-gray-600' aria-label='Close'>
						<X className='w-5 h-5' />
					</button>
				</div>
				<p className='text-sm text-gray-500 mb-4'>
					Answering earns the reader a one-time discount code. The book's page shows nothing until someone answers,
					then the answers you choose.{' '}
					<span className='text-gray-700'>
						{answeredCount} answered · {featuredCount} shown on the page
					</span>
				</p>

				<div className='rounded-lg border border-gray-200 bg-gray-50 p-3 mb-5 text-sm'>
					<div className='flex items-center justify-between gap-3 mb-1'>
						<span className='font-medium text-gray-800'>Questions ({questions.length})</span>
						{onEditQuestions ? (
							<button type='button' onClick={onEditQuestions} className='inline-flex items-center gap-1 text-primary-700 hover:underline'>
								<Pencil className='w-3.5 h-3.5' /> Edit questions
							</button>
						) : (
							<span className='text-gray-500'>Edit them in the ebook's editor (Publications)</span>
						)}
					</div>
					{questions.length ? (
						<ol className='list-decimal pl-5 text-gray-700 space-y-0.5'>
							{questions.map((q) => (
								<li key={q.id}>
									{q.question_text}
									<span className='text-gray-400'>
										{' '}
										({q.question_type === 'yes_no' ? 'yes/no' : 'written'}
										{q.is_required ? ', required' : ''})
									</span>
								</li>
							))}
						</ol>
					) : (
						<p className='text-amber-700'>No questions yet: add them in the ebook's editor before inviting readers.</p>
					)}
				</div>

				<div className='flex gap-2 mb-5'>
					<button type='button' className={tabClass('invite')} onClick={() => setTab('invite')}>
						Invite readers ({requests.length})
					</button>
					<button type='button' className={tabClass('answers')} onClick={() => setTab('answers')}>
						Answers ({answeredCount})
					</button>
				</div>

			{tab === 'invite' && (
				<div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
					<div>
						<h3 className='font-medium text-gray-900 mb-2'>Buyers of this publication</h3>
						<div className='max-h-60 overflow-y-auto border border-gray-200 rounded-lg divide-y'>
							{buyers.map(([email, p]) => {
								const request = requestFor(email);
								return (
									<label key={email} className='flex items-center gap-3 px-3 py-2 text-sm'>
										<input
											type='checkbox'
											checked={picked.has(email)}
											onChange={(e) =>
												setPicked((prev) => {
													const next = new Set(prev);
													if (e.target.checked) next.add(email);
													else next.delete(email);
													return next;
												})
											}
										/>
										<span className='flex-1 truncate'>{email}</span>
										<span className='text-xs text-gray-500 whitespace-nowrap'>
											{request?.completed_at
												? 'Answered'
												: request?.sent_at
												? `Invited ${day(request.sent_at)}`
												: `Bought ${day(p.created_at)}`}
										</span>
									</label>
								);
							})}
							{[...picked]
								.filter((email) => !buyers.some(([b]) => b === email))
								.map((email) => (
									<label key={email} className='flex items-center gap-3 px-3 py-2 text-sm bg-secondary-50'>
										<input
											type='checkbox'
											checked
											onChange={() =>
												setPicked((prev) => {
													const next = new Set(prev);
													next.delete(email);
													return next;
												})
											}
										/>
										<span className='flex-1 truncate'>{email}</span>
										<span className='text-xs text-gray-500 whitespace-nowrap'>
											{requestFor(email)?.completed_at ? 'Answered' : requestFor(email)?.sent_at ? 'Invited' : 'From Shop purchases'}
										</span>
									</label>
								))}
							{!buyers.length && !picked.size && (
								<p className='px-3 py-2 text-sm text-gray-500'>No recorded buyers with an email.</p>
							)}
						</div>
						<label className='block text-sm font-medium text-gray-700 mt-4 mb-1'>Other emails</label>
						<textarea
							value={extraEmails}
							onChange={(e) => setExtraEmails(e.target.value)}
							rows={2}
							placeholder='one@example.com, two@example.com'
							className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm'
						/>
						{badEmails.length > 0 && <p className='text-sm text-red-600'>Check: {badEmails.join(', ')}</p>}
					</div>

					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>Your note (top of the email)</label>
						<textarea
							value={note}
							onChange={(e) => setNote(e.target.value)}
							rows={5}
							placeholder={'Hello,\n\nThank you for reading … (Leave blank for a short default thank-you.)'}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm'
						/>
						<p className='text-xs text-gray-500 mt-1 mb-3'>
							The email then lists your questions, offers the discount and links to their private answer page.
							Signed Raphael Smith (史乐飞), Jing Wu Foundation.
						</p>
						<label className='flex items-center gap-2 text-sm text-gray-700 mb-4'>
							Discount for answering
							<input
								type='number'
								min={1}
								max={100}
								value={discount}
								onChange={(e) => setDiscount(Math.min(100, Math.max(1, parseInt(e.target.value, 10) || DEFAULT_READER_DISCOUNT)))}
								className='w-20 px-2 py-1 border border-gray-300 rounded-lg'
							/>
							% off · one use · 90 days · ebooks and courses
						</label>
						<button
							type='button'
							onClick={send}
							disabled={!toSend.length || badEmails.length > 0 || sending || !questions.length}
							className='w-full px-4 py-2.5 rounded-lg bg-primary-600 text-white font-medium disabled:opacity-50'
						>
							{sending ? 'Sending…' : `Send to ${toSend.length} reader${toSend.length === 1 ? '' : 's'}`}
						</button>
						{!questions.length && <p className='text-sm text-amber-700 mt-2'>Add questions first.</p>}
					</div>

					<div className='lg:col-span-2'>
						<h3 className='font-medium text-gray-900 mb-2'>Invitations</h3>
						<div className='border border-gray-200 rounded-lg divide-y text-sm'>
							{requests.map((r) => (
								<div key={r.id} className='flex flex-wrap items-center gap-3 px-3 py-2'>
									<span className='flex-1 min-w-[12rem] truncate'>{r.email}</span>
									<span className='text-gray-500'>{r.discount_percent}%</span>
									<span className='text-gray-600'>
										{r.completed_at
											? `Answered ${day(r.completed_at)}${r.coupon_code ? ` · code ${r.coupon_code}${r.coupon_redeemed_at ? ' (used)' : ''}` : ' · no code yet'}`
											: r.email_error
											? `Not sent: ${r.email_error}`
											: r.sent_at
											? `Sent ${day(r.sent_at)}`
											: 'Not sent'}
									</span>
									{!r.completed_at && (
										<>
											<button
												type='button'
												disabled={busy === `resend-${r.id}`}
												onClick={() => act(`resend-${r.id}`, () => publicationFeedbackService.resend(r.id), 'Sent again')}
												className='text-primary-700 hover:underline disabled:opacity-50'
											>
												Resend
											</button>
											<button
												type='button'
												disabled={busy === `del-${r.id}`}
												onClick={() => act(`del-${r.id}`, () => publicationFeedbackService.removeRequest(r.id), 'Invitation removed')}
												className='text-red-600 hover:underline disabled:opacity-50'
											>
												Remove
											</button>
										</>
									)}
									{r.completed_at && !r.coupon_code && (
										<button
											type='button'
											disabled={busy === `code-${r.id}`}
											onClick={() => act(`code-${r.id}`, () => publicationFeedbackService.issueCode(r.id), 'Code sent')}
											className='text-primary-700 hover:underline disabled:opacity-50'
										>
											Send code
										</button>
									)}
								</div>
							))}
							{!requests.length && <p className='px-3 py-2 text-gray-500'>No invitations yet.</p>}
						</div>
					</div>
				</div>
			)}

			{tab === 'answers' && (
				<div>
					<div className='flex flex-wrap items-end gap-3 mb-5'>
						<label className='flex-1 min-w-[16rem]'>
							<span className='block text-sm font-medium text-gray-700 mb-1'>Heading on the book's page</span>
							<input
								value={heading}
								onChange={(e) => setHeading(e.target.value)}
								placeholder={DEFAULT_PUBLICATION_HEADING}
								maxLength={150}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg text-sm'
							/>
						</label>
						<button
							type='button'
							disabled={busy === 'heading'}
							onClick={() =>
								resourceId &&
								act('heading', () => publicationFeedbackService.setHeading(resourceId, heading), 'Heading saved')
							}
							className='px-4 py-2 rounded-lg border border-primary-600 text-primary-700 text-sm font-medium disabled:opacity-50'
						>
							Save heading
						</button>
					</div>
					<div className='space-y-4'>
						{byReader.map((group) => (
							<div key={`${group[0].email}-${group[0].completed_at}`} className='border border-gray-200 rounded-lg p-4'>
								<p className='text-sm text-gray-500 mb-3'>
									<span className='font-medium text-gray-800'>{group[0].reviewer_name || 'No name given'}</span> ·{' '}
									{group[0].email} · {day(group[0].completed_at)}
								</p>
								<div className='space-y-3'>
									{group.map((a) => (
										<div key={a.id}>
											<p className='text-sm italic text-gray-500'>{a.question_text}</p>
											{a.question_type === 'yes_no' ? (
												<p className='text-gray-800'>{a.response_boolean ? 'Yes' : 'No'}</p>
											) : (
												<div className='flex items-start gap-3'>
													<p className='flex-1 text-gray-800 whitespace-pre-line'>{a.response_text}</p>
													<label className='flex items-center gap-1 text-sm text-gray-700 whitespace-nowrap'>
														<input
															type='checkbox'
															checked={a.is_featured}
															onChange={(e) =>
																act(
																	`feat-${a.id}`,
																	() => publicationFeedbackService.setFeatured(a.id, e.target.checked),
																	e.target.checked ? 'Shown on the page' : 'Removed from the page'
																)
															}
														/>
														Show on page
													</label>
												</div>
											)}
										</div>
									))}
								</div>
							</div>
						))}
						{!byReader.length && <p className='text-sm text-gray-500'>No answers yet.</p>}
					</div>
				</div>
			)}
			</div>
		</div>
	);
};

/**
 * Mount once on a page: opens <ReaderFeedbackModal /> when "Ask for
 * feedback" is clicked anywhere on it (requestReaderFeedback()).
 */
export const ReaderFeedbackHost = () => {
	const [open, setOpen] = useState<{ resourceId: number; email: string; n: number } | null>(null);
	useEffect(() => {
		const onRequest = (e: Event) => {
			const { resourceId, email } = (e as CustomEvent<{ resourceId: number; email: string }>).detail;
			setOpen({ resourceId, email, n: Date.now() });
		};
		window.addEventListener(REQUEST_FEEDBACK_EVENT, onRequest);
		return () => window.removeEventListener(REQUEST_FEEDBACK_EVENT, onRequest);
	}, []);
	if (!open) return null;
	return (
		<ReaderFeedbackModal
			key={open.n}
			resourceId={open.resourceId}
			initialEmail={open.email}
			onClose={() => setOpen(null)}
		/>
	);
};
