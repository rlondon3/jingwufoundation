import React, { useState } from 'react';
import {
	Calendar,
	XCircle,
	AlertTriangle,
	CreditCard,
	Clock,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { SubscriptionInfo } from '../../services/subscriptionService';
import subscriptionService from '../../services/subscriptionService';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';

interface SubscriptionCardProps {
	subscription: SubscriptionInfo;
	onSubscriptionUpdated: () => void;
}

const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
	subscription,
	onSubscriptionUpdated,
}) => {
	const { showToast } = useToast();
	const [showCancelConfirm, setShowCancelConfirm] = useState(false);
	const [isUpdating, setIsUpdating] = useState(false);

	const getSubscriptionIcon = (type: string) => {
		switch (type) {
			case 'intensive_mentorship':
				return <CreditCard className='w-5 h-5 text-indigo-500' />;
			case 'ai_sifu':
				return <CreditCard className='w-5 h-5 text-purple-500' />;
			default:
				return <CreditCard className='w-5 h-5 text-gray-500' />;
		}
	};

	const getSubscriptionLabel = (type: string) => {
		switch (type) {
			case 'intensive_mentorship':
				return 'Intensive Mentorship';
			case 'ai_sifu':
				return 'AI Sifu';
			default:
				return type.replace('_', ' ');
		}
	};

	const getSubscriptionColor = (type: string) => {
		switch (type) {
			case 'intensive_mentorship':
				return 'border-indigo-200 bg-indigo-50';
			case 'ai_sifu':
				return 'border-purple-200 bg-purple-50';
			default:
				return 'border-gray-200 bg-gray-50';
		}
	};

	const getSubscriptionDescription = (type: string) => {
		switch (type) {
			case 'intensive_mentorship':
				return 'Monthly subscription • Weekly 20-min calls • 3 questions/week • Advanced training';
			case 'ai_sifu':
				return 'Monthly subscription • 12 questions per month • Personal AI martial arts guide';
			default:
				return 'Monthly subscription';
		}
	};

	// Check if subscription can be cancelled
	const canCancelSubscription = (): boolean => {
		return (
			subscription.status === 'active' && !subscription.cancel_at_period_end
		);
	};

	const handleCancelSubscription = async () => {
		setIsUpdating(true);
		try {
			let result;
			if (subscription.subscription_type === 'intensive_mentorship') {
				result =
					await subscriptionService.cancelIntensiveMentorshipSubscription();
			} else {
				// Add other subscription cancellation methods here as needed
				throw new Error(
					'Cancellation not supported for this subscription type'
				);
			}

			showToast(result.message, 'success');
			onSubscriptionUpdated();
		} catch (error) {
			console.error('Failed to cancel subscription:', error);
			showToast('Failed to cancel subscription. Please try again.', 'error');
		} finally {
			setIsUpdating(false);
			setShowCancelConfirm(false);
		}
	};

	const formatPrice = (cents: number) => {
		return `$${(cents / 100).toFixed(2)}`;
	};

	const startDate = new Date(subscription.current_period_start);
	const endDate = new Date(subscription.current_period_end);

	return (
		<>
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				className={`border rounded-lg p-4 ${getSubscriptionColor(
					subscription.subscription_type
				)}`}
			>
				<div className='flex items-start gap-4'>
					<div className='flex-shrink-0'>
						{getSubscriptionIcon(subscription.subscription_type)}
					</div>
					<div className='flex-1'>
						<div className='flex items-center justify-between mb-2'>
							<h3 className='font-semibold text-gray-900'>
								{getSubscriptionLabel(subscription.subscription_type)}
							</h3>
							<div className='flex items-center gap-2'>
								<span
									className={`px-2 py-1 text-xs rounded-full ${
										subscription.status === 'active'
											? subscription.cancel_at_period_end
												? 'bg-yellow-100 text-yellow-800'
												: 'bg-green-100 text-green-800'
											: subscription.status === 'past_due'
											? 'bg-red-100 text-red-800'
											: 'bg-gray-100 text-gray-800'
									}`}
								>
									{subscription.cancel_at_period_end
										? 'Cancelled'
										: subscription.status}
								</span>
							</div>
						</div>

						<div className='text-sm text-gray-600 mb-3'>
							<p>
								{getSubscriptionDescription(subscription.subscription_type)}
							</p>
						</div>

						{/* Subscription Details */}
						<div className='mb-3 p-3 bg-white/60 rounded border'>
							<div className='grid grid-cols-1 md:grid-cols-2 gap-3 text-sm'>
								<div className='flex items-center gap-2'>
									<Calendar className='w-4 h-4' />
									<span>
										{startDate.toLocaleDateString()} -{' '}
										{endDate.toLocaleDateString()}
									</span>
								</div>
								<div className='flex items-center gap-2'>
									<CreditCard className='w-4 h-4' />
									<span>{formatPrice(subscription.price_cents)}/month</span>
								</div>
							</div>

							{subscription.cancel_at_period_end && (
								<div className='flex items-center gap-1 text-yellow-700 text-xs mt-2'>
									<AlertTriangle className='w-3 h-3' />
									<span>
										Subscription will not renew after{' '}
										{endDate.toLocaleDateString()}
									</span>
								</div>
							)}
						</div>

						{/* Additional metadata for intensive mentorship */}
						{subscription.subscription_type === 'intensive_mentorship' &&
							subscription.metadata && (
								<div className='mb-3 p-3 bg-white/60 rounded border'>
									<div className='text-sm'>
										<div className='grid grid-cols-1 md:grid-cols-2 gap-2'>
											{subscription.metadata.full_name && (
												<div>
													<span className='font-medium text-gray-700'>
														Contact:
													</span>{' '}
													{subscription.metadata.full_name}
												</div>
											)}
											{subscription.metadata.email && (
												<div>
													<span className='font-medium text-gray-700'>
														Email:
													</span>{' '}
													{subscription.metadata.email}
												</div>
											)}
										</div>
										{subscription.metadata.features && (
											<div className='mt-2'>
												<span className='font-medium text-gray-700'>
													Features:
												</span>
												<ul className='list-disc list-inside text-xs text-gray-600 mt-1'>
													{subscription.metadata.features.map(
														(feature: string, index: number) => (
															<li key={index}>{feature}</li>
														)
													)}
												</ul>
											</div>
										)}
									</div>
								</div>
							)}

						{/* Action buttons */}
						<div className='flex flex-wrap gap-2'>
							{/* Show cancel subscription button only if cancellation is allowed */}
							{canCancelSubscription() && (
								<button
									onClick={() => setShowCancelConfirm(true)}
									disabled={isUpdating}
									className='flex items-center gap-1 px-3 py-1.5 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
								>
									<XCircle className='w-3 h-3' />
									Cancel Subscription
								</button>
							)}

							{/* Show cancellation status */}
							{subscription.cancel_at_period_end && (
								<div className='flex items-center gap-1 px-3 py-1.5 text-xs bg-orange-100 text-orange-700 rounded-lg'>
									<AlertTriangle className='w-3 h-3' />
									<span>Ends on {endDate.toLocaleDateString()}</span>
								</div>
							)}

							{/* Status indicators */}
							{subscription.status === 'past_due' && (
								<div className='flex items-center gap-1 px-3 py-1.5 text-xs bg-red-100 text-red-700 rounded-lg'>
									<Clock className='w-3 h-3' />
									<span>Payment overdue</span>
								</div>
							)}
						</div>
					</div>
				</div>
			</motion.div>

			{/* Subscription Cancellation Confirmation Dialog */}
			<ConfirmDialog
				isOpen={showCancelConfirm}
				title={`Cancel ${getSubscriptionLabel(subscription.subscription_type)}`}
				message={`Are you sure you want to cancel your ${getSubscriptionLabel(
					subscription.subscription_type
				)} subscription? You will retain access until the end of your current billing period and will not be charged again.`}
				confirmText='Cancel Subscription'
				cancelText='Keep Subscription'
				variant='warning'
				onConfirm={handleCancelSubscription}
				onCancel={() => setShowCancelConfirm(false)}
			/>
		</>
	);
};

export default SubscriptionCard;
