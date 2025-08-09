import React from 'react';
import {
	Shield,
	CheckCircle,
	AlertCircle,
	Loader2,
} from 'lucide-react';
import { Course, User } from '../../types/payment';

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
	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		onSubmit({ paymentMethod: 'paypal' });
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
						<span>Pay with PayPal - ${course.regular_price}</span>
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