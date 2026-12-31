import React, { useState } from 'react';
import { X } from 'lucide-react';
import { PaymentForm } from './PaymentForm';
import { PaymentSuccess } from './PaymentSuccess';
import { PaymentComponentProps, Order } from '../../types/payment';

type PaymentStep = 'payment' | 'success' | 'error';

export const StripePaymentModal: React.FC<PaymentComponentProps> = ({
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

	const handlePaymentSubmit = async (_paymentData: any) => {
		setIsLoading(true);
		setError(null);

		try {
			// Step 1: Create order
			const orderResponse = await fetch('/api/orders', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					user_id: user.id,
					course_id: course.id,
					payment_method: 'stripe',
				}),
			});

			if (!orderResponse.ok) {
				throw new Error('Failed to create order');
			}

			const order = await orderResponse.json();

			// Step 2: Create payment intent
			const paymentIntentResponse = await fetch('/api/payments/create-intent', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					order_id: order.id,
					amount: course.regular_price * 100, // Convert to cents
					currency: 'usd',
					metadata: {
						order_id: order.id,
						course_id: course.id,
						user_id: user.id,
					},
				}),
			});

			if (!paymentIntentResponse.ok) {
				throw new Error('Failed to create payment intent');
			}

			const paymentIntent = await paymentIntentResponse.json();

			// Step 3: Simulate payment processing (in real implementation, use Stripe Elements)
			// This would normally be handled by Stripe Elements
			await new Promise((resolve) => setTimeout(resolve, 2000));

			// Step 4: Confirm payment (simulate success)
			const confirmResponse = await fetch('/api/payments/confirm', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					payment_intent_id: paymentIntent.id,
					order_id: order.id,
				}),
			});

			if (!confirmResponse.ok) {
				throw new Error('Payment confirmation failed');
			}

			const confirmedOrder = await confirmResponse.json();
			setCompletedOrder(confirmedOrder);
			setCurrentStep('success');
			onPaymentSuccess(confirmedOrder);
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
						<PaymentForm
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
