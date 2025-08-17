import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Clock, BookOpen, FileText, Bot, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

const PaymentSuccessPage = () => {
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const { refreshUserData, user } = useAuth();
	const [countdown, setCountdown] = useState(5);
	const [loading, setLoading] = useState(true);

	const sessionId = searchParams.get('session_id');
	const courseId = searchParams.get('course_id');
	const resourceId = searchParams.get('resource_id');
	const aiSifuSubscription = searchParams.get('ai_sifu_subscription');
	const intensiveMentorshipSubscription = searchParams.get('intensive_mentorship_subscription');
	const qaConsultation = searchParams.get('qa_consultation');
	const subscription = searchParams.get('subscription'); // New PayPal subscription parameter
	const isIntensiveMentorship = intensiveMentorshipSubscription === 'true' || subscription === 'intensive_mentorship';
	const isPayPal = searchParams.get('paypal') === 'true';
	const paypalToken = searchParams.get('token'); // PayPal order ID
	const paypalSubscriptionId = searchParams.get('subscription_id'); // PayPal subscription ID
	const paypalBaToken = searchParams.get('ba_token'); // PayPal billing agreement token

	useEffect(() => {
		const verifyPaymentAndEnroll = async () => {
			// Log all parameters for debugging PayPal flow issues
			if (isPayPal) {
				console.log('PaymentSuccessPage PayPal parameters:', {
					paypalToken,
					paypalSubscriptionId,
					paypalBaToken,
					courseId,
					resourceId,
					subscription,
					qaConsultation,
					currentUrl: window.location.href,
					searchParams: Object.fromEntries(searchParams.entries())
				});
			}

			if ((sessionId && (courseId || resourceId || aiSifuSubscription || intensiveMentorshipSubscription || qaConsultation)) || 
			    (isPayPal && paypalToken && (courseId || resourceId) && subscription !== 'intensive_mentorship') ||
			    (isPayPal && (paypalSubscriptionId || paypalBaToken || subscription === 'intensive_mentorship'))) {
				try {
					// Handle PayPal payments first  
					if (isPayPal && paypalToken && (courseId || resourceId) && subscription !== 'intensive_mentorship') {
						// Capture the PayPal order to complete the payment (NOT for subscriptions)
						const captureResponse = await fetch(
							`${import.meta.env.VITE_API_BASE_URL}/paypal/capture/${paypalToken}`,
							{
								method: 'POST',
								headers: {
									'Content-Type': 'application/json',
									Authorization: `Bearer ${localStorage.getItem('authToken')}`,
								},
							}
						);
						
						if (captureResponse.ok) {
							console.log('PayPal payment captured successfully');
							await refreshUserData();
						} else {
							console.error('Failed to capture PayPal payment');
							// Get error details for user feedback
							let errorDetails;
							try {
								errorDetails = await captureResponse.json();
							} catch {
								errorDetails = { error: 'Unknown payment error' };
							}
							
							// Handle specific error codes
							let reason = 'payment_failed';
							if (errorDetails.code === 'ORDER_NOT_APPROVED') {
								reason = 'not_approved';
							} else if (errorDetails.code === 'ORDER_CANCELLED') {
								reason = 'cancelled';
							} else if (errorDetails.code === 'ORDER_EXPIRED') {
								reason = 'expired';
							}
							
							// Redirect to payment failed page with specific error
							const redirectParams = new URLSearchParams({
								reason: reason,
								paypal: 'true',
								error_code: errorDetails.code || 'CAPTURE_FAILED',
								error_message: errorDetails.error || 'Payment processing failed'
							});
							
							if (courseId) redirectParams.set('course_id', courseId);
							if (resourceId) redirectParams.set('resource_id', resourceId);
							
							window.location.href = `/payment/failed?${redirectParams.toString()}`;
							return;
						}
					} else if (isPayPal && (paypalSubscriptionId || paypalBaToken || subscription === 'intensive_mentorship')) {
						// Handle PayPal subscription approval
						console.log('PayPal intensive mentorship subscription approved, activating manually as fallback');
						
						// Try to activate the subscription manually since webhooks don't work in development
						try {
							const activationResponse = await fetch(
								`${import.meta.env.VITE_API_BASE_URL}/paypal/manual-subscription-activate`,
								{
									method: 'POST',
									headers: {
										'Content-Type': 'application/json',
									},
									body: JSON.stringify({
										subscription_id: paypalSubscriptionId || paypalBaToken || 'fallback-sub-id',
										user_id: user?.id || 3,
										full_name: user?.name || 'User',
										email: user?.email || 'user@example.com',
										course_id: courseId || null
									}),
								}
							);
							
							if (activationResponse.ok) {
								console.log('PayPal subscription activated successfully via fallback');
								await refreshUserData();
							} else {
								console.error('Failed to activate PayPal subscription via fallback');
								await refreshUserData(); // Still refresh in case webhook worked
							}
						} catch (error) {
							console.error('Error activating PayPal subscription:', error);
							await refreshUserData(); // Still refresh in case webhook worked
						}
					} else if (aiSifuSubscription) {
						const response = await fetch(
							`${import.meta.env.VITE_API_BASE_URL}/ai-sifu/activate-subscription`,
							{
								method: 'POST',
								headers: {
									'Content-Type': 'application/json',
									Authorization: `Bearer ${localStorage.getItem('authToken')}`,
								},
								body: JSON.stringify({
									session_id: sessionId,
								}),
							}
						);

						if (response.ok) {
							console.log('AI Sifu subscription activated successfully');
							await refreshUserData();
						} else {
							console.error('Failed to activate AI Sifu subscription');
						}
					} else if (isIntensiveMentorship) {
						// For intensive mentorship subscriptions, manually activate since webhooks might not be working
						const response = await fetch(
							`${import.meta.env.VITE_API_BASE_URL}/subscriptions/activate-intensive-mentorship`,
							{
								method: 'POST',
								headers: {
									'Content-Type': 'application/json',
									Authorization: `Bearer ${localStorage.getItem('authToken')}`,
								},
								body: JSON.stringify({
									session_id: sessionId,
								}),
							}
						);

						if (response.ok) {
							console.log('Intensive mentorship subscription activated successfully');
							await refreshUserData();
						} else {
							console.error('Failed to activate intensive mentorship subscription');
						}
					} else {
						// Verify payment and complete enrollment/access grant for courses/resources/Q&A consultations
						const response = await fetch(
							`${import.meta.env.VITE_API_BASE_URL}/stripe/verify-payment`,
							{
								method: 'POST',
								headers: {
									'Content-Type': 'application/json',
									Authorization: `Bearer ${localStorage.getItem('authToken')}`,
								},
								body: JSON.stringify({
									session_id: sessionId,
									...(courseId && { course_id: courseId }),
									...(resourceId && { resource_id: resourceId }),
									...(qaConsultation && { qa_consultation: qaConsultation }),
								}),
							}
						);

						if (response.ok) {
							// Refresh user data to get updated enrollment/access
							await refreshUserData();
						} else {
							console.error('Payment verification failed');
						}
					}
				} catch (error) {
					console.error('Error verifying payment:', error);
				}
			}

			setLoading(false);
		};

		// Add a small delay to ensure everything is ready
		const loadingTimer = setTimeout(verifyPaymentAndEnroll, 1000);
		return () => clearTimeout(loadingTimer);
	}, [sessionId, courseId, resourceId, aiSifuSubscription, intensiveMentorshipSubscription, qaConsultation, subscription, paypalToken, paypalSubscriptionId, paypalBaToken, refreshUserData]);

	useEffect(() => {
		if (!loading && countdown > 0) {
			const timer = setTimeout(() => {
				setCountdown(countdown - 1);
			}, 1000);

			return () => clearTimeout(timer);
		} else if (!loading && countdown === 0) {
			// Redirect based on purchase type
			if (isIntensiveMentorship && courseId) {
				// Intensive mentorship - redirect back to the course they were viewing
				navigate(`/app/course/${courseId}`);
			} else if (isIntensiveMentorship) {
				// Intensive mentorship without course context - go to dashboard
				navigate('/app');
			} else if (qaConsultation && courseId) {
				// Q&A consultation - redirect back to the course they were viewing
				navigate(`/app/course/${courseId}`);
			} else if (qaConsultation) {
				// Q&A consultation without course context - go to dashboard
				navigate('/app');
			} else if (aiSifuSubscription && courseId) {
				// AI Sifu subscription - redirect back to the course they were in
				navigate(`/app/course/${courseId}`);
			} else if (aiSifuSubscription) {
				// AI Sifu subscription without course context - go to dashboard
				navigate('/app');
			} else if (courseId) {
				navigate(`/app/course/${courseId}`);
			} else if (resourceId) {
				if (isPayPal) {
					// For PayPal resource purchases, store the resource ID to auto-open
					localStorage.setItem('autoOpenResourceId', resourceId);
				}
				navigate('/app/resources');
			} else {
				navigate('/app/courses');
			}
		}
	}, [countdown, loading, navigate, courseId, resourceId, aiSifuSubscription, intensiveMentorshipSubscription, qaConsultation, isIntensiveMentorship, subscription, paypalSubscriptionId, paypalBaToken]);

	if (loading) {
		return (
			<div className='min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-6'>
				<div className='bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center'>
					<div className='animate-spin rounded-full h-12 w-12 border-4 border-green-500 border-t-transparent mx-auto mb-4'></div>
					<h2 className='text-xl font-semibold text-gray-800 mb-2'>
						Verifying Payment
					</h2>
					<p className='text-gray-600'>
						Please wait while we confirm your purchase...
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-6'>
			<motion.div
				initial={{ scale: 0.9, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				transition={{ duration: 0.5 }}
				className='bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center'
			>
				<motion.div
					initial={{ scale: 0 }}
					animate={{ scale: 1 }}
					transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
					className='w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6'
				>
					<CheckCircle className='w-10 h-10 text-green-600' />
				</motion.div>

				<h1 className='text-2xl font-bold text-gray-800 mb-2'>
					Payment Successful!
				</h1>
				<p className='text-gray-600 mb-6'>
					Thank you for your purchase. {
						isIntensiveMentorship
							? 'Your Intensive Mentorship subscription has been activated! You now have access to weekly 20-minute calls and unlimited questions.'
							: qaConsultation === 'written_guidance'
								? 'Your Written Guidance session has been booked! You can submit up to 5 questions and will receive a detailed written response within 72 hours.'
							: qaConsultation === 'video_review'
								? 'Your Video Practice Review has been booked! Submit your practice video and 3 questions to receive detailed video feedback within 72 hours.'
							: qaConsultation === 'live_consultation'
								? 'Your Live Consultation has been scheduled! We will contact you within 24 hours to confirm your 20-minute Zoom session.'
							: qaConsultation
								? 'Your Q&A consultation has been booked successfully.'
								: `You now have access to your ${
									aiSifuSubscription 
										? 'AI Sifu subscription with 12 monthly questions'
										: resourceId 
											? 'premium resource' 
											: 'course'
								} content.`
					}
				</p>

				<div className='bg-gray-50 rounded-lg p-4 mb-6'>
					<div className='flex items-center justify-center gap-2 text-green-600 mb-2'>
						{isIntensiveMentorship ? <MessageSquare className='w-5 h-5' /> : qaConsultation ? <MessageSquare className='w-5 h-5' /> : aiSifuSubscription ? <Bot className='w-5 h-5' /> : resourceId ? <FileText className='w-5 h-5' /> : <BookOpen className='w-5 h-5' />}
						<span className='font-medium'>
							{isIntensiveMentorship
								? 'Intensive Mentorship Subscription Active'
								: qaConsultation === 'written_guidance'
									? 'Written Guidance Session Booked'
								: qaConsultation === 'video_review'
									? 'Video Practice Review Booked'
								: qaConsultation === 'live_consultation'
									? 'Live Consultation Scheduled'
								: qaConsultation
									? 'Q&A Consultation Booked'
									: aiSifuSubscription 
										? 'AI Sifu Subscription Active' 
										: resourceId 
											? 'Resource Access Granted' 
											: 'Course Access Granted'
							}
						</span>
					</div>
					<p className='text-sm text-gray-600'>
						You will be automatically redirected to your {
							isIntensiveMentorship
								? (courseId ? 'course' : 'dashboard')
								: qaConsultation
									? (courseId ? 'course' : 'dashboard')
									: aiSifuSubscription 
										? (courseId ? 'course' : 'dashboard')
										: resourceId 
											? 'resources' 
											: 'course'
						} in:
					</p>
				</div>

				<div className='flex items-center justify-center gap-2 text-lg font-semibold text-primary-600 mb-6'>
					<Clock className='w-5 h-5' />
					<span>{countdown} seconds</span>
				</div>

				<div className='space-y-3'>
					<button
						onClick={() => {
							if (isIntensiveMentorship && courseId) {
								navigate(`/app/course/${courseId}`);
							} else if (isIntensiveMentorship) {
								navigate('/app');
							} else if (qaConsultation && courseId) {
								navigate(`/app/course/${courseId}`);
							} else if (qaConsultation) {
								navigate('/app');
							} else if (aiSifuSubscription && courseId) {
								navigate(`/app/course/${courseId}`);
							} else if (aiSifuSubscription) {
								navigate('/app');
							} else if (courseId) {
								navigate(`/app/course/${courseId}`);
							} else if (resourceId) {
								navigate('/app/resources');
							} else {
								navigate('/app/courses');
							}
						}}
						className='w-full px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium'
					>
						{isIntensiveMentorship 
							? (courseId ? 'Continue with Course' : 'Go to Dashboard')
							: qaConsultation
								? (courseId ? 'Continue with Course' : 'Go to Dashboard')
								: aiSifuSubscription 
									? (courseId ? 'Continue with Course' : 'Go to Dashboard')
									: resourceId 
										? 'Go to Resources Now' 
										: 'Go to Course Now'
						}
					</button>

					<button
						onClick={() => navigate('/app')}
						className='w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium'
					>
						Go to Dashboard
					</button>
				</div>

				{sessionId && (
					<div className='mt-6 pt-4 border-t border-gray-200'>
						<p className='text-xs text-gray-500'>Transaction ID: {sessionId}</p>
					</div>
				)}
			</motion.div>
		</div>
	);
};

export default PaymentSuccessPage;
