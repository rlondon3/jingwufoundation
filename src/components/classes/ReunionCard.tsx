import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
	MapPin,
	CalendarDays,
	Plane,
	X,
	CreditCard,
	Lock,
	Tag,
	Loader2,
	Check,
} from 'lucide-react';
import stripeService, {
	ReunionCouponQuote,
} from '../../services/stripeService';
import paypalService from '../../services/paypalService';
import { useAuth } from '../../contexts/AuthContext';
import { REUNION_TERMS_TEXT } from '../../constants/reunionTerms';

const DEPOSIT_AMOUNT = 600;

// Whole dollars stay whole; a discount that lands on cents shows them.
const formatUsd = (amount: number): string =>
	Number.isInteger(amount) ? `${amount}` : amount.toFixed(2);

// Deposit modal (name / email / phone -> Stripe or PayPal). Both handlers
// redirect away to the payment provider on success.
const DepositModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
	isOpen,
	onClose,
}) => {
	const { user } = useAuth();
	const [name, setName] = useState(user?.name || '');
	const [email, setEmail] = useState(user?.email || '');
	const [phone, setPhone] = useState('');
	const [termsAccepted, setTermsAccepted] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [couponInput, setCouponInput] = useState('');
	const [coupon, setCoupon] = useState<ReunionCouponQuote | null>(null);
	const [couponError, setCouponError] = useState<string | null>(null);
	const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

	if (!isOpen) return null;

	// Nothing in the form is usable until the non-refundable terms are accepted.
	const isLocked = !termsAccepted || isSubmitting;

	// A quote only ever moves the displayed figure; checkout re-prices server-side.
	const amountDue = coupon?.valid ? coupon.final_usd ?? DEPOSIT_AMOUNT : DEPOSIT_AMOUNT;

	// Any text in the coupon box counts, not just an applied one: someone who
	// typed a code and went straight to PayPal without pressing Apply is expecting
	// a discount, and PayPal would silently charge them the full deposit.
	const hasCouponIntent = !!couponInput.trim() || !!coupon?.valid;

	const applyCoupon = async () => {
		const code = couponInput.trim();
		if (!code) return;

		setIsValidatingCoupon(true);
		setCouponError(null);
		try {
			const quote = await stripeService.validateReunionCoupon(code);
			if (quote.valid) {
				setCoupon(quote);
				setError(null);
			} else {
				setCoupon(null);
				setCouponError(quote.error || 'Invalid coupon code');
			}
		} finally {
			setIsValidatingCoupon(false);
		}
	};

	const removeCoupon = () => {
		setCoupon(null);
		setCouponInput('');
		setCouponError(null);
	};

	const validate = (): boolean => {
		if (!termsAccepted) {
			setError('Please accept the deposit terms to continue.');
			return false;
		}
		if (!name.trim()) {
			setError('Please enter your name.');
			return false;
		}
		if (!email.includes('@')) {
			setError('Please enter a valid email address.');
			return false;
		}
		setError(null);
		return true;
	};

	const handleClose = () => {
		if (isSubmitting) return;
		// Re-acceptance is required each time the modal is opened.
		setTermsAccepted(false);
		setError(null);
		removeCoupon();
		onClose();
	};

	const handlePay = async (provider: 'stripe' | 'paypal') => {
		if (!validate()) return;
		// Belt and braces behind the disabled button: PayPal always charges the
		// full deposit, so it must never run while a coupon is in play.
		if (provider === 'paypal' && hasCouponIntent) {
			setError(
				'Coupon codes apply to card payments only. Clear the coupon to pay with PayPal.'
			);
			return;
		}
		setIsSubmitting(true);
		try {
			if (provider === 'stripe') {
				await stripeService.payReunionDeposit(
					name.trim(),
					email.trim(),
					phone.trim(),
					termsAccepted,
					coupon?.valid ? couponInput.trim() : undefined
				);
			} else {
				// Coupons are Stripe objects, so PayPal is barred while one is applied
				// rather than quietly charging the full deposit (see the button below).
				await paypalService.payReunionDeposit(
					name.trim(),
					email.trim(),
					phone.trim(),
					termsAccepted
				);
			}
		} catch (err: any) {
			setError(err.message || 'Failed to start payment. Please try again.');
			setIsSubmitting(false);
		}
	};

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto'>
				<div className='flex items-center justify-between p-6 border-b border-gray-200'>
					<h2 className='text-xl font-semibold text-gray-900'>Reserve Your Place</h2>
					<button
						onClick={handleClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
						disabled={isSubmitting}
					>
						<X className='w-6 h-6' />
					</button>
				</div>

				<div className='p-6'>
					<div className='mb-6'>
						<h3 className='text-lg font-medium text-gray-900 mb-1'>
							Jing Wu Foundation Reunion — Beijing 2027
						</h3>
						<p className='text-gray-600 text-sm'>
							A{' '}
							{coupon?.valid ? (
								<>
									<span className='line-through text-gray-400'>
										${DEPOSIT_AMOUNT}
									</span>{' '}
									<strong>${formatUsd(amountDue)}</strong>
								</>
							) : (
								<strong>${DEPOSIT_AMOUNT}</strong>
							)}{' '}
							deposit reserves your place for the reunion.
						</p>

						<div className='mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg'>
							<p className='text-amber-900 text-sm leading-relaxed'>
								{REUNION_TERMS_TEXT}
							</p>
							<label className='mt-3 flex items-start gap-2 cursor-pointer'>
								<input
									type='checkbox'
									checked={termsAccepted}
									onChange={(e) => {
										setTermsAccepted(e.target.checked);
										if (e.target.checked) setError(null);
									}}
									disabled={isSubmitting}
									className='mt-0.5 h-4 w-4 shrink-0 rounded border-amber-400 text-primary-800 focus:ring-primary-500 disabled:cursor-not-allowed'
								/>
								<span className='text-sm font-medium text-amber-900'>
									I have read and accept these terms.
								</span>
							</label>
						</div>
					</div>

					{error && (
						<div className='mb-4 p-3 bg-red-50 border border-red-200 rounded-lg'>
							<p className='text-red-700 text-sm'>{error}</p>
						</div>
					)}

					<div className='space-y-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Full Name *
							</label>
							<input
								type='text'
								value={name}
								onChange={(e) => setName(e.target.value)}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed'
								required
								disabled={isLocked}
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Email Address *
							</label>
							<input
								type='email'
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed'
								placeholder='you@example.com'
								required
								disabled={isLocked}
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Phone Number (Optional)
							</label>
							<input
								type='tel'
								value={phone}
								onChange={(e) => setPhone(e.target.value)}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed'
								disabled={isLocked}
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Coupon Code (Optional)
							</label>
							{coupon?.valid ? (
								<div className='flex items-center justify-between gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg'>
									<div className='flex items-center gap-2 min-w-0'>
										<Check className='w-4 h-4 shrink-0 text-green-600' />
										<span className='text-sm text-green-800 truncate'>
											<strong>{coupon.code}</strong> applied — $
											{formatUsd(coupon.discount_usd ?? 0)} off
										</span>
									</div>
									<button
										type='button'
										onClick={removeCoupon}
										disabled={isSubmitting}
										className='text-sm text-green-700 hover:text-green-900 underline shrink-0 disabled:cursor-not-allowed'
									>
										Remove
									</button>
								</div>
							) : (
								<div className='flex gap-2'>
									<div className='relative flex-1'>
										<Tag className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400' />
										<input
											type='text'
											value={couponInput}
											onChange={(e) => {
												setCouponInput(e.target.value);
												if (couponError) setCouponError(null);
											}}
											onKeyDown={(e) => {
												if (e.key === 'Enter') {
													e.preventDefault();
													applyCoupon();
												}
											}}
											className='w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed'
											placeholder='Enter code'
											disabled={isLocked}
										/>
									</div>
									<button
										type='button'
										onClick={applyCoupon}
										disabled={isLocked || isValidatingCoupon || !couponInput.trim()}
										className='px-4 py-2 border border-primary-800 text-primary-800 rounded-lg hover:bg-primary-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
									>
										{isValidatingCoupon ? (
											<Loader2 className='w-4 h-4 animate-spin' />
										) : (
											'Apply'
										)}
									</button>
								</div>
							)}
							{couponError && (
								<p className='mt-2 text-sm text-red-600'>{couponError}</p>
							)}
						</div>

						<div className='pt-2 space-y-3'>
							<button
								type='button'
								onClick={() => handlePay('stripe')}
								disabled={isLocked}
								className='w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary-800 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
							>
								<CreditCard className='w-5 h-5' />
								{isSubmitting
									? 'Redirecting…'
									: `Pay $${formatUsd(amountDue)} with Card`}
							</button>
							<button
								type='button'
								onClick={() => handlePay('paypal')}
								disabled={isLocked || hasCouponIntent}
								className='w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#ffc439] text-[#003087] font-semibold rounded-lg hover:bg-[#f0b90b] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
							>
								{isSubmitting ? 'Redirecting…' : 'Pay with PayPal'}
							</button>
							{hasCouponIntent && (
								<p className='text-xs text-gray-500 text-center'>
									Coupon codes apply to card payments only.{' '}
									{coupon?.valid
										? `Remove the coupon to pay the full $${DEPOSIT_AMOUNT} with PayPal.`
										: `Clear the coupon box to pay the full $${DEPOSIT_AMOUNT} with PayPal.`}
								</p>
							)}
						</div>

						<div className='flex items-center justify-center gap-1 text-xs text-gray-500 pt-1'>
							<Lock className='w-3 h-3' />
							<span>Secure payment via Stripe &amp; PayPal</span>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};

const ReunionCard: React.FC = () => {
	const [modalOpen, setModalOpen] = useState(false);

	return (
		<>
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5 }}
				className='w-full h-full'
			>
				<div className='bg-white border border-secondary-300 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden min-h-[540px] flex flex-col'>
					{/* Header */}
					<div className='bg-gradient-to-r from-secondary-600 to-primary-800 p-4 text-white h-[120px] flex flex-col justify-center'>
						<div className='flex items-center justify-between mb-2'>
							<span className='px-2 py-1 rounded-full text-xs font-medium bg-white/20'>
								Special Event
							</span>
							<span className='text-xl font-bold'>${DEPOSIT_AMOUNT} deposit</span>
						</div>
						<h3 className='text-lg font-bold mb-1'>
							Jing Wu Foundation Reunion
						</h3>
						<p className='text-white/80 text-sm'>Beijing, China · 2027</p>
					</div>

					{/* Details */}
					<div className='p-4 flex-1 flex flex-col'>
						<div className='space-y-3'>
							<div className='flex items-center space-x-3'>
								<CalendarDays className='h-4 w-4 text-secondary-500' />
								<div>
									<p className='font-medium text-gray-900 text-sm'>
										June 20 – 27, 2027
									</p>
									<p className='text-gray-500 text-xs'>One week</p>
								</div>
							</div>
							<div className='flex items-center space-x-3'>
								<MapPin className='h-4 w-4 text-green-500' />
								<div>
									<p className='font-medium text-gray-900 text-sm'>
										Huairou, Beijing
									</p>
									<p className='text-gray-500 text-xs'>Location</p>
								</div>
							</div>
							<div className='flex items-center space-x-3'>
								<Plane className='h-4 w-4 text-blue-500' />
								<div>
									<p className='font-medium text-gray-900 text-sm'>
										Jingwupai Reunion
									</p>
									<p className='text-gray-500 text-xs'>
										Training &amp; cultural excursions
									</p>
								</div>
							</div>
						</div>

						{/* Description (distilled from the itinerary) */}
						<div className='mt-4 pt-4 border-t border-gray-100'>
							<p className='text-gray-600 text-sm leading-relaxed'>
								Join the Jingwupai family in Beijing for a week of immersive
								training and cultural exploration. Daily sessions in Xingyiquan
								(Five Elements), Taijiquan, and Neigong led by Shifu and Shiye,
								alongside a JWP test — woven together with visits to the Great
								Wall at Mutianyu, the Forbidden City, and the Summer Palace, and
								shared meals from the opening reunion dinner to the closing
								banquet with Shiye.
							</p>
						</div>

						{/* CTA */}
						<div className='mt-auto pt-4'>
							<button
								onClick={() => setModalOpen(true)}
								className='w-full px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium'
							>
								Pay Deposit
							</button>
						</div>
					</div>
				</div>
			</motion.div>

			<DepositModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
		</>
	);
};

export default ReunionCard;
