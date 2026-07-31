import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const ClassPaymentSuccessPage: React.FC = () => {
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const hasRun = useRef(false);

	const sessionId = searchParams.get('session_id'); // Stripe
	const isPayPal = searchParams.get('paypal') === 'true';
	const paypalToken = searchParams.get('token'); // PayPal order id
	const isReunion = searchParams.get('type') === 'reunion';

	useEffect(() => {
		if (hasRun.current) return;
		hasRun.current = true;

		const finalize = async () => {
			try {
				// PayPal: capture the approved order to complete payment + enrollment.
				// Stripe: the webhook already records the order and handles enrollment.
				if (isPayPal && paypalToken) {
					const response = await fetch(
						`${API_BASE_URL}/paypal/capture/${paypalToken}`,
						{
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
						}
					);

					if (!response.ok) {
						let details;
						try {
							details = await response.json();
						} catch {
							details = { error: 'Payment could not be completed.' };
						}
						setError(
							details.error ||
								'We could not confirm your PayPal payment. If you were charged, please contact us.'
						);
					}
				}
			} catch (err: any) {
				setError(
					err.message ||
						'Something went wrong confirming your payment. If you were charged, please contact us.'
				);
			} finally {
				setLoading(false);
			}
		};

		finalize();
	}, [isPayPal, paypalToken]);

	if (loading) {
		return (
			<div className='min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-6'>
				<div className='bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center'>
					<div className='animate-spin rounded-full h-12 w-12 border-4 border-green-500 border-t-transparent mx-auto mb-4'></div>
					<h2 className='text-xl font-semibold text-gray-800 mb-2'>
						Confirming your payment
					</h2>
					<p className='text-gray-600'>Please wait a moment…</p>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-6'>
			<motion.div
				initial={{ scale: 0.9, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				transition={{ duration: 0.4 }}
				className='bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center'
			>
				{error ? (
					<>
						<div className='w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6'>
							<AlertCircle className='w-10 h-10 text-red-600' />
						</div>
						<h1 className='text-2xl font-bold text-gray-800 mb-2'>
							Payment Not Completed
						</h1>
						<p className='text-gray-600 mb-6'>{error}</p>
					</>
				) : (
					<>
						<div className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6'>
							<CheckCircle className='w-10 h-10 text-green-600' />
						</div>
						<h1 className='text-2xl font-bold text-gray-800 mb-2'>
							{isReunion ? 'Deposit Received!' : 'Payment Received!'}
						</h1>
						<p className='text-gray-600 mb-6'>
							{isReunion
								? 'Thank you for your reunion deposit. Your place has been reserved — we look forward to seeing you in Beijing!'
								: 'Thank you for paying your class fee. Your payment has been recorded. We look forward to seeing you in class!'}
						</p>
					</>
				)}

				<div className='space-y-3'>
					<button
						onClick={() => navigate('/classes')}
						className='w-full px-6 py-3 bg-primary-800 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium'
					>
						Back to Classes
					</button>
					<button
						onClick={() => navigate('/')}
						className='w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium'
					>
						Go Home
					</button>
				</div>

				{sessionId && (
					<div className='mt-6 pt-4 border-t border-gray-200'>
						<p className='text-xs text-gray-500'>Reference: {sessionId}</p>
					</div>
				)}
			</motion.div>
		</div>
	);
};

export default ClassPaymentSuccessPage;
