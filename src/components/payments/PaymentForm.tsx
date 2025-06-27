import React, { useState } from 'react';
import {
	CreditCard,
	Lock,
	Shield,
	CheckCircle,
	AlertCircle,
	Loader2,
} from 'lucide-react';
import { Course, User } from '../../types/payment';

interface PaymentFormProps {
	course: Course;
	user: User;
	onSubmit: (paymentData: any) => void;
	isLoading: boolean;
	error: string | null;
}

export const PaymentForm: React.FC<PaymentFormProps> = ({
	course,
	user,
	onSubmit,
	isLoading,
	error,
}) => {
	const [cardData, setCardData] = useState({
		cardNumber: '',
		expiryDate: '',
		cvv: '',
		cardholderName: user.name,
	});

	const [billingAddress, setBillingAddress] = useState({
		email: user.email,
		country: 'US',
		postalCode: '',
	});

	const formatCardNumber = (value: string) => {
		const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
		const matches = v.match(/\d{4,16}/g);
		const match = (matches && matches[0]) || '';
		const parts = [];
		for (let i = 0, len = match.length; i < len; i += 4) {
			parts.push(match.substring(i, i + 4));
		}
		if (parts.length) {
			return parts.join(' ');
		} else {
			return v;
		}
	};

	const formatExpiryDate = (value: string) => {
		const v = value.replace(/\D/g, '');
		if (v.length >= 2) {
			return v.substring(0, 2) + '/' + v.substring(2, 4);
		}
		return v;
	};

	const handleCardDataChange = (field: string, value: string) => {
		if (field === 'cardNumber') {
			value = formatCardNumber(value);
		} else if (field === 'expiryDate') {
			value = formatExpiryDate(value);
		} else if (field === 'cvv') {
			value = value.replace(/\D/g, '').substring(0, 4);
		}

		setCardData((prev) => ({ ...prev, [field]: value }));
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		onSubmit({ cardData, billingAddress });
	};

	const isFormValid = () => {
		return (
			cardData.cardNumber.replace(/\s/g, '').length >= 16 &&
			cardData.expiryDate.length === 5 &&
			cardData.cvv.length >= 3 &&
			cardData.cardholderName.trim().length > 0 &&
			billingAddress.email.includes('@') &&
			billingAddress.postalCode.length >= 5
		);
	};

	return (
		<form
			onSubmit={handleSubmit}
			className='space-y-6'
		>
			{/* Course Summary */}
			<div className='bg-gray-50 rounded-lg p-6 border'>
				<div className='flex items-start space-x-4'>
					{course.thumbnail_url && (
						<img
							src={course.thumbnail_url}
							alt={course.title}
							className='w-16 h-16 rounded-lg object-cover'
						/>
					)}
					<div className='flex-1'>
						<h3 className='font-semibold text-gray-900 mb-1'>{course.title}</h3>
						<p className='text-sm text-gray-600 mb-2'>
							by {course.instructor_name}
						</p>
						<span className='inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full'>
							{course.category}
						</span>
					</div>
					<div className='text-right'>
						<p className='text-2xl font-bold text-gray-900'>
							${course.regular_price}
						</p>
					</div>
				</div>
			</div>

			{/* Payment Method */}
			<div>
				<label className='block text-sm font-medium text-gray-700 mb-3'>
					Payment Method
				</label>
				<div className='border rounded-lg p-4 bg-white'>
					<div className='flex items-center space-x-3 mb-4'>
						<CreditCard className='w-5 h-5 text-gray-400' />
						<span className='font-medium text-gray-900'>
							Credit or Debit Card
						</span>
						<div className='flex space-x-2 ml-auto'>
							<div className='w-8 h-5 bg-blue-600 rounded text-white text-xs flex items-center justify-center font-bold'>
								VISA
							</div>
							<div className='w-8 h-5 bg-red-600 rounded text-white text-xs flex items-center justify-center font-bold'>
								MC
							</div>
							<div className='w-8 h-5 bg-blue-400 rounded text-white text-xs flex items-center justify-center font-bold'>
								AMEX
							</div>
						</div>
					</div>

					<div className='grid grid-cols-1 gap-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Card Number
							</label>
							<input
								type='text'
								value={cardData.cardNumber}
								onChange={(e) =>
									handleCardDataChange('cardNumber', e.target.value)
								}
								placeholder='1234 1234 1234 1234'
								className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
								maxLength={19}
								required
							/>
						</div>

						<div className='grid grid-cols-2 gap-4'>
							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Expiry Date
								</label>
								<input
									type='text'
									value={cardData.expiryDate}
									onChange={(e) =>
										handleCardDataChange('expiryDate', e.target.value)
									}
									placeholder='MM/YY'
									className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
									maxLength={5}
									required
								/>
							</div>
							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									CVV
								</label>
								<input
									type='text'
									value={cardData.cvv}
									onChange={(e) => handleCardDataChange('cvv', e.target.value)}
									placeholder='123'
									className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
									maxLength={4}
									required
								/>
							</div>
						</div>

						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Cardholder Name
							</label>
							<input
								type='text'
								value={cardData.cardholderName}
								onChange={(e) =>
									handleCardDataChange('cardholderName', e.target.value)
								}
								placeholder='John Doe'
								className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
								required
							/>
						</div>
					</div>
				</div>
			</div>

			{/* Billing Information */}
			<div>
				<label className='block text-sm font-medium text-gray-700 mb-3'>
					Billing Information
				</label>
				<div className='space-y-4'>
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Email Address
						</label>
						<input
							type='email'
							value={billingAddress.email}
							onChange={(e) =>
								setBillingAddress((prev) => ({
									...prev,
									email: e.target.value,
								}))
							}
							className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
							required
						/>
					</div>

					<div className='grid grid-cols-2 gap-4'>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Country
							</label>
							<select
								value={billingAddress.country}
								onChange={(e) =>
									setBillingAddress((prev) => ({
										...prev,
										country: e.target.value,
									}))
								}
								className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
								required
							>
								<option value='US'>United States</option>
								<option value='CA'>Canada</option>
								<option value='UK'>United Kingdom</option>
								<option value='AU'>Australia</option>
								<option value='DE'>Germany</option>
								<option value='FR'>France</option>
							</select>
						</div>
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Postal Code
							</label>
							<input
								type='text'
								value={billingAddress.postalCode}
								onChange={(e) =>
									setBillingAddress((prev) => ({
										...prev,
										postalCode: e.target.value,
									}))
								}
								placeholder='12345'
								className='w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
								required
							/>
						</div>
					</div>
				</div>
			</div>

			{/* Security Notice */}
			<div className='bg-green-50 border border-green-200 rounded-lg p-4'>
				<div className='flex items-start space-x-3'>
					<Shield className='w-5 h-5 text-green-600 mt-0.5' />
					<div>
						<h4 className='text-sm font-medium text-green-800 mb-1'>
							Secure Payment Processing
						</h4>
						<p className='text-sm text-green-700'>
							Your payment information is encrypted and processed securely
							through Stripe. We never store your card details.
						</p>
					</div>
				</div>
			</div>

			{/* Error Message */}
			{error && (
				<div className='bg-red-50 border border-red-200 rounded-lg p-4'>
					<div className='flex items-start space-x-3'>
						<AlertCircle className='w-5 h-5 text-red-600 mt-0.5' />
						<div>
							<h4 className='text-sm font-medium text-red-800 mb-1'>
								Payment Error
							</h4>
							<p className='text-sm text-red-700'>{error}</p>
						</div>
					</div>
				</div>
			)}

			{/* Submit Button */}
			<button
				type='submit'
				disabled={!isFormValid() || isLoading}
				className='w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-4 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2'
			>
				{isLoading ? (
					<>
						<Loader2 className='w-5 h-5 animate-spin' />
						<span>Processing Payment...</span>
					</>
				) : (
					<>
						<Lock className='w-5 h-5' />
						<span>Complete Purchase - ${course.regular_price}</span>
					</>
				)}
			</button>

			{/* Trust Indicators */}
			<div className='flex items-center justify-center space-x-6 text-sm text-gray-500'>
				<div className='flex items-center space-x-1'>
					<Lock className='w-4 h-4' />
					<span>SSL Encrypted</span>
				</div>
				<div className='flex items-center space-x-1'>
					<Shield className='w-4 h-4' />
					<span>Stripe Secure</span>
				</div>
				<div className='flex items-center space-x-1'>
					<CheckCircle className='w-4 h-4' />
					<span>Money Back Guarantee</span>
				</div>
			</div>
		</form>
	);
};
