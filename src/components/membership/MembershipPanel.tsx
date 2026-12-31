import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Check, CreditCard, Crown, Loader2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import ContinueLearning from './ContinueLearning';
import {
	formatDate,
	formatPrice,
	Membership,
	membershipError,
	MembershipInfo,
	membershipService,
	PENDING_JOIN_KEY,
	SIGNUPS_CLOSED_NOTE,
} from '../../services/membershipService';

/** The membership offer and the student's membership, loaded once per page */
export const useMembership = () => {
	const [info, setInfo] = useState<MembershipInfo | null>(null);
	const load = useCallback(() => {
		membershipService
			.get()
			.then(setInfo)
			.catch(() => setInfo(null));
	}, []);
	useEffect(load, [load]);
	const setMembership = (membership: Membership | null) => setInfo((i) => (i ? { ...i, membership } : i));
	return { info, reload: load, setMembership };
};

type Plan = 'monthly' | 'yearly';

export const JoinButtons = ({
	busy,
	join,
	plan = 'monthly',
	stacked = false,
	closed = false,
	terms,
}: {
	busy: string | null;
	join: (p: 'stripe' | 'paypal', plan: Plan) => void;
	plan?: Plan;
	stacked?: boolean;
	/** Sign-ups switched off in the admin: shown, but can't be pressed */
	closed?: boolean;
	/** The automatic renewal terms (from the server): shown above the buttons and agreed to first */
	terms?: string | null;
}) => {
	const [agreed, setAgreed] = useState(false);
	const off = busy !== null || closed || !terms || !agreed;
	return (
		<div className='grid gap-3'>
			{terms && !closed && (
				<div className='rounded-lg border border-gray-200 bg-gray-50 p-3 text-left text-xs leading-relaxed text-gray-700'>
					<p className='m-0'>{terms}</p>
					<label className='mt-2 flex cursor-pointer items-start gap-2 font-medium text-gray-900'>
						<input
							type='checkbox'
							checked={agreed}
							onChange={(e) => setAgreed(e.target.checked)}
							className='mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-secondary-600 focus:ring-secondary-500'
						/>
						<span>I agree that my Series Pass renews automatically on these terms until I cancel.</span>
					</label>
				</div>
			)}
			<div className={stacked ? 'grid gap-2' : 'flex flex-wrap gap-2'}>
				<button
					type='button'
					onClick={() => join('stripe', plan)}
					disabled={off}
					className='inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-semibold disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-primary-600'
				>
					{busy === 'stripe' ? <Loader2 className='w-4 h-4 animate-spin' /> : <CreditCard className='w-4 h-4' />}
					Join with card
				</button>
				<button
					type='button'
					onClick={() => join('paypal', plan)}
					disabled={off}
					className='inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#ffc439] hover:bg-[#f2ba36] text-gray-900 font-semibold disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-[#ffc439]'
				>
					{busy === 'paypal' && <Loader2 className='w-4 h-4 animate-spin' />}
					Join with PayPal
				</button>
			</div>
		</div>
	);
};

/**
 * The Series membership: an offer to join, or the member's status with
 * cancel / resume. `variant='dashboard'` shows nothing to non-members.
 */
