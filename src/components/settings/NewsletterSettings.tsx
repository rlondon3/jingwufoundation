import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import api from '../../services/api';

/** Settings: stop or restart the newsletter without touching the account */
const NewsletterSettings = () => {
	const [subscribed, setSubscribed] = useState<boolean | null>(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		api
			.get('/newsletter/me')
			.then(({ data }) => setSubscribed(data.subscribed))
			.catch(() => setSubscribed(null));
	}, []);

	if (subscribed === null) return null;
	const change = async () => {
		setBusy(true);
		setError(null);
		try {
			const { data } = await api.put('/newsletter/me', { subscribed: !subscribed });
			setSubscribed(data.subscribed);
		} catch (err: any) {
			setError(err?.response?.data?.error || 'Could not change your newsletter setting.');
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className='mb-6 bg-white rounded-lg border border-gray-200 overflow-hidden'>
			<div className='p-4 border-b border-gray-200'>
				<h2 className='text-lg font-semibold'>Newsletter</h2>
			</div>
			<div className='p-4 flex flex-wrap items-center justify-between gap-3'>
				<p className='m-0 flex items-center gap-2 text-gray-800'>
					<Mail className='w-4 h-4 text-secondary-600' />
					{subscribed
						? 'You receive news emails from the Jing Wu Foundation.'
						: "You're unsubscribed from news emails. Your account is unaffected."}
				</p>
				<button
					type='button'
					onClick={change}
					disabled={busy}
					className='px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 disabled:opacity-50'
				>
					{busy ? 'Saving…' : subscribed ? 'Unsubscribe' : 'Subscribe again'}
				</button>
			</div>
			{error && <p className='m-0 px-4 pb-4 text-sm text-red-700'>{error}</p>}
		</div>
	);
};

export default NewsletterSettings;
