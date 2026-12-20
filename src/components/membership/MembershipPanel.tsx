import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Check, CreditCard, Crown, Loader2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import {
	formatDate,
	formatPrice,
	Membership,
	membershipError,
	MembershipInfo,
	membershipService,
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

const JoinButtons = ({ busy, join }: { busy: string | null; join: (p: 'stripe' | 'paypal') => void }) => (
	<div className='flex flex-wrap gap-2'>
		<button
			type='button'
			onClick={() => join('stripe')}
			disabled={busy !== null}
			className='inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-semibold disabled:opacity-60'
		>
			{busy === 'stripe' ? <Loader2 className='w-4 h-4 animate-spin' /> : <CreditCard className='w-4 h-4' />}
			Join with card
		</button>
		<button
			type='button'
			onClick={() => join('paypal')}
			disabled={busy !== null}
			className='inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#ffc439] hover:bg-[#f2ba36] text-gray-900 font-semibold disabled:opacity-60'
		>
			{busy === 'paypal' && <Loader2 className='w-4 h-4 animate-spin' />}
			Join with PayPal
		</button>
	</div>
);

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

	if (!info) return null;
	const m = info.membership;
	const member = m?.has_access;
	if (!member && (variant === 'dashboard' || !info.available)) return null;

	const join = async (provider: 'stripe' | 'paypal') => {
		setBusy(provider);
		try {
			await membershipService.checkout(provider);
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
					? `Series Pass cancelled. You keep every Series until ${formatDate(updated?.current_period_end || m!.current_period_end)}.`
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
		return (
			<section className='rounded-xl border border-primary-200 bg-primary-50/60 p-5'>
				<div className='flex flex-wrap items-start justify-between gap-4'>
					<div>
						<p className='m-0 flex items-center gap-2 font-semibold text-primary-900'>
							<Crown className='w-5 h-5 text-secondary-600' />
							Series Pass
						</p>
						<p className='m-0 mt-1 text-gray-700'>Every Series is included{variant === 'dashboard' ? '' : ': open any of them below'}.</p>
						<p className='m-0 mt-1 text-sm text-gray-600 flex items-center gap-1.5'>
							<CalendarClock className='w-4 h-4' />
							{given
								? `Given to you, until ${formatDate(m.current_period_end)}.`
								: ending
								? `Ends ${formatDate(m.current_period_end)}: it won't renew.`
								: m.status === 'past_due'
									? `Your last payment didn't go through. Please update your payment method.`
									: `Renews ${formatDate(m.current_period_end)} · ${formatPrice(m.price_cents)}/month`}
						</p>
					</div>
					<div className='flex flex-wrap items-center gap-2'>
						{variant === 'dashboard' && (
							<Link to='/app/series' className='px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium no-underline'>
								Go to Series
							</Link>
						)}
						{ending && m.provider === 'stripe' && m.status !== 'cancelled' ? (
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
				<ConfirmDialog
					isOpen={confirmCancel}
					title='Cancel your Series Pass?'
					message={`It won't renew. You keep every Series until ${formatDate(m.current_period_end)}, and your progress is saved if you come back.`}
					confirmText={busy === 'cancel' ? 'Cancelling…' : 'Cancel Series Pass'}
					cancelText='Keep it'
					variant='danger'
					onConfirm={() => act('cancel')}
					onCancel={() => setConfirmCancel(false)}
				/>
			</section>
		);
	}

	return (
		<section className='rounded-xl border border-secondary-200 bg-gradient-to-br from-secondary-50 to-white p-6 shadow-sm'>
			<div className='flex flex-wrap items-center justify-between gap-5'>
				<div className='max-w-xl'>
					<p className='m-0 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-secondary-700'>
						<Crown className='w-4 h-4' />
						Series Pass
					</p>
					<h2 className='m-0 mt-1 text-2xl font-bold text-gray-900'>
						Every Series, {formatPrice(info.price_cents)} a month
					</h2>
					<p className='m-0 mt-1 text-gray-700'>
						Watch all of them, including new Series as they come out. Cancel anytime; you keep access to the end of
						the month you paid for.
					</p>
				</div>
				<JoinButtons busy={busy} join={join} />
			</div>
		</section>
	);
};

export default MembershipPanel;
