import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { playlistError, playlistService } from '../services/playlistService';

/** /app/verify-email?token=…: the link in the "confirm your email" message */
const VerifyEmailPage = () => {
	const [params] = useSearchParams();
	const token = params.get('token') || '';
	const [state, setState] = useState<'working' | 'done' | 'failed'>('working');
	const [unlocked, setUnlocked] = useState<string | null>(null);
	const [error, setError] = useState('');
	const ran = useRef(false);

	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	useEffect(() => {
		// Once: the token works a single time (and StrictMode runs effects twice)
		if (ran.current) return;
		ran.current = true;
		if (!token) {
			setError('This confirmation link is incomplete.');
			setState('failed');
			return;
		}
		playlistService
			.verifyEmail(token)
			.then((r) => {
				setUnlocked(r.unlocked_playlist);
				setState('done');
			})
			.catch((err) => {
				setError(playlistError(err, 'This confirmation link did not work.'));
				setState('failed');
			});
	}, [token]);

	const signedIn = !!localStorage.getItem('authToken');

	return (
		<div className='min-h-screen bg-stone-950 flex items-center justify-center p-4'>
			<div className='w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 text-center'>
				{state === 'working' && (
					<>
						<Loader2 className='w-10 h-10 mx-auto text-primary-600 animate-spin' />
						<p className='mt-4 text-gray-700'>Confirming your email…</p>
					</>
				)}
				{state === 'done' && (
					<>
						<CheckCircle2 className='w-12 h-12 mx-auto text-green-600' />
						<h1 className='mt-4 text-2xl font-bold text-gray-900'>Email confirmed</h1>
						<p className='mt-2 text-gray-600'>
							{unlocked ? (
								<>
									<span className='font-semibold text-gray-900'>{unlocked}</span> is unlocked for you and the
									friend who invited you.
								</>
							) : (
								'Thank you. Your account is all set.'
							)}
						</p>
						<Link
							to={signedIn ? '/app' : '/app/login'}
							className='inline-block mt-6 px-6 py-3 rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white font-semibold'
						>
							{signedIn ? (unlocked ? 'Watch the series' : 'Go to E-Learning') : 'Sign in'}
						</Link>
					</>
				)}
				{state === 'failed' && (
					<>
						<XCircle className='w-12 h-12 mx-auto text-red-500' />
						<h1 className='mt-4 text-2xl font-bold text-gray-900'>Link not valid</h1>
						<p className='mt-2 text-gray-600'>{error}</p>
						<p className='mt-2 text-sm text-gray-500'>
							Sign in to E-Learning and use “Resend the email” on your dashboard to get a new link.
						</p>
						<Link
							to={signedIn ? '/app' : '/app/login'}
							className='inline-block mt-6 px-6 py-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-semibold'
						>
							{signedIn ? 'Go to E-Learning' : 'Sign in'}
						</Link>
					</>
				)}
			</div>
		</div>
	);
};

export default VerifyEmailPage;
