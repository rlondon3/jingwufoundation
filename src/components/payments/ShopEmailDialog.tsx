import React, { useState } from 'react';
import { Mail, Tag, X } from 'lucide-react';
import couponService from '../../services/couponService';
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

	// Optional discount code (e.g. a reader's thank-you code); the server
	// checks it again at checkout
	const [showCode, setShowCode] = useState(false);
	const [code, setCode] = useState('');
	const [applied, setApplied] = useState<{ code: string; price: number } | null>(null);
	const [codeError, setCodeError] = useState('');
	const [checking, setChecking] = useState(false);
	const price = Number(resource.price) || 0;

	const applyCode = async () => {
		const typed = code.trim().toUpperCase();
		if (!typed) return;
		setChecking(true);
		setCodeError('');
		try {
			const result = await couponService.validateCoupon(typed);
			if (!result?.valid) throw new Error('invalid');
			let due = price;
			if (result.percent_off) due = price * (1 - result.percent_off / 100);
			else if (result.amount_off) due = Math.max(0, price - result.amount_off / 100);
			setApplied({ code: typed, price: Math.round(due * 100) / 100 });
		} catch {
			setApplied(null);
			setCodeError('That code is not valid or has expired.');
		} finally {
			setChecking(false);
		}
	};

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
					newsletterOptIn,
					applied?.code
				);
			} else {
				await stripeService.purchaseResourcePublic(
					resource.id,
					resource.price,
					email.trim(),
					newsletterOptIn,
					applied?.code
				);
			}
			// The page redirects to checkout; stay in the submitting state until it does
		} catch (error) {
			console.error(`Failed to purchase resource via ${method}:`, error);
			const message = error instanceof Error && /code|free/i.test(error.message) ? error.message : null;
			showToast(
				message || `Failed to initiate ${method === 'paypal' ? 'PayPal' : 'card'} purchase. Please try again.`,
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

				<div className='mt-4'>
					{!showCode && !applied ? (
						<button
							type='button'
							onClick={() => setShowCode(true)}
							className='inline-flex items-center gap-1 text-sm text-primary-700 hover:underline'
						>
							<Tag className='w-4 h-4' /> Have a discount code?
						</button>
					) : applied ? (
						<div className='flex items-center justify-between rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm'>
							<span className='text-green-800'>
								<strong>{applied.code}</strong> applied: ${applied.price.toFixed(2)}{' '}
								<span className='line-through text-gray-500'>${price.toFixed(2)}</span>
							</span>
							<button
								type='button'
								onClick={() => {
									setApplied(null);
									setCode('');
								}}
								className='text-gray-500 hover:text-gray-700'
							>
								Remove
							</button>
						</div>
					) : (
						<>
							<label htmlFor='shop-code' className='block text-sm font-medium text-gray-700 mb-1'>
								Discount code
							</label>
							<div className='flex gap-2'>
								<input
									id='shop-code'
									type='text'
									value={code}
									onChange={(e) => setCode(e.target.value)}
									onKeyDown={(e) => {
										if (e.key === 'Enter') {
											e.preventDefault();
											applyCode();
										}
									}}
									autoComplete='off'
									className='flex-1 px-3 py-2 border border-gray-300 rounded-lg text-gray-900 uppercase focus:ring-2 focus:ring-primary-500 focus:border-transparent'
								/>
								<button
									type='button'
									onClick={applyCode}
									disabled={!code.trim() || checking}
									className='px-4 py-2 rounded-lg border border-primary-600 text-primary-700 font-medium hover:bg-primary-50 disabled:opacity-50'
								>
									{checking ? 'Checking…' : 'Apply'}
								</button>
							</div>
							{codeError && <p className='mt-1 text-sm text-red-600'>{codeError}</p>}
						</>
					)}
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
