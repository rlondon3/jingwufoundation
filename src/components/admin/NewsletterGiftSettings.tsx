import React, { useEffect, useState } from 'react';
import { Gift } from 'lucide-react';
import api from '../../services/api';
import { apiError } from '../../services/newsletterService';
import { useToast } from '../../contexts/ToastContext';

interface GiftOffer {
	enabled: boolean;
	limit: number;
	/** Free ebooks claimed so far */
	given: number;
	/** Codes emailed but not used yet */
	outstanding: number;
	/** enabled and given < limit */
	active: boolean;
}

/**
 * Admin switch for the newsletter sign-up gift (a free ebook), with the
 * total number of books to give away.
 */
const NewsletterGiftSettings: React.FC = () => {
	const { showToast } = useToast();
	const [offer, setOffer] = useState<GiftOffer | null>(null);
	const [limit, setLimit] = useState('');
	const [saving, setSaving] = useState(false);

	const apply = (data: GiftOffer) => {
		setOffer(data);
		setLimit(String(data.limit));
	};

	useEffect(() => {
		api
			.get('/admin/newsletter/gift')
			.then((res) => apply(res.data))
			.catch((error) => showToast(apiError(error, 'Failed to load the free-ebook settings'), 'error'));
		// Load once; showToast is recreated on every render
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const save = async (changes: Partial<Pick<GiftOffer, 'enabled' | 'limit'>>) => {
		setSaving(true);
		try {
			const res = await api.put('/admin/newsletter/gift', changes);
			apply(res.data);
			showToast('Free-ebook settings saved', 'success');
		} catch (error) {
			showToast(apiError(error, 'Failed to save'), 'error');
		} finally {
			setSaving(false);
		}
	};

	if (!offer) return null;

	const limitChanged = limit !== String(offer.limit);
	const status = !offer.enabled
		? { text: 'Off', className: 'bg-gray-100 text-gray-700' }
		: offer.active
		? { text: 'Running', className: 'bg-green-100 text-green-800' }
		: { text: 'Limit reached', className: 'bg-amber-100 text-amber-800' };

	return (
		<div className='bg-white rounded-xl shadow-lg p-6 mb-8'>
			<div className='flex items-center justify-between gap-4 mb-1'>
				<div className='flex items-center gap-2'>
					<Gift className='w-5 h-5 text-primary-600' />
					<h3 className='text-xl font-bold text-gray-900'>Newsletter Free Ebook</h3>
					<span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-medium ${status.className}`}>
						{status.text}
					</span>
				</div>
				<label className='flex items-center gap-3 cursor-pointer select-none'>
					<span className='text-sm text-gray-700'>{offer.enabled ? 'On' : 'Off'}</span>
					<button
						type='button'
						role='switch'
						aria-checked={offer.enabled}
						aria-label='Give new subscribers a free ebook'
						disabled={saving}
						onClick={() => save({ enabled: !offer.enabled })}
						className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-60 ${
							offer.enabled ? 'bg-primary-600' : 'bg-gray-300'
						}`}
					>
						<span
							className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
								offer.enabled ? 'translate-x-5' : 'translate-x-0.5'
							}`}
						/>
					</button>
				</label>
			</div>
			<p className='text-sm text-gray-600 mb-6'>
				New newsletter subscribers get a single-use code for one free ebook. When it's off or the
				limit is reached, sign-ups still work but no codes are sent, and codes already sent can't
				be used. Members, throwaway email addresses and repeat sign-ups from the same connection
				within 30 days don't get a code. It can't be on while a course launch code goes to newsletter
				sign-ups (Coupon Management): new subscribers get either the ebook or a discount, never both.
			</p>

			<div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
				<div className='rounded-lg border border-gray-200 p-4'>
					<p className='text-sm text-gray-600'>Ebooks given away</p>
					<p className='text-2xl font-bold text-gray-900'>
						{offer.given} <span className='text-base font-normal text-gray-500'>of {offer.limit}</span>
					</p>
				</div>
				<div className='rounded-lg border border-gray-200 p-4'>
					<p className='text-sm text-gray-600'>Codes sent, not yet used</p>
					<p className='text-2xl font-bold text-gray-900'>{offer.outstanding}</p>
				</div>
				<form
					className='rounded-lg border border-gray-200 p-4'
					onSubmit={(e) => {
						e.preventDefault();
						save({ limit: parseInt(limit, 10) });
					}}
				>
					<label htmlFor='gift-limit' className='text-sm text-gray-600'>
						Stop after this many ebooks
					</label>
					<div className='flex gap-2 mt-1'>
						<input
							id='gift-limit'
							type='number'
							min={0}
							step={1}
							required
							value={limit}
							onChange={(e) => setLimit(e.target.value)}
							className='w-24 px-3 py-1.5 border border-gray-300 rounded-md'
						/>
						<button
							type='submit'
							disabled={saving || !limitChanged}
							className='px-3 py-1.5 rounded-md bg-primary-600 text-white text-sm hover:bg-primary-700 disabled:opacity-50'
						>
							Save
						</button>
					</div>
				</form>
			</div>
		</div>
	);
};

export default NewsletterGiftSettings;
