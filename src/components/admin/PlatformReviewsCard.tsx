import { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Inbox, MessageSquareQuote, Plus, Send, Star, Trash2, X } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import { userService } from '../../services/userService';
import platformReviewService, {
	AdminPlatformReview,
	AdminPlatformReviews,
	platformReviewError,
	RECEIVED_VIA,
	ReceivedVia,
} from '../../services/platformReviewService';

type Member = { id: number; name: string | null; username: string; email: string; is_admin?: boolean };

const day = (iso: string) => new Date(iso).toLocaleDateString();

/** Pick members to ask on their dashboard */
const AskMembers = ({ waiting, onAsked }: { waiting: Set<number>; onAsked: () => void }) => {
	const { showToast } = useToast();
	const [members, setMembers] = useState<Member[]>([]);
	const [search, setSearch] = useState('');
	const [chosen, setChosen] = useState<Set<number>>(new Set());
	const [sending, setSending] = useState(false);

	useEffect(() => {
		userService
			.getAllUsers()
			.then((all: Member[]) => setMembers((all || []).filter((m) => !m.is_admin)))
			.catch(() => setMembers([]));
	}, []);

	const shown = useMemo(() => {
		const q = search.trim().toLowerCase();
		return members
			.filter((m) => !q || [m.name, m.username, m.email].some((v) => v?.toLowerCase().includes(q)))
			.slice(0, 50);
	}, [members, search]);

	const toggle = (id: number) =>
		setChosen((s) => {
			const next = new Set(s);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});

	const ask = async () => {
		setSending(true);
		try {
			const { asked } = await platformReviewService.ask([...chosen]);
			showToast(`${asked} member${asked === 1 ? '' : 's'} will be asked on their dashboard`, 'success');
			setChosen(new Set());
			onAsked();
		} catch (err) {
			showToast(platformReviewError(err, 'Could not ask them.'), 'error');
		} finally {
			setSending(false);
		}
	};

	return (
		<div className='mt-3 rounded-lg border border-gray-200 p-3'>
			<input
				value={search}
				onChange={(e) => setSearch(e.target.value)}
				placeholder='Search members by name, username or email'
				className='w-full rounded-lg border border-gray-300 px-3 py-2 text-sm'
			/>
			<ul className='m-0 mt-2 max-h-56 list-none overflow-y-auto p-0 text-sm'>
				{shown.map((m) => (
					<li key={m.id}>
						<label className='flex cursor-pointer items-center gap-2 rounded px-1 py-1 hover:bg-gray-50'>
							<input type='checkbox' checked={chosen.has(m.id)} onChange={() => toggle(m.id)} disabled={waiting.has(m.id)} />
							<span className='font-medium text-gray-900'>{m.name || m.username}</span>
							<span className='truncate text-gray-500'>{m.email}</span>
							{waiting.has(m.id) && <span className='ml-auto text-xs text-amber-700'>already asked</span>}
						</label>
					</li>
				))}
			</ul>
			<button
				onClick={ask}
				disabled={!chosen.size || sending}
				className='mt-2 inline-flex items-center gap-1.5 rounded-lg bg-secondary-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-secondary-600 disabled:opacity-50'
			>
				<Send className='h-4 w-4' />
				Ask {chosen.size || ''} member{chosen.size === 1 ? '' : 's'}
			</button>
		</div>
	);
};

const viaLabel = (v: ReceivedVia | null) => RECEIVED_VIA.find((x) => x.value === v)?.label.toLowerCase() || '';
const today = () => new Date().toLocaleDateString('en-CA');

