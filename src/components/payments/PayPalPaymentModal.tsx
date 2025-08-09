import React, { useState } from 'react';
import { X } from 'lucide-react';
import { PayPalPaymentForm } from './PayPalPaymentForm';
import { PaymentSuccess } from './PaymentSuccess';
import { PaymentComponentProps, Order } from '../../types/payment';

type PaymentStep = 'payment' | 'success' | 'error';

export const PayPalPaymentModal: React.FC<PaymentComponentProps> = ({
	course,
	user,
	onPaymentSuccess,
	onPaymentError,
	onClose,
}) => {
	const [currentStep, setCurrentStep] = useState<PaymentStep>('payment');
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

	const handlePaymentSubmit = async (paymentData: any) => {
		setIsLoading(true);
		setError(null);

		try {
			// Step 1: Create PayPal checkout
			const checkoutResponse = await fetch('/api/paypal/create-checkout', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Authorization': `Bearer ${localStorage.getItem('token')}`,
				},
				body: JSON.stringify({
					course_id: course.id,
					course_price: course.regular_price,
				}),
			});

			if (!checkoutResponse.ok) {
				throw new Error('Failed to create PayPal checkout');
			}

			const checkoutData = await checkoutResponse.json();

			// Step 2: Redirect to PayPal for payment approval
			if (checkoutData.approvalUrl) {
				// Store the order ID for verification after return
				localStorage.setItem('paypal_order_id', checkoutData.orderId);
				localStorage.setItem('paypal_internal_order_id', checkoutData.internalOrderId);
				
				// Redirect to PayPal
				window.location.href = checkoutData.approvalUrl;
			} else {
				throw new Error('PayPal approval URL not received');
			}
		} catch (err) {
			const errorMessage =
				err instanceof Error
					? err.message
					: 'Payment failed. Please try again.';
			setError(errorMessage);
			onPaymentError(errorMessage);
		} finally {
			setIsLoading(false);
		}
	};

	const handleStartCourse = () => {
		// Navigate to course content
		window.location.href = `/courses/${course.id}/learn`;
	};

	const handleContinue = () => {
		// Navigate to user dashboard
		window.location.href = '/dashboard/courses';
	};

	return (
		<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50'>
			<div className='bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto'>
				{/* Header */}
				<div className='flex items-center justify-between p-6 border-b border-gray-200'>
					<h2 className='text-xl font-semibold text-gray-900'>
						{currentStep === 'payment'
							? 'Complete Your Purchase'
							: 'Purchase Complete'}
					</h2>
					{onClose && (
						<button
							onClick={onClose}
							className='p-2 hover:bg-gray-100 rounded-full transition-colors duration-200'
						>
							<X className='w-5 h-5 text-gray-500' />
						</button>
					)}
				</div>

				{/* Content */}
				<div className='p-6'>
					{currentStep === 'payment' && (
						<PayPalPaymentForm
							course={course}
							user={user}
							onSubmit={handlePaymentSubmit}
							isLoading={isLoading}
							error={error}
						/>
					)}

					{currentStep === 'success' && completedOrder && (
						<PaymentSuccess
							course={course}
							order={completedOrder}
							onContinue={handleContinue}
							onStartCourse={handleStartCourse}
						/>
					)}
				</div>
			</div>
		</div>
	);
};