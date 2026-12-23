import { Link } from 'react-router-dom';
import { Crown } from 'lucide-react';
import { useMembership } from '../membership/MembershipPanel';
import { formatDate, formatPrice } from '../../services/membershipService';

/**
 * Settings: the member's Series Pass in one line. Managing it (cancel,
 * resume, go yearly, join) happens on the Series Pass page.
 */
const SubscriptionSettings = () => {
	const { info } = useMembership();
	if (!info) return null;
	const m = info.membership;
	const member = !!m?.has_access;
	// Nothing to show while the Pass isn't on sale and they don't have one
	if (!member && !info.available && !info.yearly_available) return null;

	let line = 'No Series Pass';
	if (member && m) {
		const plan = m.plan === 'yearly' ? 'Yearly' : 'Monthly';
		line =
			m.status === 'granted'
				? `Series Pass · ${plan}: given to you until ${formatDate(m.current_period_end)}`
				: m.cancel_at_period_end || m.status === 'cancelled'
				? `Series Pass · ${plan}: ends ${formatDate(m.current_period_end)}, won't renew`
				: m.status === 'past_due'
				? `Series Pass · ${plan}: the last payment didn't go through`
				: `Series Pass · ${plan}: renews ${formatDate(m.current_period_end)} · ${formatPrice(m.price_cents)}/${
						m.plan === 'yearly' ? 'year' : 'month'
				  }`;
	}

	return (
		<div className='mb-6 bg-white rounded-lg border border-gray-200 overflow-hidden'>
			<div className='p-4 border-b border-gray-200'>
				<h2 className='text-lg font-semibold'>Subscription</h2>
			</div>
			<div className='p-4 flex flex-wrap items-center justify-between gap-3'>
				<p className='m-0 flex items-center gap-2 text-gray-800'>
					<Crown className='w-4 h-4 text-secondary-600' />
					{line}
				</p>
				<Link
					to='/app/series-pass'
					className='px-4 py-2 rounded-lg border border-primary-300 bg-white text-primary-800 text-sm font-medium no-underline hover:bg-primary-50'
				>
					{member ? 'Manage my Pass' : 'See the plans'}
				</Link>
			</div>
		</div>
	);
};

export default SubscriptionSettings;