/** Feedback someone gave you directly (email, text, in person...), added by hand */
const AddReceived = ({ onAdded, onClose }: { onAdded: () => void; onClose: () => void }) => {
	const { showToast } = useToast();
	const [members, setMembers] = useState<Member[]>([]);
	const [memberSearch, setMemberSearch] = useState('');
	const [member, setMember] = useState<Member | null>(null);
	const [f, setF] = useState({
		author_name: '',
		text: '',
		rating: 0,
		received_via: 'email' as ReceivedVia,
		received_on: today(),
		share_consent: false,
		publish: false,
	});
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		userService
			.getAllUsers()
			.then((all: Member[]) => setMembers((all || []).filter((m) => !m.is_admin)))
			.catch(() => setMembers([]));
	}, []);
	const matches = useMemo(() => {
		const q = memberSearch.trim().toLowerCase();
		return q ? members.filter((m) => [m.name, m.username, m.email].some((v) => v?.toLowerCase().includes(q))).slice(0, 6) : [];
	}, [members, memberSearch]);

	const save = async () => {
		setSaving(true);
		try {
			await platformReviewService.addReceived({
				text: f.text,
				author_name: member ? undefined : f.author_name,
				user_id: member?.id ?? null,
				rating: f.rating || null,
				received_via: f.received_via,
				received_on: f.received_on || null,
				share_consent: f.share_consent,
				publish: f.share_consent && f.publish,
			});
			showToast(f.share_consent && f.publish ? 'Added and shown on /elearning' : 'Added', 'success');
			onAdded();
			onClose();
		} catch (err) {
			showToast(platformReviewError(err, 'Could not add it.'), 'error');
		} finally {
			setSaving(false);
		}
	};

	const field = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm';
	return (
		<div className='mt-3 space-y-3 rounded-lg border border-gray-200 p-4'>
			<div className='grid gap-3 sm:grid-cols-2'>
				<div>
					<label className='block text-sm font-medium text-gray-700'>Who said it</label>
					{member ? (
						<p className='m-0 mt-1 flex items-center gap-2 text-sm'>
							<span className='font-medium text-gray-900'>{member.name || member.username}</span>
							<span className='text-gray-500'>member</span>
							<button type='button' onClick={() => setMember(null)} className='text-xs text-gray-500 underline'>
								change
							</button>
						</p>
					) : (
						<>
							<input
								value={f.author_name}
								onChange={(e) => setF({ ...f, author_name: e.target.value })}
								placeholder='Their name'
								maxLength={80}
								className={`${field} mt-1`}
							/>
							<input
								value={memberSearch}
								onChange={(e) => setMemberSearch(e.target.value)}
								placeholder='…or find the member (optional)'
								className={`${field} mt-2`}
							/>
							{matches.length > 0 && (
								<ul className='m-0 mt-1 list-none rounded-lg border border-gray-200 p-0 text-sm'>
									{matches.map((m) => (
										<li key={m.id}>
											<button
												type='button'
												onClick={() => {
													setMember(m);
													setMemberSearch('');
												}}
												className='flex w-full gap-2 px-3 py-1.5 text-left hover:bg-gray-50'
											>
												<span className='font-medium text-gray-900'>{m.name || m.username}</span>
												<span className='truncate text-gray-500'>{m.email}</span>
											</button>
										</li>
									))}
								</ul>
							)}
						</>
					)}
				</div>
				<div className='grid grid-cols-2 gap-3'>
					<label className='block text-sm font-medium text-gray-700'>
						Where
						<select
							value={f.received_via}
							onChange={(e) => setF({ ...f, received_via: e.target.value as ReceivedVia })}
							className={`${field} mt-1`}
						>
							{RECEIVED_VIA.map((v) => (
								<option key={v.value} value={v.value}>
									{v.label}
								</option>
							))}
						</select>
					</label>
					<label className='block text-sm font-medium text-gray-700'>
						When
						<input
							type='date'
							value={f.received_on}
							max={today()}
							onChange={(e) => setF({ ...f, received_on: e.target.value })}
							className={`${field} mt-1`}
						/>
					</label>
				</div>
			</div>
			<label className='block text-sm font-medium text-gray-700'>
				What they said
				<textarea
					value={f.text}
					onChange={(e) => setF({ ...f, text: e.target.value })}
					rows={4}
					maxLength={5000}
					placeholder='Their words, as they said them'
					className={`${field} mt-1`}
				/>
			</label>
			<div className='flex flex-wrap items-center gap-2 text-sm text-gray-700'>
				Stars (optional):
				{[1, 2, 3, 4, 5].map((n) => (
					<button
						key={n}
						type='button'
						onClick={() => setF({ ...f, rating: f.rating === n ? 0 : n })}
						aria-label={`${n} star${n === 1 ? '' : 's'}`}
					>
						<Star className={`h-5 w-5 ${n <= f.rating ? 'fill-secondary-500 text-secondary-500' : 'text-gray-300'}`} />
					</button>
				))}
				{f.rating > 0 && (
					<button type='button' onClick={() => setF({ ...f, rating: 0 })} className='text-xs text-gray-500 underline'>
						none
					</button>
				)}
			</div>
			<label className='flex items-start gap-2 text-sm text-gray-700'>
				<input
					type='checkbox'
					className='mt-0.5'
					checked={f.share_consent}
					onChange={(e) => setF({ ...f, share_consent: e.target.checked, publish: e.target.checked && f.publish })}
				/>
				They agreed to it being shared
			</label>
			<label className={`flex items-start gap-2 text-sm ${f.share_consent ? 'text-gray-700' : 'text-gray-400'}`}>
				<input
					type='checkbox'
					className='mt-0.5'
					checked={f.publish}
					disabled={!f.share_consent}
					onChange={(e) => setF({ ...f, publish: e.target.checked })}
				/>
				Show it on /elearning now
			</label>
			<div className='flex gap-2'>
				<button
					type='button'
					onClick={save}
					disabled={saving || f.text.trim().length < 3 || (!member && !f.author_name.trim())}
					className='inline-flex items-center gap-1.5 rounded-lg bg-secondary-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-secondary-600 disabled:opacity-50'
				>
					<Plus className='h-4 w-4' /> Add feedback
				</button>
				<button type='button' onClick={onClose} className='rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50'>
					Cancel
				</button>
			</div>
		</div>
	);
};

