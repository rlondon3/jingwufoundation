import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquareQuote, Plus, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import resourceService, { type Resource } from '../../services/resourceService';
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
 * Admin: reader feedback for a publication, on the course feedback pattern.
 * 1) Write the questions. 2) Email buyers a private link; answering earns a
 * one-time discount code. 3) Choose which answers show on the book's page.
 */

type Tab = 'questions' | 'invite' | 'answers';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : '');

const PublicationFeedbackCard = () => {
	const { showToast } = useToast();
	const [publications, setPublications] = useState<Resource[]>([]);
	const [purchases, setPurchases] = useState<ShopPurchase[]>([]);
	const [resourceId, setResourceId] = useState<number | null>(null);
	const [tab, setTab] = useState<Tab>('questions');

	const [questions, setQuestions] = useState<PublicationQuestion[]>([]);
	const [requests, setRequests] = useState<FeedbackRequest[]>([]);
	const [responses, setResponses] = useState<FeedbackResponse[]>([]);

	// New question
	const [newText, setNewText] = useState('');
	const [newType, setNewType] = useState<'text' | 'yes_no'>('text');
	const [newRequired, setNewRequired] = useState(false);

	// Invite
	const [picked, setPicked] = useState<Set<string>>(new Set());
	const [extraEmails, setExtraEmails] = useState('');
	const [discount, setDiscount] = useState(DEFAULT_READER_DISCOUNT);
	const [note, setNote] = useState('');
	const [sending, setSending] = useState(false);

	const [heading, setHeading] = useState('');
	const [busy, setBusy] = useState<string | null>(null);
	const cardRef = useRef<HTMLDivElement>(null);
	// Set by "Ask for feedback" on a purchase row, so switching publication keeps it ticked
	const pickRef = useRef<string | null>(null);

	useEffect(() => {
		const onRequest = (e: Event) => {
			const { resourceId: rid, email } = (e as CustomEvent<{ resourceId: number; email: string }>).detail;
			const lower = email.toLowerCase();
			pickRef.current = lower;
			setResourceId(rid);
			setPicked(new Set([lower]));
			setTab('invite');
			cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		};
		window.addEventListener(REQUEST_FEEDBACK_EVENT, onRequest);
		return () => window.removeEventListener(REQUEST_FEEDBACK_EVENT, onRequest);
	}, []);

	useEffect(() => {
		resourceService
			.getAdminResources()
			.then((all) => {
				const forSale = all.filter((r) => Number(r.price) > 0);
				setPublications(forSale);
				if (forSale.length) setResourceId((current) => current ?? forSale[0].id);
			})
			.catch(() => showToast('Could not load publications', 'error'));
		shopPurchaseService
			.getPurchases()
			.then(setPurchases)
			.catch(() => {});
	}, [showToast]);

	const load = useCallback(async () => {
		if (!resourceId) return;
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
		setPicked(pickRef.current ? new Set([pickRef.current]) : new Set());
		pickRef.current = null;
		load();
		const pub = publications.find((p) => p.id === resourceId) as (Resource & { featured_feedback_heading?: string }) | undefined;
		setHeading(pub?.featured_feedback_heading || '');
	}, [resourceId, load, publications]);

	// Buyers of this publication (paid or gift), one row per email
	const buyers = useMemo(() => {
		const seen = new Map<string, ShopPurchase>();
		for (const p of purchases) {
			const email = p.buyer_email?.toLowerCase();
			if (p.resource_id === resourceId && email && !seen.has(email)) seen.set(email, p);
		}
		return [...seen.entries()];
	}, [purchases, resourceId]);

	const requestFor = (email: string) => requests.find((r) => r.email.toLowerCase() === email);

	const addQuestion = async () => {
		if (!resourceId || newText.trim().length < 3) return;
		setBusy('add');
		try {
			await publicationFeedbackService.addQuestion(resourceId, {
				question_text: newText.trim(),
				question_type: newType,
				is_required: newRequired,
			});
			setNewText('');
			setNewRequired(false);
			await load();
		} catch (error) {
			showToast(apiError(error, 'Could not add the question'), 'error');
		} finally {
			setBusy(null);
		}
	};

	const saveQuestion = async (q: PublicationQuestion, changes: Partial<PublicationQuestion>) => {
		try {
			await publicationFeedbackService.updateQuestion(q.id, changes);
			await load();
		} catch (error) {
			showToast(apiError(error, 'Could not save the question'), 'error');
		}
	};

	const move = async (index: number, delta: -1 | 1) => {
		const other = questions[index + delta];
		const q = questions[index];
		if (!other) return;
		await Promise.all([
			publicationFeedbackService.updateQuestion(q.id, { display_order: index + delta }),
			publicationFeedbackService.updateQuestion(other.id, { display_order: index }),
		]).catch(() => showToast('Could not reorder', 'error'));
		await load();
	};

	const removeQuestion = async (q: PublicationQuestion) => {
		try {
			await publicationFeedbackService.removeQuestion(q.id);
			await load();
		} catch (error) {
			showToast(apiError(error, 'Could not remove the question'), 'error');
		}
	};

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
		<div ref={cardRef} className='bg-white rounded-xl shadow-lg p-6 mb-8 scroll-mt-24'>
			<div className='flex flex-wrap items-center justify-between gap-4 mb-1'>
				<div className='flex items-center gap-2'>
					<MessageSquareQuote className='w-5 h-5 text-primary-600' />
					<h2 className='text-lg font-semibold text-gray-900'>Reader feedback</h2>
				</div>
				<select
					value={resourceId ?? ''}
					onChange={(e) => setResourceId(Number(e.target.value))}
					className='px-3 py-2 border border-gray-300 rounded-lg text-sm'
					aria-label='Publication'
				>
					{publications.map((p) => (
						<option key={p.id} value={p.id}>
							{p.title}
						</option>
					))}
				</select>
			</div>
			<p className='text-sm text-gray-500 mb-4'>
				Ask readers about a publication; answering earns them a one-time discount code. The book's page shows
				nothing until someone answers, then the answers you choose.{' '}
				<span className='text-gray-700'>
					{answeredCount} answered · {featuredCount} shown on the page
				</span>
			</p>

			<div className='flex gap-2 mb-5'>
				<button type='button' className={tabClass('questions')} onClick={() => setTab('questions')}>
					1. Questions ({questions.length})
				</button>
				<button type='button' className={tabClass('invite')} onClick={() => setTab('invite')}>
					2. Invite readers ({requests.length})
				</button>
				<button type='button' className={tabClass('answers')} onClick={() => setTab('answers')}>
					3. Answers ({answeredCount})
				</button>
			</div>

			{tab === 'questions' && (
				<div>
					<ol className='space-y-3 mb-5'>
						{questions.map((q, i) => (
							<li key={q.id} className='flex flex-wrap items-start gap-3 border border-gray-200 rounded-lg p-3'>
								<span className='text-gray-400 pt-2'>{i + 1}.</span>
								<input
									defaultValue={q.question_text}
									onBlur={(e) =>
										e.target.value.trim() !== q.question_text &&
										e.target.value.trim().length >= 3 &&
										saveQuestion(q, { question_text: e.target.value.trim() })
									}
									className='flex-1 min-w-[16rem] px-3 py-2 border border-gray-300 rounded-lg text-sm'
									aria-label={`Question ${i + 1}`}
								/>
								<select
									value={q.question_type}
									onChange={(e) => saveQuestion(q, { question_type: e.target.value as 'text' | 'yes_no' })}
									className='px-2 py-2 border border-gray-300 rounded-lg text-sm'
								>
									<option value='text'>Written answer</option>
									<option value='yes_no'>Yes / No</option>
								</select>
								<label className='flex items-center gap-1 text-sm text-gray-600 pt-2'>
									<input
										type='checkbox'
										checked={q.is_required}
										onChange={(e) => saveQuestion(q, { is_required: e.target.checked })}
									/>
									Required
								</label>
								<div className='flex gap-1 pt-1'>
									<button type='button' onClick={() => move(i, -1)} disabled={i === 0} className='px-2 py-1 text-gray-500 disabled:opacity-30' aria-label='Move up'>
										↑
									</button>
									<button
										type='button'
										onClick={() => move(i, 1)}
										disabled={i === questions.length - 1}
										className='px-2 py-1 text-gray-500 disabled:opacity-30'
										aria-label='Move down'
									>
										↓
									</button>
									<button type='button' onClick={() => removeQuestion(q)} className='px-2 py-1 text-red-500 hover:text-red-700' aria-label='Remove question'>
										<Trash2 className='w-4 h-4' />
									</button>
								</div>
							</li>
						))}
						{!questions.length && <li className='text-sm text-gray-500'>No questions yet. Add your first below.</li>}
					</ol>
					<div className='flex flex-wrap items-center gap-3'>
						<input
							value={newText}
							onChange={(e) => setNewText(e.target.value)}
							onKeyDown={(e) => e.key === 'Enter' && addQuestion()}
							placeholder='e.g. What did you take from this book into your practice?'
							className='flex-1 min-w-[16rem] px-3 py-2 border border-gray-300 rounded-lg text-sm'
						/>
						<select
							value={newType}
							onChange={(e) => setNewType(e.target.value as 'text' | 'yes_no')}
							className='px-2 py-2 border border-gray-300 rounded-lg text-sm'
						>
							<option value='text'>Written answer</option>
							<option value='yes_no'>Yes / No</option>
						</select>
						<label className='flex items-center gap-1 text-sm text-gray-600'>
							<input type='checkbox' checked={newRequired} onChange={(e) => setNewRequired(e.target.checked)} />
							Required
						</label>
						<button
							type='button'
							onClick={addQuestion}
							disabled={newText.trim().length < 3 || busy === 'add'}
							className='inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium disabled:opacity-50'
						>
							<Plus className='w-4 h-4' /> Add
						</button>
					</div>
					<p className='text-xs text-gray-500 mt-3'>
						Only written answers can be shown on the page. Questions that already have answers are hidden when
						removed, so their answers are kept.
					</p>
				</div>
			)}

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
	);
};

export default PublicationFeedbackCard;
