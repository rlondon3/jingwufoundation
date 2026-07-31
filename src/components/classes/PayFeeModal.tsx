import React, { useState, useEffect } from 'react';
import { X, CreditCard, Lock } from 'lucide-react';
import { Class } from '../../services/classService';
import stripeService from '../../services/stripeService';
import paypalService from '../../services/paypalService';
import { useAuth } from '../../contexts/AuthContext';

interface PayFeeModalProps {
	isOpen: boolean;
	onClose: () => void;
	classItem: Class;
}

// Minimum fee (keep in sync with the backend guard). The fee is "pay what you
// can" - rates vary by student - so this only blocks $0 / invalid amounts.
const MIN_CLASS_FEE = 1;

const PayFeeModal: React.FC<PayFeeModalProps> = ({
	isOpen,
	onClose,
	classItem,
}) => {
	const { user } = useAuth();
	const [amount, setAmount] = useState<string>(
		classItem.price ? classItem.price.toString() : ''
	);
	const [name, setName] = useState(user?.name || '');
	const [email, setEmail] = useState(user?.email || '');
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);

	// Re-sync fields whenever the modal opens or the selected class changes, so
	// the amount always reflects THIS class's price (the useState initializers
	// only run on first mount, and the modal stays mounted between opens).
	useEffect(() => {
		if (isOpen) {
			setAmount(classItem.price ? classItem.price.toString() : '');
			setName(user?.name || '');
			setEmail(user?.email || '');
			setError(null);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isOpen, classItem.id, classItem.price]);

	if (!isOpen) return null;

	const validate = (): number | null => {
		const parsed = Number(amount);
		if (!Number.isFinite(parsed) || parsed < MIN_CLASS_FEE) {
			setError(`Please enter an amount of at least $${MIN_CLASS_FEE}.`);
			return null;
		}
		if (!name.trim()) {
			setError('Please enter your name.');
			return null;
		}
		if (!email.includes('@')) {
			setError('Please enter a valid email address.');
			return null;
		}
		setError(null);
		return parsed;
	};

	// Both handlers redirect away to the payment provider on success.
	const handlePay = async (provider: 'stripe' | 'paypal') => {
		const parsed = validate();
		if (parsed === null) return;

		setIsSubmitting(true);
		try {
			if (provider === 'stripe') {
				await stripeService.payClassFee(
					classItem.id,
					parsed,
					name.trim(),
					email.trim()
				);
			} else {
				await paypalService.payClassFee(
					classItem.id,
					parsed,
					name.trim(),
					email.trim()
				);
			}
		} catch (err: any) {
			setError(err.message || 'Failed to start payment. Please try again.');
			setIsSubmitting(false);
		}
	};

	const handleClose = () => {
		if (isSubmitting) return;
		setError(null);
		onClose();
	};

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto'>
				{/* Header */}
				<div className='flex items-center justify-between p-6 border-b border-gray-200'>
					<h2 className='text-xl font-semibold text-gray-900'>Pay Class Fee</h2>
					<button
						onClick={handleClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
						disabled={isSubmitting}
					>
						<X className='w-6 h-6' />
					</button>
				</div>

				{/* Content */}
				<div className='p-6'>
					<div className='mb-6'>
						<h3 className='text-lg font-medium text-gray-900 mb-1'>
							{classItem.class_name}
						</h3>
						<p className='text-gray-600 text-sm'>
							Pay the monthly study fee. You can adjust the amount to the rate
							you've arranged.
						</p>
					</div>

					{error && (
						<div className='mb-4 p-3 bg-red-50 border border-red-200 rounded-lg'>
							<p className='text-red-700 text-sm'>{error}</p>
						</div>
					)}

					<div className='space-y-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Amount (USD) *
							</label>
							<div className='relative'>
								<span className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-500'>
									$
								</span>
								<input
									type='number'
									min={MIN_CLASS_FEE}
									step='0.01'
									value={amount}
									onChange={(e) => setAmount(e.target.value)}
									className='w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
									placeholder='0.00'
									required
									disabled={isSubmitting}
								/>
							</div>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Full Name *
							</label>
							<input
								type='text'
								value={name}
								onChange={(e) => setName(e.target.value)}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
								required
								disabled={isSubmitting}
							/>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-2'>
								Email associated with your Jing Wu account *
							</label>
							<input
								type='email'
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
								placeholder='you@example.com'
								required
								disabled={isSubmitting}
							/>
							<p className='text-xs text-gray-500 mt-1'>
								If you're already a student, use the email on your account so we
								can match your payment.
							</p>
						</div>

						<div className='pt-2 space-y-3'>
							<button
								type='button'
								onClick={() => handlePay('stripe')}
								disabled={isSubmitting}
								className='w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary-800 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
							>
								<CreditCard className='w-5 h-5' />
								{isSubmitting ? 'Redirecting…' : 'Pay with Card'}
							</button>

							<button
								type='button'
								onClick={() => handlePay('paypal')}
								disabled={isSubmitting}
								className='w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#ffc439] text-[#003087] font-semibold rounded-lg hover:bg-[#f0b90b] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
							>
								{isSubmitting ? 'Redirecting…' : 'Pay with PayPal'}
							</button>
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

export default PayFeeModal;