/**
 * Members' reviews of the platform. Like the course feedback trigger, members
 * are asked on their dashboard after a number of finished lessons, or when
 * you ask them; reviews show on /elearning once you publish them.
 */
const PlatformReviewsCard = () => {
	const { showToast } = useToast();
	const [data, setData] = useState<AdminPlatformReviews | null>(null);
	const [trigger, setTrigger] = useState('0');
	const [asking, setAsking] = useState(false);
	const [newQ, setNewQ] = useState({ question_text: '', question_type: 'text' as 'text' | 'yes_no', is_required: false });
	const [deleting, setDeleting] = useState<AdminPlatformReview | null>(null);
	const [adding, setAdding] = useState(false);

	const load = () =>
		platformReviewService
			.admin()
			.then((d) => {
				setData(d);
				setTrigger(String(d.settings.trigger_lessons));
			})
			.catch(() => setData(null));
	useEffect(() => {
		load();
	}, []);

	const act = async (fn: () => Promise<unknown>, ok: string, fail: string) => {
		try {
			await fn();
			if (ok) showToast(ok, 'success');
			load();
		} catch (err) {
			showToast(platformReviewError(err, fail), 'error');
		}
	};

	const waiting = data?.reviews.filter((r) => !r.is_published).length || 0;
	const askedIds = new Set(data?.requests.map((r) => r.user_id));

	return (
		<div id='platform-reviews' className='mb-8 rounded-xl bg-white p-6 shadow-lg'>
			<div className='flex flex-wrap items-center justify-between gap-2'>
				<h2 className='m-0 flex items-center gap-2 text-xl font-bold text-gray-900'>
					<MessageSquareQuote className='h-5 w-5 text-secondary-600' />
					E-Learning Reviews
					{waiting > 0 && <span className='rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800'>{waiting} to publish</span>}
				</h2>
				<a href='/elearning#reviews' target='_blank' rel='noreferrer' className='text-sm font-medium text-primary-700 hover:underline'>
					View /elearning
				</a>
			</div>
			<p className='m-0 mt-1 text-sm text-gray-600'>
				Members are asked on their dashboard, never unprompted. Their stars and review show on /elearning once you publish them; answers to
				your extra questions stay private.
			</p>

			{/* Asking */}
			<div className='mt-5 grid gap-4 lg:grid-cols-2'>
				<div>
					<p className='m-0 text-sm font-semibold text-gray-900'>Ask members</p>
					<label className='mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-700'>
						Ask automatically after
						<input
							type='number'
							min={0}
							value={trigger}
							onChange={(e) => setTrigger(e.target.value)}
							className='w-20 rounded-lg border border-gray-300 px-2 py-1'
						/>
						finished lessons
						<button
							onClick={() =>
								act(() => platformReviewService.setTrigger(Math.max(0, parseInt(trigger || '0', 10))), 'Saved', 'Could not save.')
							}
							disabled={!data || String(data.settings.trigger_lessons) === trigger}
							className='rounded-lg border border-gray-300 px-3 py-1 hover:bg-gray-50 disabled:opacity-50'
						>
							Save
						</button>
					</label>
					<p className='m-0 mt-1 text-xs text-gray-500'>0 = only when you ask. Each member is asked this way once.</p>
					<button
						onClick={() => setAsking(!asking)}
						className='mt-3 inline-flex items-center gap-1.5 rounded-lg border border-secondary-500 px-3 py-1.5 text-sm font-medium text-secondary-700 hover:bg-secondary-50'
					>
						{asking ? <X className='h-4 w-4' /> : <Send className='h-4 w-4' />}
						{asking ? 'Close' : 'Ask members now'}
					</button>
					{asking && <AskMembers waiting={askedIds} onAsked={load} />}
					{!!data?.requests.length && (
						<div className='mt-3'>
							<p className='m-0 text-xs font-semibold uppercase tracking-wide text-gray-500'>Waiting for an answer</p>
							<ul className='m-0 mt-1 list-none space-y-1 p-0 text-sm'>
								{data.requests.map((q) => (
									<li key={q.id} className='flex items-center gap-2'>
										<span className='font-medium text-gray-900'>{q.name || q.username}</span>
										<span className='text-gray-500'>
											{q.source === 'admin' ? 'asked by you' : 'lesson trigger'} · {day(q.requested_at)}
											{q.snoozed_until && new Date(q.snoozed_until) > new Date() ? ` · said later (until ${day(q.snoozed_until)})` : ''}
										</span>
										<button
											onClick={() => act(() => platformReviewService.cancelRequest(q.id), 'Stopped asking', 'Could not change it.')}
											className='ml-auto text-xs text-gray-500 hover:text-red-600'
										>
											Stop asking
										</button>
									</li>
								))}
							</ul>
						</div>
					)}
					{!!data?.declined && <p className='m-0 mt-2 text-xs text-gray-500'>{data.declined} said no thanks.</p>}
				</div>

				<div>
					<p className='m-0 text-sm font-semibold text-gray-900'>Extra questions (private)</p>
					<p className='m-0 mt-1 text-xs text-gray-500'>Always asked: stars and "Your review". Add anything else you'd like to know.</p>
					<ul className='m-0 mt-2 list-none space-y-1 p-0 text-sm'>
						{data?.questions.map((q) => (
							<li key={q.id} className='flex items-start gap-2'>
								<span className='text-gray-800'>
									{q.question_text}
									<span className='text-xs text-gray-500'>
										{' '}
										· {q.question_type === 'yes_no' ? 'yes/no' : 'written'}
										{q.is_required ? ' · required' : ''}
									</span>
								</span>
								<button
									onClick={() => act(() => platformReviewService.removeQuestion(q.id), '', 'Could not remove it.')}
									className='ml-auto text-gray-400 hover:text-red-600'
									aria-label='Remove question'
								>
									<Trash2 className='h-4 w-4' />
								</button>
							</li>
						))}
					</ul>
					<div className='mt-2 flex flex-wrap items-center gap-2'>
						<input
							value={newQ.question_text}
							onChange={(e) => setNewQ({ ...newQ, question_text: e.target.value })}
							placeholder='e.g. What should we add next?'
							className='min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm'
						/>
						<select
							value={newQ.question_type}
							onChange={(e) => setNewQ({ ...newQ, question_type: e.target.value as 'text' | 'yes_no' })}
							className='rounded-lg border border-gray-300 px-2 py-1.5 text-sm'
						>
							<option value='text'>Written</option>
							<option value='yes_no'>Yes/No</option>
						</select>
						<label className='flex items-center gap-1 text-sm text-gray-700'>
							<input type='checkbox' checked={newQ.is_required} onChange={(e) => setNewQ({ ...newQ, is_required: e.target.checked })} />
							Required
						</label>
						<button
							onClick={() =>
								act(
									async () => {
										await platformReviewService.addQuestion(newQ);
										setNewQ({ question_text: '', question_type: 'text', is_required: false });
									},
									'',
									'Could not add it.'
								)
							}
							disabled={newQ.question_text.trim().length < 3}
							className='inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 text-sm text-white hover:bg-primary-700 disabled:opacity-50'
						>
							<Plus className='h-4 w-4' /> Add
						</button>
					</div>
				</div>
			</div>

			{/* Reviews */}
			<div className='mt-6 flex flex-wrap items-center justify-between gap-2'>
				<p className='m-0 text-sm font-semibold text-gray-900'>Reviews</p>
				<button
					type='button'
					onClick={() => setAdding(!adding)}
					className='inline-flex items-center gap-1.5 rounded-lg border border-secondary-500 px-3 py-1.5 text-sm font-medium text-secondary-700 hover:bg-secondary-50'
				>
					{adding ? <X className='h-4 w-4' /> : <Inbox className='h-4 w-4' />}
					{adding ? 'Close' : 'Add feedback you received'}
				</button>
			</div>
			{adding && <AddReceived onAdded={load} onClose={() => setAdding(false)} />}
			{data && data.reviews.length === 0 && <p className='m-0 mt-2 text-sm text-gray-500'>No reviews yet.</p>}
			<ul className='m-0 mt-2 list-none space-y-3 p-0'>
				{data?.reviews.map((r) => (
					<li key={r.id} className={`rounded-lg border p-4 ${r.is_published ? 'border-gray-200' : 'border-amber-300 bg-amber-50/50'}`}>
						<div className='flex flex-wrap items-center justify-between gap-2'>
							<p className='m-0 font-medium text-gray-900'>
								{r.name || r.username}{' '}
								{r.rating ? (
									<span className='inline-flex align-middle'>
										{[1, 2, 3, 4, 5].map((n) => (
											<Star key={n} className={`h-4 w-4 ${n <= (r.rating || 0) ? 'fill-secondary-500 text-secondary-500' : 'text-gray-300'}`} />
										))}
									</span>
								) : null}
								<span className='ml-2 text-xs text-gray-500'>
									{r.received_via
										? `Received by ${viaLabel(r.received_via)}${r.received_on ? ` · ${day(r.received_on)}` : ''}${r.user_id ? ' · member' : ''}`
										: day(r.updated_at || r.created_at)}
								</span>
							</p>
							<div className='flex items-center gap-2'>
								{r.received_via && (
									<label className='flex items-center gap-1 text-xs text-gray-600'>
										<input
											type='checkbox'
											checked={r.share_consent}
											onChange={(e) =>
												act(
													() => platformReviewService.setConsent(r.id, e.target.checked),
													e.target.checked ? '' : 'Hidden: they have not agreed to it being shared',
													'Could not change it.'
												)
											}
										/>
										Agreed to share
									</label>
								)}
								{r.is_published ? (
									<button
										onClick={() => act(() => platformReviewService.setPublished(r.id, false), 'Hidden from /elearning', 'Could not change it.')}
										className='inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50'
									>
										<EyeOff className='h-4 w-4' /> Hide
									</button>
								) : (
									<button
										onClick={() => act(() => platformReviewService.setPublished(r.id, true), 'Shown on /elearning', 'Could not change it.')}
										disabled={!!r.received_via && !r.share_consent}
										title={r.received_via && !r.share_consent ? 'Tick "Agreed to share" first' : undefined}
										className='inline-flex items-center gap-1 rounded-lg bg-secondary-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-secondary-600 disabled:opacity-50 disabled:cursor-not-allowed'
									>
										<Eye className='h-4 w-4' /> Publish
									</button>
								)}
								<button onClick={() => setDeleting(r)} className='rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600' aria-label='Delete review'>
									<Trash2 className='h-4 w-4' />
								</button>
							</div>
						</div>
						<p className='m-0 mt-2 whitespace-pre-line text-gray-700'>{r.text}</p>
						{r.answers.length > 0 && (
							<dl className='m-0 mt-3 space-y-1 border-t border-gray-200 pt-2 text-sm'>
								{r.answers.map((a, i) => (
									<div key={i}>
										<dt className='text-gray-500'>{a.question}</dt>
										<dd className='m-0 text-gray-800'>{a.yes === null ? a.text : a.yes ? 'Yes' : 'No'}</dd>
									</div>
								))}
							</dl>
						)}
					</li>
				))}
			</ul>
			<ConfirmDialog
				isOpen={!!deleting}
				title='Delete this review?'
				message='It is removed for good, with its answers.'
				confirmText='Delete review'
				variant='danger'
				onConfirm={async () => {
					if (!deleting) return;
					await platformReviewService.remove(deleting.id).catch(() => showToast('Could not delete it.', 'error'));
					setDeleting(null);
					load();
				}}
				onCancel={() => setDeleting(null)}
			/>
		</div>
	);
};

export default PlatformReviewsCard;
