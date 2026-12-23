import React, { useState } from 'react';
import {
	Shield,
	CheckCircle,
	AlertCircle,
	Loader2,
	Tag,
	X,
	Check,
} from 'lucide-react';
import { Course, User } from '../../types/payment';
import couponService, { CouponValidationResult } from '../../services/couponService';

interface PayPalPaymentFormProps {
	course: Course;
	user: User;
	onSubmit: (paymentData: any) => void;
	isLoading: boolean;
	error: string | null;
}

export const PayPalPaymentForm: React.FC<PayPalPaymentFormProps> = ({
	course,
	user,
	onSubmit,
	isLoading,
	error,
}) => {
	// Coupon state
	const [couponCode, setCouponCode] = useState('');
	const [couponData, setCouponData] = useState<CouponValidationResult | null>(null);
	const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
	const [couponError, setCouponError] = useState<string | null>(null);
	const [showCouponInput, setShowCouponInput] = useState(false);
	const [appliedCoupon, setAppliedCoupon] = useState(false);

	// Calculate discounted price
	const calculateDiscountedPrice = (price: number, coupon: CouponValidationResult): number => {
		if (coupon.percent_off) {
			return price * (1 - coupon.percent_off / 100);
		} else if (coupon.amount_off) {
			// cents, as Stripe gives it
			return Math.max(0, price - coupon.amount_off / 100);
		}
		return price;
	};

	const originalPrice = parseFloat(String(course.regular_price));
	const discountedPrice = couponData && couponData.valid && appliedCoupon
		? calculateDiscountedPrice(originalPrice, couponData)
		: originalPrice;
	const savings = originalPrice - discountedPrice;

	const validateCoupon = async (code: string) => {
		if (!code.trim()) {
			setCouponError(null);
			setCouponData(null);
			return;
		}

		setIsValidatingCoupon(true);
		setCouponError(null);

		try {
			const result = await couponService.validateCoupon(code.trim().toUpperCase());
			
			if (result.valid) {
				setCouponData(result);
				setCouponError(null);
				setAppliedCoupon(true);
			} else {
				setCouponData(null);
				setCouponError(result.error || 'Invalid coupon code');
				setAppliedCoupon(false);
			}
		} catch (err) {
			setCouponData(null);
			setCouponError('Failed to validate coupon code');
		} finally {
			setIsValidatingCoupon(false);
		}
	};

	const handleCouponInputChange = (value: string) => {
		setCouponCode(value);
		// Clear previous validation results when typing
		if (couponData || couponError) {
			setCouponData(null);
			setCouponError(null);
			setAppliedCoupon(false);
		}
	};

	const handleValidateCouponClick = () => {
		if (couponCode.trim()) {
			validateCoupon(couponCode);
		}
	};

	const removeCoupon = () => {
		setCouponCode('');
		setCouponData(null);
		setCouponError(null);
		setAppliedCoupon(false);
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		
		const submitData = { 
			paymentMethod: 'paypal',
			couponCode: couponData?.valid ? couponCode.toUpperCase() : null,
			originalPrice,
			discountedPrice,
			couponData,
			appliedCoupon
		};
		
		console.log('PayPal Form Submit Data:', {
			appliedCoupon: appliedCoupon,
			couponDataValid: couponData?.valid,
			discountedPrice: discountedPrice,
			originalPrice: originalPrice,
			couponCode: couponCode
		});
		
		onSubmit(submitData);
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
						{couponData && couponData.valid ? (
							<div className="space-y-1">
								<p className='text-lg text-gray-500 line-through'>
									${originalPrice.toFixed(2)}
								</p>
								<p className='text-2xl font-bold text-green-600'>
									${discountedPrice.toFixed(2)}
								</p>
								<p className='text-sm text-green-600 font-medium'>
									Save ${savings.toFixed(2)}
								</p>
							</div>
						) : (
							<p className='text-2xl font-bold text-gray-900'>
								${originalPrice.toFixed(2)}
							</p>
						)}
					</div>
				</div>
			</div>

			{/* Coupon Input */}
			<div className="space-y-3">
				{!showCouponInput && !couponData ? (
					<button
						type="button"
						onClick={() => setShowCouponInput(true)}
						className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
					>
						<Tag className="w-4 h-4" />
						Have a coupon code?
					</button>
				) : (
					<div className="space-y-3">
						<div className="flex gap-2">
							<div className="flex-1 relative">
								<input
									type="text"
									value={couponCode}
									onChange={(e) => handleCouponInputChange(e.target.value)}
									placeholder="Enter coupon code"
									className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm uppercase"
									disabled={isValidatingCoupon || isLoading}
									onKeyPress={(e) => e.key === 'Enter' && e.preventDefault()}
								/>
								{isValidatingCoupon && (
									<div className="absolute right-3 top-1/2 transform -translate-y-1/2">
										<Loader2 className="w-4 h-4 animate-spin text-gray-500" />
									</div>
								)}
							</div>
							
							{couponCode && !couponData && !isValidatingCoupon && (
								<button
									type="button"
									onClick={handleValidateCouponClick}
									disabled={isLoading}
									className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium disabled:opacity-50"
								>
									Apply
								</button>
							)}
							
							{(couponData || (couponCode && couponError)) && (
								<button
									type="button"
									onClick={removeCoupon}
									disabled={isLoading}
									className="px-3 py-2 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
									title="Remove coupon"
								>
									<X className="w-4 h-4" />
								</button>
							)}
							
							{!couponData && !couponError && (
								<button
									type="button"
									onClick={() => {
										setShowCouponInput(false);
										setCouponCode('');
										setCouponError(null);
									}}
									disabled={isLoading}
									className="px-3 py-2 text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
									title="Cancel"
								>
									<X className="w-4 h-4" />
								</button>
							)}
						</div>

						{/* Coupon Status */}
						{couponError && (
							<div className="flex items-center gap-2 text-red-600 text-sm">
								<X className="w-4 h-4" />
								{couponError}
							</div>
						)}

						{couponData && couponData.valid && (
							<div className="space-y-2">
								<div className="flex items-center gap-2 text-green-600 text-sm">
									<Check className="w-4 h-4" />
									Coupon applied successfully!
								</div>
								
								<div className="bg-green-50 border border-green-200 rounded-lg p-3">
									<div className="flex justify-between items-center text-sm">
										<span className="font-medium text-green-800">
											{couponCode.toUpperCase()}
										</span>
										<span className="text-green-700">
											{couponData.percent_off 
												? `${couponData.percent_off}% off` 
												: `$${(couponData.amount_off! / 100).toFixed(2)} off`
											}
										</span>
									</div>
									
									<div className="mt-2 space-y-1 text-sm">
										<div className="flex justify-between text-gray-600">
											<span>Original price:</span>
											<span>${originalPrice.toFixed(2)}</span>
										</div>
										<div className="flex justify-between text-green-700 font-medium">
											<span>Discount:</span>
											<span>-${savings.toFixed(2)}</span>
										</div>
										<div className="flex justify-between text-lg font-bold text-green-800 border-t border-green-200 pt-1">
											<span>Total:</span>
											<span>${discountedPrice.toFixed(2)}</span>
										</div>
									</div>
								</div>
							</div>
						)}
					</div>
				)}
			</div>

			{/* Payment Method */}
			<div>
				<label className='block text-sm font-medium text-gray-700 mb-3'>
					Payment Method
				</label>
				<div className='border rounded-lg p-6 bg-white'>
					<div className='flex items-center justify-center space-x-3 mb-4'>
						<div className='w-16 h-10 bg-blue-600 rounded flex items-center justify-center'>
							<span className='text-white font-bold text-sm'>PayPal</span>
						</div>
						<span className='font-medium text-gray-900 text-lg'>
							Pay with PayPal
						</span>
					</div>

					<div className='text-center'>
						<p className='text-sm text-gray-600 mb-4'>
							You'll be redirected to PayPal to securely complete your payment.
						</p>
						<div className='bg-blue-50 border border-blue-200 rounded-lg p-4'>
							<div className='flex items-center justify-center space-x-2'>
								<Shield className='w-5 h-5 text-blue-600' />
								<span className='text-sm text-blue-800'>
									Secure payment processing by PayPal
								</span>
							</div>
						</div>
					</div>
				</div>
			</div>

			{/* User Information */}
			<div>
				<label className='block text-sm font-medium text-gray-700 mb-3'>
					Account Information
				</label>
				<div className='bg-gray-50 rounded-lg p-4 border'>
					<div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
						<div>
							<span className='text-sm font-medium text-gray-700'>Name:</span>
							<p className='text-sm text-gray-900'>{user.name}</p>
						</div>
						<div>
							<span className='text-sm font-medium text-gray-700'>Email:</span>
							<p className='text-sm text-gray-900'>{user.email}</p>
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
							through PayPal. We never store your payment details.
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

			{/* PayPal Benefits */}
			<div className='bg-blue-50 border border-blue-200 rounded-lg p-4'>
				<h4 className='text-sm font-medium text-blue-800 mb-2'>
					Why choose PayPal?
				</h4>
				<div className='space-y-2'>
					<div className='flex items-center space-x-2'>
						<CheckCircle className='w-4 h-4 text-blue-600' />
						<span className='text-sm text-blue-700'>
							Pay without sharing financial information
						</span>
					</div>
					<div className='flex items-center space-x-2'>
						<CheckCircle className='w-4 h-4 text-blue-600' />
						<span className='text-sm text-blue-700'>
							Buyer protection for eligible purchases
						</span>
					</div>
					<div className='flex items-center space-x-2'>
						<CheckCircle className='w-4 h-4 text-blue-600' />
						<span className='text-sm text-blue-700'>
							Fast and secure checkout
						</span>
					</div>
				</div>
			</div>

			{/* Submit Button */}
			<button
				type='submit'
				disabled={isLoading}
				className='w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-4 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2'
			>
				{isLoading ? (
					<>
						<Loader2 className='w-5 h-5 animate-spin' />
						<span>Redirecting to PayPal...</span>
					</>
				) : (
					<>
						<div className='w-6 h-4 bg-white rounded flex items-center justify-center mr-2'>
							<span className='text-blue-600 font-bold text-xs'>PP</span>
						</div>
						<span>Pay with PayPal - ${discountedPrice.toFixed(2)}</span>
					</>
				)}
			</button>

			{/* Trust Indicators */}
			<div className='flex items-center justify-center space-x-6 text-sm text-gray-500'>
				<div className='flex items-center space-x-1'>
					<Shield className='w-4 h-4' />
					<span>PayPal Protection</span>
				</div>
				<div className='flex items-center space-x-1'>
					<CheckCircle className='w-4 h-4' />
					<span>Secure Checkout</span>
				</div>
				<div className='flex items-center space-x-1'>
					<CheckCircle className='w-4 h-4' />
					<span>Money Back Guarantee</span>
				</div>
			</div>
		</form>
	);
};