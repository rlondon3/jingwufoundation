import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Crown } from 'lucide-react';
import ConfirmDialog from '../ui/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import { formatDate, membershipError, membershipService, type MembershipInfo } from '../../services/membershipService';

/** The member's monthly Series Pass, if they're on it (the plan that picks one Series) */
export const monthlyPick = (info?: MembershipInfo | null) =>
	info?.membership?.has_access && info.membership.plan !== 'yearly' ? info.series : null;

/**
 * Monthly Series Pass: "Make this my Series". One Series is open at a time;
 * switching is allowed once a month. The one they leave keeps the lessons
 * already out; lessons released later open when they pick it again.
 */
const SeriesPickButton = ({
	series,
	info,
	onPicked,
	className = '',
}: {
	series: { id: string | number; title: string };
	info?: MembershipInfo | null;
	onPicked: () => void;
	className?: string;
}) => {
	const { showToast } = useToast();
	const [busy, setBusy] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const pick = monthlyPick(info);
	if (!info?.membership?.has_access || info.membership.plan === 'yearly' || !info.series) return null;
	if (pick?.course_id === Number(series.id)) return null;

	const waiting = !!(pick?.course_id && pick.next_switch_at);
	const go = async () => {
		setBusy(true);
		try {
			await membershipService.pickSeries(Number(series.id));
			showToast(`${series.title} is open with your Series Pass.`, 'success');
			onPicked();
		} catch (err) {
			showToast(membershipError(err, 'Could not pick this Series.'), 'error');
		} finally {
			setBusy(false);
			setConfirming(false);
		}
	};

	return (
		// Clicks here (the dialog too: React passes portal clicks up) never reach the Series card around it
		<div className={className} onClick={(e) => e.stopPropagation()}>
			<button
				type='button'
				onClick={(e) => {
					e.stopPropagation();
					if (pick?.course_id) setConfirming(true);
					else go();
				}}
				disabled={busy || waiting}
				className='inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg border border-primary-300 bg-white text-primary-800 font-medium hover:bg-primary-50 disabled:opacity-60'
			>
				<Crown className='w-4 h-4 text-secondary-600' />
				{pick?.course_id ? 'Switch to this Series' : 'Make this my Series'}
			</button>
			<p className='m-0 mt-1 text-xs text-gray-500'>
				{waiting
					? `You can switch your Series again on ${formatDate(pick!.next_switch_at!)}.`
					: pick?.course_id
						? `Your Pass has ${pick.title} open. You can switch once a month.`
						: 'Your monthly Pass opens one Series of your choice.'}
			</p>
			{/* On a page, not inside the card: a card clips it and its own click opens the Series */}
			{createPortal(
			<ConfirmDialog
				isOpen={confirming}
				title='Switch your Series?'
				message={`${series.title} opens in full. You keep the ${pick?.title} lessons that are out now; its new lessons open when you pick it again. You can switch again in a month.`}
				confirmText={busy ? 'Switching…' : 'Switch Series'}
				cancelText={`Keep ${pick?.title ?? 'my Series'}`}
				onConfirm={go}
				onCancel={() => setConfirming(false)}
			/>,
			document.body
			)}
		</div>
	);
};

export default SeriesPickButton;
