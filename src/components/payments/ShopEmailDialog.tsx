import React, { useState } from 'react';
import { Mail, X } from 'lucide-react';
import stripeService from '../../services/stripeService';
import paypalService from '../../services/paypalService';
import { Resource } from '../../services/resourceService';
import { useToast } from '../../contexts/ToastContext';

interface ShopEmailDialogProps {
	resource: Resource;
	method: 'stripe' | 'paypal';
	onClose: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Asks a shop buyer where to email their copy, then starts checkout.
 */
const ShopEmailDialog: React.FC<ShopEmailDialogProps> = ({ resource, method, onClose }) => {
	const { showToast } = useToast();
	const [email, setEmail] = useState('');
	const [newsletterOptIn, setNewsletterOptIn] = useState(true);
	const [submitting, setSubmitting] = useState(false);
	const isValid = EMAIL_PATTERN.test(email.trim());

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!isValid || !resource.price) return;
		setSubmitting(true);
		try {
			if (method === 'paypal') {
				await paypalService.purchaseResourcePublic(
					resource.id,
					resource.price,
					email.trim(),
					newsletterOptIn
				);
			} else {
				await stripeService.purchaseResourcePublic(
					resource.id,
					resource.price,
					email.trim(),
					newsletterOptIn
				);
			}
			// The page redirects to checkout; stay in the submitting state until it does
		} catch (error) {
			console.error(`Failed to purchase resource via ${method}:`, error);
			showToast(
				`Failed to initiate ${method === 'paypal' ? 'PayPal' : 'card'} purchase. Please try again.`,
				'error'
			);
			setSubmitting(false);
		}
	};

	return (
		<div
			className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
			onClick={onClose}
		>
			<form
				onSubmit={handleSubmit}
				onClick={(e) => e.stopPropagation()}
				className='bg-white rounded-lg shadow-xl max-w-md w-full p-6'
			>
				<div className='flex items-start justify-between mb-4'>
					<div>
						<h2 className='text-lg font-semibold text-gray-900'>Your email</h2>
						<p className='text-sm text-gray-600 mt-1'>{resource.title}</p>
					</div>
					<button
						type='button'
						onClick={onClose}
						className='text-gray-400 hover:text-gray-600'
						aria-label='Close'
					>
						<X className='w-5 h-5' />
					</button>
				</div>

				<label htmlFor='shop-email' className='block text-sm font-medium text-gray-700 mb-1'>
					Email address
				</label>
				<div className='relative'>
					<Mail className='w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2' />
					<input
						id='shop-email'
						type='email'
						required
						autoFocus
						autoComplete='email'
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						placeholder='you@example.com'
						className='w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent'
					/>
				</div>

				<label className='mt-4 flex items-start gap-2 text-sm text-gray-700 cursor-pointer'>
					<input
						type='checkbox'
						checked={newsletterOptIn}
						onChange={(e) => setNewsletterOptIn(e.target.checked)}
						className='mt-0.5 rounded text-primary-600 focus:ring-primary-500'
					/>
					<span>
						Email me when new books and courses are released. You can unsubscribe any time.
					</span>
				</label>

				<div className='mt-4 rounded-lg bg-primary-50 border border-primary-200 p-3 text-sm text-gray-700'>
					Your download starts automatically after payment, so please save it then. We'll
					also email a PDF copy to this address as a backup.
				</div>

				<button
					type='submit'
					disabled={!isValid || submitting}
					className={`mt-5 w-full flex items-center justify-center px-4 py-3 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
						method === 'paypal'
							? 'bg-blue-600 hover:bg-blue-700'
							: 'bg-primary-600 hover:bg-primary-700'
					}`}
				>
					{submitting ? (
						<>
							<div className='animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-2'></div>
							Redirecting...
						</>
					) : method === 'paypal' ? (
						'Continue to PayPal'
					) : (
						'Continue to card payment'
					)}
				</button>
			</form>
		</div>
	);
};

export default ShopEmailDialog;
