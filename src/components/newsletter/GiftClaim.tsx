import React, { useEffect, useState } from 'react';
import { Gift, CheckCircle, Loader2 } from 'lucide-react';
import newsletterService, { apiError, GiftInfo } from '../../services/newsletterService';
import { trackEvent } from '../../utils/analytics';

/** The gift code saved in this browser, kept in sync across components */
export const useStoredGift = (): GiftInfo | null => {
	const [gift, setGift] = useState<GiftInfo | null>(() => newsletterService.storedGift());
	useEffect(() => {
		const update = () => setGift(newsletterService.storedGift());
		window.addEventListener('jwf-gift-change', update);
		window.addEventListener('storage', update);
		return () => {
			window.removeEventListener('jwf-gift-change', update);
			window.removeEventListener('storage', update);
		};
	}, []);
	return gift;
};

interface Props {
	resourceId: number;
	title: string;
	/**
	 * card: a button on a /publications card, shown only when a code is saved.
	 * page: the publication page, which also lets you type a code in.
	 */
	variant: 'card' | 'page';
}

/**
 * Claim this publication as the free ebook from a newsletter gift code.
 * Asks to confirm first, because a code works once.
 */
const GiftClaim = ({ resourceId, title, variant }: Props) => {
	const gift = useStoredGift();
	const [typed, setTyped] = useState('');
	const [entering, setEntering] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
	const [message, setMessage] = useState('');
	const [sentTo, setSentTo] = useState<string | null>(null);
	const card = variant === 'card';

	const stop = (e: React.SyntheticEvent) => e.stopPropagation();

	// A typed code is checked first, so mistakes show before the confirm step
	const submitTypedCode = async (e: React.FormEvent) => {
		e.preventDefault();
		setStatus('sending');
		try {
			newsletterService.storeGift(await newsletterService.checkGift(typed.trim()));
			setStatus('idle');
			setEntering(false);
			setConfirming(true);
		} catch (error) {
			setStatus('error');
			setMessage(apiError(error, "We couldn't check that code. Please try again."));
		}
	};

	const claim = async () => {
		if (!gift) return;
		setStatus('sending');
		try {
			const result = await newsletterService.redeemGift(gift.code, resourceId);
			newsletterService.clearGift();
			setSentTo(result.email);
			trackEvent('newsletter_gift_claimed', { resource_id: resourceId });
		} catch (error) {
			// If the code itself is used up or unknown, stop offering it. (A 404
			// can also mean the book is unavailable, so ask about the code.)
			newsletterService.checkGift(gift.code).catch(() => newsletterService.clearGift());
			setStatus('error');
			setMessage(apiError(error, 'Something went wrong. Please try again.'));
			setConfirming(false);
		}
	};

	const box = card
		? 'mb-3 rounded-lg bg-white/15 backdrop-blur-sm p-3 text-white text-sm'
		: 'rounded-lg border border-secondary-200 bg-secondary-50 p-4 text-sm text-gray-800 text-left';

	if (sentTo) {
		return (
			<div className={box} onClick={stop} role='status'>
				<p className='flex items-start gap-2'>
					<CheckCircle className='w-4 h-4 mt-0.5 shrink-0 text-green-500' />
					<span>
						<strong>{title}</strong> is on its way to {sentTo}. Enjoy the read.
					</span>
				</p>
			</div>
		);
	}

	const errorLine = status === 'error' && (
		<p role='alert' className={`mt-2 ${card ? 'text-red-200' : 'text-red-700'}`}>
			{message}
		</p>
	);

	if (gift && confirming) {
		return (
			<div className={box} onClick={stop}>
				<p className='mb-3'>
					Claim <strong>{title}</strong> as your free ebook? It will be emailed to{' '}
					{gift.email}. Your code works once.
				</p>
				<div className='flex gap-2'>
					<button
						type='button'
						onClick={claim}
						disabled={status === 'sending'}
						className='flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-secondary-500 text-white font-medium hover:bg-secondary-600 disabled:opacity-60'
					>
						{status === 'sending' && <Loader2 className='w-4 h-4 animate-spin' />}
						{status === 'sending' ? 'Sending your book…' : 'Yes, send it'}
					</button>
					<button
						type='button'
						onClick={() => setConfirming(false)}
						disabled={status === 'sending'}
						className={`px-3 py-2 rounded-md ${
							card ? 'bg-white/20 hover:bg-white/30' : 'bg-white border border-gray-300 hover:bg-gray-50'
						}`}
					>
						Cancel
					</button>
				</div>
			</div>
		);
	}

	if (gift) {
		return (
			<div onClick={stop} className={card ? 'mb-3' : ''}>
				<button
					type='button'
					onClick={() => {
						setStatus('idle');
						setConfirming(true);
					}}
					className='w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-secondary-500 text-white font-medium hover:bg-secondary-600 transition-colors'
				>
					<Gift className='w-4 h-4' />
					Claim free with gift code
				</button>
				{errorLine}
			</div>
		);
	}

	// No saved code: cards show nothing; the page offers to type one in
	if (card) return errorLine ? <div className={box}>{errorLine}</div> : null;

	if (!entering) {
		return (
			<div className='text-sm'>
				<button
					type='button'
					onClick={() => setEntering(true)}
					className='inline-flex items-center gap-1 text-secondary-700 hover:underline'
				>
					<Gift className='w-4 h-4' />
					Have a newsletter gift code?
				</button>
				{errorLine}
			</div>
		);
	}

	return (
		<form onSubmit={submitTypedCode} className={box}>
			<label htmlFor='gift-code' className='block mb-2 font-medium'>
				Enter the gift code from your welcome email
			</label>
			<div className='flex gap-2'>
				<input
					id='gift-code'
					required
					autoComplete='off'
					placeholder='JWF-XXXX-XXXX-XXXX'
					value={typed}
					onChange={(e) => setTyped(e.target.value)}
					className='flex-1 min-w-0 px-3 py-2 rounded-md border border-gray-300 font-mono uppercase focus:outline-none focus:ring-2 focus:ring-secondary-500'
				/>
				<button
					type='submit'
					disabled={status === 'sending'}
					className='px-4 py-2 rounded-md bg-secondary-500 text-white font-medium hover:bg-secondary-600 disabled:opacity-60'
				>
					{status === 'sending' ? 'Checking…' : 'Continue'}
				</button>
			</div>
			{errorLine}
		</form>
	);
};

export default GiftClaim;
