import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, Clock, Crown, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatDate, Membership, membershipError, membershipService } from '../services/membershipService';

/**
 * /app/membership/welcome: where Stripe and PayPal send a new member. The
 * payment is confirmed with the provider before the Series open.
 */
const MembershipWelcomePage = () => {
	const [params] = useSearchParams();
	const { refreshUserData } = useAuth();
	const [state, setState] = useState<'checking' | 'ready' | 'pending' | 'error'>('checking');
	const [membership, setMembership] = useState<Membership | null>(null);
	const [error, setError] = useState('');
	const started = useRef(false);

	useEffect(() => {
		if (started.current) return;
		started.current = true;
		const sessionId = params.get('session_id');
		const subscriptionId = params.get('subscription_id');
		if (!sessionId && !subscriptionId) {
			setError('This page is reached from the Series Pass payment page.');
			setState('error');
			return;
		}

		// PayPal can take a few seconds to activate a new subscription
		let tries = 0;
		const check = async () => {
			try {
				const m = await membershipService.confirm(sessionId ? { session_id: sessionId } : { subscription_id: subscriptionId! });
				if (m?.has_access) {
					setMembership(m);
					setState('ready');
					await refreshUserData();
					return;
				}
				if (++tries < 6) {
					setTimeout(check, 3000);
				} else {
					setState('pending');
				}
			} catch (err) {
				setError(membershipError(err, 'We could not confirm your Series Pass.'));
				setState('error');
			}
		};
		check();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	return (
		<div className='min-h-[70vh] flex items-center justify-center p-6'>
			<div className='max-w-lg w-full bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center'>
				{state === 'checking' && (
					<>
						<Loader2 className='w-10 h-10 mx-auto animate-spin text-primary-600' />
						<h1 className='mt-4 text-2xl font-bold text-gray-900'>Confirming your Series Pass…</h1>
						<p className='text-gray-600'>This takes a few seconds.</p>
					</>
				)}
				{state === 'ready' && membership && (
					<>
						<div className='mx-auto w-14 h-14 rounded-full bg-green-100 flex items-center justify-center'>
							<CheckCircle className='w-8 h-8 text-green-600' />
						</div>
						<h1 className='mt-4 text-2xl font-bold text-gray-900 flex items-center justify-center gap-2'>
							<Crown className='w-6 h-6 text-secondary-600' />
							Your Series Pass is ready
						</h1>
						<p className='text-gray-700'>
							Every Series is open to you now. Your pass renews on {formatDate(membership.current_period_end)};
							you can cancel anytime from your dashboard.
						</p>
						<Link
							to='/app/series'
							className='mt-4 inline-block px-6 py-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-semibold no-underline'
						>
							Start watching
						</Link>
					</>
				)}
				{state === 'pending' && (
					<>
						<Clock className='w-10 h-10 mx-auto text-secondary-600' />
						<h1 className='mt-4 text-2xl font-bold text-gray-900'>Your payment is on its way</h1>
						<p className='text-gray-700'>
							The payment hasn't cleared yet. The Series open as soon as it does; we'll take care of it, there's
							nothing more you need to do.
						</p>
						<Link to='/app' className='mt-4 inline-block text-primary-700 underline'>
							Back to the dashboard
						</Link>
					</>
				)}
				{state === 'error' && (
					<>
						<h1 className='text-2xl font-bold text-gray-900'>Something went wrong</h1>
						<p className='text-gray-700'>{error}</p>
						<p className='text-gray-600 text-sm'>
							If you were charged, your Series Pass will still start; contact us through Support if it doesn't.
						</p>
						<Link to='/app/series' className='mt-2 inline-block text-primary-700 underline'>
							Back to the Series
						</Link>
					</>
				)}
			</div>
		</div>
	);
};

export default MembershipWelcomePage;