const MembershipPanel = ({
	info,
	onMembership,
	variant = 'series',
}: {
	info: MembershipInfo | null;
	onMembership: (m: Membership | null) => void;
	variant?: 'series' | 'dashboard';
}) => {
	const { showToast } = useToast();
	const [busy, setBusy] = useState<string | null>(null);
	const [confirmCancel, setConfirmCancel] = useState(false);
	const [confirmYearly, setConfirmYearly] = useState(false);
	// A plan picked on /elearning before signing up: shown first, ready to pay
	const [chosen, setChosen] = useState<Plan | null>(null);

	useEffect(() => {
		if (!info || info.membership?.has_access) return;
		let pending: { plan?: Plan } | null = null;
		try {
			pending = JSON.parse(localStorage.getItem(PENDING_JOIN_KEY) || 'null');
		} catch {
			pending = null;
		}
		if (!pending?.plan) return;
		localStorage.removeItem(PENDING_JOIN_KEY);
		if (!(pending.plan === 'yearly' ? info.yearly_available : info.available)) return;
		setChosen(pending.plan);
		setTimeout(() => document.getElementById(`pass-plan-${pending?.plan}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
	}, [info]);

	if (!info) return null;
	const m = info.membership;
	const member = m?.has_access;
	const anyOpen = info.available || info.yearly_available;
	// Sign-ups off: the plans still show (buttons off) as long as they have a price
	const priced = info.price_cents > 0 || info.yearly_price_cents > 0;
	if (!member && !anyOpen && !priced) return null;

	const join = async (provider: 'stripe' | 'paypal', plan: Plan = 'monthly') => {
		setBusy(provider);
		try {
			await membershipService.checkout(provider, plan);
		} catch (err) {
			showToast(membershipError(err, 'Could not open the payment page.'), 'error');
			setBusy(null);
		}
	};

	const act = async (what: 'cancel' | 'resume') => {
		setBusy(what);
		try {
			const updated = await (what === 'cancel' ? membershipService.cancel() : membershipService.resume());
			onMembership(updated);
			showToast(
				what === 'cancel'
					? `Series Pass cancelled. You keep your Series Pass until ${formatDate(updated?.current_period_end || m!.current_period_end)}.`
					: 'Your Series Pass will renew as usual.',
				'success'
			);
		} catch (err) {
			showToast(membershipError(err, `Could not ${what} the Series Pass.`), 'error');
		} finally {
			setBusy(null);
			setConfirmCancel(false);
		}
	};

	if (member && m) {
		// Given by the admin: no payment, nothing to cancel or renew
		const given = m.status === 'granted';
		const ending = !given && (m.cancel_at_period_end || m.status === 'cancelled');
		const yearly = m.plan === 'yearly';
		const course = info.courses?.choices.find((c) => c.is_current);
		return (
			<section id='series-pass' className='scroll-mt-24 rounded-xl border border-primary-200 bg-primary-50/60 p-5'>
				<div className='flex flex-wrap items-start justify-between gap-4'>
					<div>
						<p className='m-0 flex items-center gap-2 font-semibold text-primary-900'>
							<Crown className='w-5 h-5 text-secondary-600' />
							{yearly ? 'Yearly' : 'Monthly'} Series Pass
						</p>
						<p className='m-0 mt-1 text-gray-700'>
							{yearly
								? 'Every playlist, Series, Series Pass article, course and ebook is open to you, with one Q&A session and one video review a month.'
								: 'Open to you: one Series of your choice (switch once a month), Series Pass articles, including up to two from each course, one Q&A session a month, the first chapters of every ebook, and one course of your choice, a module a month.'}
						</p>
						{!yearly && info.series && (
							<p className='m-0 mt-1 text-sm text-gray-700'>
								{info.series.course_id ? (
									<>
										Your Series:{' '}
										<Link to={`/app/course/${info.series.course_id}`} className='font-medium text-primary-700 hover:underline'>
											{info.series.title}
										</Link>
										{info.series.next_switch_at ? ` (you can switch on ${formatDate(info.series.next_switch_at)})` : ''}.
									</>
								) : (
									<>
										Choose your Series from{' '}
										<Link to='/app/series' className='font-medium text-primary-700 hover:underline'>
											Series
										</Link>
										.
									</>
								)}
							</p>
						)}
						{!yearly && !course && (
							<p className='m-0 mt-1 text-sm text-gray-700'>
								Choose your course from{' '}
								<Link to='/app/courses' className='font-medium text-primary-700 hover:underline'>
									Courses
								</Link>
								.
							</p>
						)}
						<p className='m-0 mt-1 text-sm text-gray-600 flex items-center gap-1.5'>
							<CalendarClock className='w-4 h-4' />
							{given
								? `Given to you, until ${formatDate(m.current_period_end)}.`
								: ending
								? `Ends ${formatDate(m.current_period_end)}: it won't renew.`
								: m.status === 'past_due'
									? `Your last payment didn't go through. Please update your payment method.`
									: `Renews ${formatDate(m.current_period_end)} · ${formatPrice(m.price_cents)}/${yearly ? 'year' : 'month'}`}
						</p>
					</div>
					<div className='flex flex-wrap items-center gap-2'>
						{variant === 'dashboard' && (
							<>
								<Link to='/app/series' className='px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium no-underline'>
									Go to Series
								</Link>
								<Link to='/app/series-pass' className='px-4 py-2 rounded-lg border border-primary-300 bg-white text-primary-800 text-sm font-medium no-underline hover:bg-primary-50'>
									Manage my Pass
								</Link>
							</>
						)}
						{variant !== 'dashboard' && !yearly && !given && !ending && info.yearly_available && (
							<button
								type='button'
								onClick={() => setConfirmYearly(true)}
								disabled={busy !== null}
								className='inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary-600 hover:bg-secondary-700 text-white text-sm font-medium disabled:opacity-60'
							>
								<Crown className='w-4 h-4' />
								Go yearly · {formatPrice(info.yearly_price_cents)}
							</button>
						)}
						{variant === 'dashboard' ? null : ending && m.provider === 'stripe' && m.status !== 'cancelled' ? (
							<button
								type='button'
								onClick={() => act('resume')}
								disabled={busy !== null}
								className='inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-primary-300 bg-white text-primary-800 text-sm font-medium hover:bg-primary-50 disabled:opacity-60'
							>
								{busy === 'resume' ? <Loader2 className='w-4 h-4 animate-spin' /> : <Check className='w-4 h-4' />}
								Keep my Series Pass
							</button>
						) : (
							!ending && !given && (
								<button
									type='button'
									onClick={() => setConfirmCancel(true)}
									disabled={busy !== null}
									className='px-4 py-2 rounded-lg text-sm text-gray-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-60'
								>
									Cancel Series Pass
								</button>
							)
						)}
					</div>
				</div>
				{/* Quick navigation: where to pick up */}
				<ContinueLearning monthlyCourse={yearly ? undefined : course} />
				<ConfirmDialog
					isOpen={confirmCancel}
					title='Cancel your Series Pass?'
					message={`It won't renew. You keep your access until ${formatDate(m.current_period_end)}, and your progress is saved if you come back.`}
					confirmText={busy === 'cancel' ? 'Cancelling…' : 'Cancel Series Pass'}
					cancelText='Keep it'
					variant='danger'
					onConfirm={() => act('cancel')}
					onCancel={() => setConfirmCancel(false)}
				/>
				{/* A given Pass, or a cancelled one that can't be resumed: subscribe to keep going */}
				{variant !== 'dashboard' &&
					(given || (ending && !(m.provider === 'stripe' && m.status !== 'cancelled'))) &&
					(info.available || info.yearly_available) && (
						<div className='mt-4 rounded-lg border border-gray-200 bg-white p-4'>
							<p className='m-0 font-medium text-gray-900'>
								{given
									? `Your Pass was given to you and ends on ${formatDate(m.current_period_end)}.`
									: `Your Pass ends on ${formatDate(m.current_period_end)} and won't renew.`}
							</p>
							<p className='m-0 mt-1 text-sm text-gray-600'>
								To keep it after that, subscribe to one of the plans below. Nothing is charged until you choose one.
							</p>
							<div className='mt-3 flex flex-wrap gap-x-6 gap-y-3'>
								{info.available && (
									<div>
										<p className='m-0 mb-2 text-sm text-gray-600'>Monthly · {formatPrice(info.price_cents)} a month</p>
										<JoinButtons busy={busy} join={join} plan='monthly' terms={info.renewal_terms?.monthly} />
									</div>
								)}
								{info.yearly_available && (
									<div>
										<p className='m-0 mb-2 text-sm text-gray-600'>Yearly · {formatPrice(info.yearly_price_cents)} a year</p>
										<JoinButtons busy={busy} join={join} plan='yearly' terms={info.renewal_terms?.yearly} />
									</div>
								)}
							</div>
						</div>
					)}
				{confirmYearly && (
					<div className='mt-4 rounded-lg border border-secondary-200 bg-white p-4'>
						<p className='m-0 font-medium text-gray-900'>
							Move to the yearly Pass, {formatPrice(info.yearly_price_cents)} a year?
						</p>
						<p className='m-0 mt-1 mb-3 text-sm text-gray-600'>
							Every course and ebook opens at once. Your monthly Pass stops when the yearly payment goes through.
						</p>
						<div className='flex flex-wrap items-center gap-3'>
							<JoinButtons busy={busy} join={join} plan='yearly' terms={info.renewal_terms?.yearly} />
							<button type='button' onClick={() => setConfirmYearly(false)} className='text-sm text-gray-600 hover:underline'>
								Not now
							</button>
						</div>
					</div>
				)}
			</section>
		);
	}

	const perPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`;
	// Yearly against twelve monthly payments
	const saving = info.price_cents > 0 && info.yearly_price_cents > 0 ? info.price_cents * 12 - info.yearly_price_cents : 0;
	const plans = [
		info.price_cents > 0 && {
			plan: 'monthly' as Plan,
			name: 'Monthly',
			price: perPrice(info.price_cents),
			per: 'month',
			note: null as string | null,
			perks: [
				'One Series of your choice, in full (switch once a month)',
				'Series Pass articles, including up to two from each course',
				'One Q&A session a month',
				'The first chapters of every ebook',
				'One course of your choice, a module a month',
			],
		},
		info.yearly_price_cents > 0 && {
			plan: 'yearly' as Plan,
			name: 'Yearly',
			price: perPrice(info.yearly_price_cents),
			per: 'year',
			note: `About ${perPrice(Math.round(info.yearly_price_cents / 12))} a month`,
			perks: [...(info.price_cents > 0 ? ['Everything in Monthly'] : []), 'Every Series, in full', 'Every course, in full', 'Every ebook, in full', 'One video review a month'],
		},
	].filter(Boolean) as { plan: Plan; name: string; price: string; per: string; note: string | null; perks: string[] }[];

	return (
		<section id='series-pass' className='scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm'>
			<p className='m-0 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-secondary-700'>
				<Crown className='w-4 h-4' />
				Series Pass
			</p>
			<div className={`mt-4 grid gap-5 ${plans.length > 1 ? 'md:grid-cols-2' : 'max-w-md'}`}>
				{plans.map((p) => {
					const featured = p.plan === 'yearly';
					return (
						<div
							key={p.plan}
							id={`pass-plan-${p.plan}`}
							className={`relative flex flex-col rounded-xl p-5 ${
								featured ? 'border-2 border-secondary-500 bg-secondary-50/40' : 'border border-gray-200 bg-white'
							} ${chosen === p.plan ? 'ring-4 ring-secondary-300' : ''}`}
						>
							{featured && saving > 0 && (
								<span className='absolute -top-3 right-4 rounded-full bg-secondary-600 px-3 py-1 text-xs font-semibold text-white shadow-sm'>
									Save {perPrice(saving)}
								</span>
							)}
							<p className='m-0 text-sm font-semibold uppercase tracking-wide text-gray-500'>{p.name}</p>
							<p className='m-0 mt-2 flex items-baseline gap-1'>
								<span className='text-4xl font-bold text-gray-900'>{p.price}</span>
								<span className='text-gray-500'>/{p.per}</span>
							</p>
							<p className='m-0 mt-1 h-5 text-sm text-gray-500'>{p.note}</p>
							<ul className='m-0 mt-4 mb-6 list-none space-y-2.5 p-0'>
								{p.perks.map((perk, i) => (
									<li key={perk} className='flex items-start gap-2.5 text-gray-700'>
										<Check
											className={`mt-0.5 h-5 w-5 shrink-0 ${featured ? 'text-secondary-600' : 'text-primary-600'}`}
										/>
										<span className={featured && i === 0 && info.price_cents > 0 ? 'font-medium text-gray-900' : ''}>{perk}</span>
									</li>
								))}
							</ul>
							<div className='mt-auto'>
								{chosen === p.plan && (
									<p className='m-0 mb-2 text-sm font-medium text-secondary-800'>Your account is ready. Finish joining:</p>
								)}
								<JoinButtons
									busy={busy}
									join={join}
									plan={p.plan}
									stacked
									terms={info.renewal_terms?.[p.plan]}
									closed={!(p.plan === 'yearly' ? info.yearly_available : info.available)}
								/>
							</div>
						</div>
					);
				})}
			</div>
			{anyOpen ? (
				<p className='m-0 mt-4 text-center text-sm text-gray-500'>
					Cancel anytime. You keep access to the end of the month or year you paid for.
				</p>
			) : (
				<p className='m-0 mt-4 text-center font-medium text-gray-700'>{SIGNUPS_CLOSED_NOTE}</p>
			)}
		</section>
	);
};

export default MembershipPanel;
