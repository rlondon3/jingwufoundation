import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
	MessageCircle,
	X,
	MinusCircle,
	Bot,
	Send,
	AlertCircle,
	Loader,
	Crown,
	ShoppingCart,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useBadge } from '../../contexts/BadgeContext';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import aiSifuService, { AISifuUsage } from '../../services/aiSifuService';
import paypalService from '../../services/paypalService';

interface ConversationMessage {
	type: 'user' | 'sifu' | 'error';
	text: string;
	translation?: string;
	terms_used?: string[];
	manual_sections?: string[];
	classical_references?: string[];
	cost_cents?: number;
	response_time_ms?: number;
	cached?: boolean;
}

const AiSifu = () => {
	const location = useLocation();
	const { user } = useAuth();
	const { refreshSifuNotesBadge } = useBadge();
	const { showToast } = useToast();
	const [isOpen, setIsOpen] = useState(false);
	const [isMinimized, setIsMinimized] = useState(false);
	const [message, setMessage] = useState('');
	const [isLoading, setIsLoading] = useState(false);
	const [currentCourseId, setCurrentCourseId] = useState<number | undefined>(
		undefined
	);
	const [isLoadingUsage, setIsLoadingUsage] = useState(false);
	const [hasGreeted, setHasGreeted] = useState(false);
	const [conversation, setConversation] = useState<ConversationMessage[]>([]);
	const [usageInfo, setUsageInfo] = useState<AISifuUsage | null>(null);
	const [isPurchasing, setIsPurchasing] = useState(false);
	const [showSubscriptionPrompt, setShowSubscriptionPrompt] = useState(false);
	const [showCancelConfirm, setShowCancelConfirm] = useState(false);
	const [currentThinkingMessage, setCurrentThinkingMessage] = useState(0);

	// 40 Internal Martial Arts themed thinking messages - balanced across disciplines
	const thinkingMessages = [
		// Tai Chi themes
		"AI Sifu is practicing push hands...",
		"AI Sifu is practicing single whip...",
		"AI Sifu is practicing cloud hands...",
		"AI Sifu is practicing wave hands like clouds...",
		"AI Sifu is practicing repulse monkey...",
		"AI Sifu is practicing silk reeling...",
		"AI Sifu is embodying soft overcoming hard...",
		
		// Xingyi themes
		"AI Sifu is performing the Canon Fist...",
		"AI Sifu is channeling the Five Elements...",
		"AI Sifu is practicing crushing fist...",
		"AI Sifu is embodying the tiger's spirit...",
		"AI Sifu is practicing drilling fist...",
		"AI Sifu is moving like flowing water...",
		"AI Sifu is expressing metal's cutting nature...",
		
		// Bagua themes
		"AI Sifu is walking the circle...",
		"AI Sifu is changing through the eight trigrams...",
		"AI Sifu is practicing palm changes...",
		"AI Sifu is embodying the dragon's coiling...",
		"AI Sifu is flowing like the wind...",
		"AI Sifu is circling like thunder...",
		"AI Sifu is manifesting the mountain's stillness...",
		
		// Qigong & Energy Work
		"AI Sifu is cultivating internal energy...",
		"AI Sifu is refining Qi circulation...",
		"AI Sifu is balancing the meridians...",
		"AI Sifu is gathering heaven and earth Qi...",
		"AI Sifu is opening the energy gates...",
		"AI Sifu is harmonizing the three treasures...",
		"AI Sifu is cultivating the golden elixir...",
		
		// Meditation & Mindfulness
		"AI Sifu is in seated meditation...",
		"AI Sifu is practicing standing meditation...",
		"AI Sifu is cultivating stillness in motion...",
		"AI Sifu is centering the mind...",
		"AI Sifu is entering the void...",
		"AI Sifu is practicing mindful awareness...",
		"AI Sifu is dwelling in emptiness...",
		
		// Daoist Philosophy in Action
		"AI Sifu is harmonizing Yin and Yang...",
		"AI Sifu is contemplating the Five Elements...",
		"AI Sifu is studying the I Ching...",
		"AI Sifu is following the natural way...",
		"AI Sifu is embodying wu wei...",
		"AI Sifu is aligning with the Dao...",
		"AI Sifu is practicing effortless action...",
		"AI Sifu is studying ancient texts..."
	];

	// Extract course ID from current route
	useEffect(() => {
		const pathSegments = location.pathname.split('/');
		if (
			pathSegments.includes('course') &&
			pathSegments.length > pathSegments.indexOf('course') + 1
		) {
			const courseIdString = pathSegments[pathSegments.indexOf('course') + 1];
			// Try to extract numeric course ID if it exists
			const numericId = courseIdString.match(/\d+/);
			if (numericId) {
				setCurrentCourseId(parseInt(numericId[0]));
			} else {
				setCurrentCourseId(undefined);
			}
		} else {
			setCurrentCourseId(undefined);
		}
	}, [location.pathname]);

	// Fetch usage information and create personalized greeting
	const fetchUsageAndGreet = async () => {
		if (!user || hasGreeted) return;

		try {
			setIsLoadingUsage(true);
			const usage = await aiSifuService.getUserUsage();
			setUsageInfo(usage);

			// Create personalized greeting message
			const greetingMessage = createPersonalizedGreeting(usage);
			setConversation([
				{
					type: 'sifu',
					text: greetingMessage,
					translation: '欢迎! (Huānyíng! Welcome!)',
				},
			]);
			setHasGreeted(true);
		} catch (error) {
			console.error('Failed to fetch usage info:', error);
			// Fallback to generic greeting
			setConversation([
				{
					type: 'sifu',
					text: `欢迎 ${user.name}! Welcome! I am your AI Sifu. How may I assist you with the Jing Wu Method course today?`,
					translation: 'Huānyíng! Welcome!',
				},
			]);
			setHasGreeted(true);
		} finally {
			setIsLoadingUsage(false);
		}
	};

	// Create personalized greeting based on user's access and usage history
	const createPersonalizedGreeting = (usage: AISifuUsage): string => {
		const userName = user?.name || 'Student';

		// Check if aiSifu is enabled (default to true if not specified by backend)
		const isEnabled = usage.aiSifu_enabled !== false;
		if (!isEnabled) {
			return `欢迎 ${userName}! Welcome!\n\nI am your AI Sifu assistant, but I'm currently unavailable. Please check with your administrator for more information.`;
		}

		// Determine if user is new or returning based on usage
		const isNewUser = (usage.global_free_questions?.used || 0) === 0 && 
			!(usage.subscription?.used || 0) && 
			(usage.courses || []).every((course) => !(course?.used || 0));

		let greeting = '';

		if (isNewUser) {
			// First-time user introduction
			greeting = `欢迎 ${userName}! Welcome to your AI Sifu experience!\n\nI am your personal martial arts guide, here to share the wisdom of the Jing Wu Method. Think of me as your digital shifu (师父), ready to answer your questions and guide your training journey.\n\n`;
		} else {
			// Returning user welcome
			greeting = `欢迎回来 ${userName}! Welcome back!\n\nIt's wonderful to see you continuing your martial arts journey. I'm honored to be part of your learning path.\n\n`;
		}

		// Add access information
		if (usage.is_admin) {
			greeting += `As an administrator, you have unlimited access to my knowledge. Ask me anything about the Jing Wu Method training.`;
		} else if (usage.subscription?.active && currentCourseId && usage.subscription?.course_id === currentCourseId) {
			// User has active subscription for current course
			const remaining = usage.subscription?.remaining || 0;
			const used = usage.subscription?.used || 0;
			const limit = usage.subscription?.limit || 0;
			greeting += `🌟 You have an active subscription for this course! You have ${remaining} questions remaining this month (${used}/${limit} used).`;
			greeting += ` Feel free to ask about any aspect of the Jing Wu Method!`;
		} else if ((usage.global_free_questions?.remaining || 0) > 0) {
			// User has free questions remaining
			const freeRemaining = usage.global_free_questions?.remaining || 0;
			greeting += `🆓 You have ${freeRemaining} free questions remaining to try AI Sifu across all your courses.`;
			if (isNewUser) {
				greeting += ` These questions work across all your enrolled courses, giving you a taste of what AI Sifu can offer.`;
			}
			greeting += `\n\nFor unlimited access to this course, you can subscribe for $10/month and get 12 questions monthly!`;
		} else {
			// No access remaining
			greeting += `You've used all your free questions. To continue receiving personalized guidance, subscribe to AI Sifu for $10/month and get 12 questions monthly for this specific course.`;
		}

		// Add course context information
		if (currentCourseId) {
			const currentCourse = usage.courses.find(
				(c) => c.course_id === currentCourseId
			);
			if (currentCourse) {
				greeting += `\n\n🎯 I notice you're currently in "${currentCourse.course_title}" - I can provide specific guidance related to this course's teachings and exercises.`;
			}
		}

		// Add helpful tip for new users
		if (isNewUser) {
			greeting += `\n\n💡 Tip: You can ask me about the Jing Wu Method, training advice, or anything related to your courses. How may I assist you today?`;
		}

		return greeting;
	};

	// Reset greeting when user changes
	useEffect(() => {
		setHasGreeted(false);
		setConversation([]);
	}, [user?.id]);

	// Reset greeting when course context changes significantly
	useEffect(() => {
		if (hasGreeted && isOpen) {
			setHasGreeted(false);
			setConversation([]);
			fetchUsageAndGreet();
		}
	}, [currentCourseId]);

	// Fetch usage when widget opens
	useEffect(() => {
		if (isOpen && !hasGreeted) {
			fetchUsageAndGreet();
		}
	}, [isOpen]);

	// Rotate thinking messages every 5 seconds when loading
	useEffect(() => {
		if (!isLoading) return;

		// Start with a random message
		const randomStart = Math.floor(Math.random() * thinkingMessages.length);
		setCurrentThinkingMessage(randomStart);

		const interval = setInterval(() => {
			setCurrentThinkingMessage(prev => {
				// Get a random message that's different from the current one
				let newIndex;
				do {
					newIndex = Math.floor(Math.random() * thinkingMessages.length);
				} while (newIndex === prev && thinkingMessages.length > 1);
				return newIndex;
			});
		}, 5000);

		return () => clearInterval(interval);
	}, [isLoading, thinkingMessages.length]);

	const handleSubscriptionPurchase = async (paymentMethod: 'stripe' | 'paypal' = 'stripe') => {
		try {
			setIsPurchasing(true);
			
			if (paymentMethod === 'paypal') {
				// Use PayPal for AI Sifu subscription
				await paypalService.purchaseAISifuSubscription(currentCourseId);
			} else {
				// Pass course ID for context even though AI Sifu is standalone
				const result = await aiSifuService.purchaseSubscription(currentCourseId);
				
				// Redirect to Stripe checkout
				if (result.url) {
					window.location.href = result.url;
				}
			}
		} catch (error) {
			console.error(`Failed to purchase aiSifu subscription via ${paymentMethod}:`, error);
			showToast(`Failed to initiate ${paymentMethod} subscription purchase. Please try again.`, 'error');
		} finally {
			setIsPurchasing(false);
		}
	};

	const handleCancelSubscription = () => {
		setShowCancelConfirm(true);
	};

	const confirmCancelSubscription = async () => {
		setShowCancelConfirm(false);
		
		try {
			const result = await aiSifuService.cancelSubscription();
			showToast(result.message, 'success');
			
			// Refresh usage data to show updated cancellation status
			await fetchUsageAndGreet();
		} catch (error) {
			console.error('Failed to cancel subscription:', error);
			showToast('Failed to cancel subscription. Please try again.', 'error');
		}
	};

	const checkQuestionAccess = (): boolean => {
		if (!usageInfo) return false;
		// Default to enabled if not explicitly disabled by backend
		const isEnabled = usageInfo.aiSifu_enabled !== false;
		if (!isEnabled) return false;
		if (usageInfo.is_admin) return true;
		
		// Check AI Sifu subscription access
		if (usageInfo.subscription?.active && (usageInfo.subscription?.remaining || 0) > 0) {
			return true;
		}
		
		// Check free questions
		if ((usageInfo.global_free_questions?.remaining || 0) > 0) {
			return true;
		}
		
		return false;
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!message.trim() || isLoading) return;

		// Check if user has access to ask questions
		if (!checkQuestionAccess()) {
			setShowSubscriptionPrompt(true);
			return;
		}

		const userMessage = message.trim();
		setMessage('');
		setIsLoading(true);

		// Add user message to conversation
		setConversation((prev) => [...prev, { type: 'user', text: userMessage }]);

		try {
			// Call AI Sifu service with course context if available
			const response = await aiSifuService.askQuestion(
				userMessage,
				currentCourseId
			);

			// Add AI response to conversation
			setConversation((prev) => [
				...prev,
				{
					type: 'sifu',
					text: response.response,
					terms_used: response.terms_used,
					manual_sections: response.manual_sections,
					classical_references: response.classical_references,
					cost_cents: response.cost_cents,
					response_time_ms: response.response_time_ms,
					cached: response.cached,
				},
			]);

			// Refresh usage info and badge after successful question
			try {
				const updatedUsage = await aiSifuService.getUserUsage();
				setUsageInfo(updatedUsage);
				// Refresh badge since we have a new conversation
				await refreshSifuNotesBadge();
			} catch (usageError) {
				console.error('Failed to refresh usage info:', usageError);
			}
		} catch (error: any) {
			console.error('AI Sifu error:', error);

			// Check if it's a usage limit error
			const usageLimitDetails = aiSifuService.getUsageLimitDetails(error);
			let errorMessage = aiSifuService.formatErrorMessage(error);

			if (usageLimitDetails) {
				errorMessage = usageLimitDetails.message || errorMessage;
				// Show subscription prompt for limit errors
				if (usageLimitDetails.reason === 'no_questions_remaining' || 
					usageLimitDetails.reason === 'subscription_required') {
					setShowSubscriptionPrompt(true);
				}
			}

			// Add error message to conversation
			setConversation((prev) => [
				...prev,
				{
					type: 'error',
					text: errorMessage,
				},
			]);
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<>
			{/* Chat button */}
			<button
				onClick={() => setIsOpen(true)}
				className={`fixed bottom-6 right-6 bg-secondary-500 text-white p-4 rounded-full shadow-lg hover:bg-secondary-600 transition-colors ${
					isOpen ? 'hidden' : ''
				}`}
			>
				<MessageCircle className='w-6 h-6' />
			</button>

			{/* Chat window */}
			<AnimatePresence>
				{isOpen && (
					<motion.div
						initial={{ opacity: 0, y: 50 }}
						animate={{
							opacity: 1,
							y: 0,
							height: isMinimized ? 'auto' : '580px',
						}}
						exit={{ opacity: 0, y: 50 }}
						className={`fixed bottom-20 right-6 w-96 bg-white rounded-lg shadow-xl overflow-hidden border border-gray-200 ${
							isMinimized ? 'h-auto' : 'h-[580px] max-h-[calc(100vh-6rem)]'
						}`}
					>
						{/* Header */}
						<div className='bg-secondary-500 text-white p-4 flex items-center justify-between'>
							<div className='flex items-center gap-2'>
								<Bot className='w-6 h-6' />
								<div>
									<h3 className='font-medium'>AI Sifu</h3>
									{usageInfo && (
										<div className='text-xs text-secondary-100'>
											{(() => {
												if (usageInfo.is_admin) {
													return <p className='text-xs opacity-80'>Admin - Unlimited</p>;
												}
												
												// If subscription active, show subscription info
												if (usageInfo.subscription?.active) {
													const subscriptionUsed = usageInfo.subscription?.used || 0;
													const subscriptionLimit = usageInfo.subscription?.limit || 12;
													const isCancelling = (
														usageInfo.subscription as
															| (NonNullable<typeof usageInfo.subscription> & {
																	cancel_at_period_end?: boolean;
															  })
															| undefined
													)?.cancel_at_period_end;
													const expiresAt = usageInfo.subscription?.expires_at;
													
													return (
														<>
															<p className='text-xs opacity-80'>
																<Crown className='w-3 h-3 inline mr-1' />
																Subscription: {subscriptionUsed} / {subscriptionLimit} questions
																{isCancelling && expiresAt && (
																	<span className='block text-yellow-200 mt-1'>
																		Cancels {new Date(expiresAt).toLocaleDateString()}
																	</span>
																)}
															</p>
															{!isCancelling && (
																<button
																	onClick={handleCancelSubscription}
																	className='text-xs text-secondary-200 hover:text-white underline mt-1'
																>
																	Cancel Subscription
																</button>
															)}
														</>
													);
												}
												
												// Otherwise show free questions (used/total format)
												const freeUsed = usageInfo.global_free_questions?.used || 0;
												const freeLimit = usageInfo.global_free_questions?.limit || 3;
												
												return (
													<p className='text-xs opacity-80'>
														Free: {freeUsed} / {freeLimit} questions
													</p>
												);
											})()}
										</div>
									)}
								</div>
							</div>
							<div className='flex items-center gap-2'>
								<button
									onClick={() => setIsMinimized(!isMinimized)}
									className='text-white/80 hover:text-white transition-colors'
								>
									<MinusCircle className='w-5 h-5' />
								</button>
								<button
									onClick={() => setIsOpen(false)}
									className='text-white/80 hover:text-white transition-colors'
								>
									<X className='w-5 h-5' />
								</button>
							</div>
						</div>

						{!isMinimized && (
							<>
								{/* Show subscription prompt if no access, otherwise show chat */}
								{usageInfo && !checkQuestionAccess() && !usageInfo.subscription?.active ? (
									/* Full-screen subscription prompt */
									<div className='h-[calc(100%-5rem)] flex items-center justify-center bg-gradient-to-br from-secondary-50 to-secondary-100'>
										<div className='text-center px-6 py-4'>
											<div className='mb-4'>
												<Crown className='w-12 h-12 text-secondary-600 mx-auto mb-3' />
												<h3 className='text-lg font-bold text-secondary-800 mb-2'>
													Unlock AI Sifu
												</h3>
												<p className='text-sm text-secondary-600 mb-1'>
													You've used all {usageInfo.global_free_questions?.limit || 0} free questions.
												</p>
												<p className='text-xs text-secondary-500'>
													Get unlimited access to your personal martial arts guide.
												</p>
											</div>
											
											<div className='mb-4 p-3 bg-white rounded-lg shadow-sm border border-secondary-200'>
												<div className='text-xl font-bold text-secondary-700 mb-1'>$10.00/month</div>
												<div className='text-sm text-secondary-600 mb-2'>
													{usageInfo.subscription?.limit || 12} questions monthly
												</div>
												<div className='text-xs text-secondary-500 leading-relaxed'>
													• Personalized martial arts guidance<br/>
													• Course-specific insights<br/>
													• Classical references & terminology
												</div>
											</div>
											
											<div className='grid grid-cols-2 gap-2'>
												<button
													onClick={() => handleSubscriptionPurchase('stripe')}
													disabled={isPurchasing}
													className='flex items-center justify-center px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm'
												>
													{isPurchasing ? (
														<>
															<div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-1"></div>
															Processing...
														</>
													) : (
														<>
															<ShoppingCart className='w-4 h-4 mr-1' />
															Subscribe with Card
														</>
													)}
												</button>
												<button
													onClick={() => handleSubscriptionPurchase('paypal')}
													disabled={isPurchasing}
													className='flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm'
												>
													{isPurchasing ? (
														<>
															<div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-1"></div>
															Processing...
														</>
													) : (
														<>
															<div className='w-4 h-4 bg-white rounded mr-1 flex items-center justify-center'>
																<span className='text-blue-600 font-bold text-xs'>PP</span>
															</div>
															Subscribe with PayPal
														</>
													)}
												</button>
											</div>
											
											<p className='text-xs text-secondary-400 mt-3'>
												Cancel anytime • Secure payment via Stripe or PayPal
											</p>
										</div>
									</div>
								) : (
									<>
										{/* Chat messages */}
										<div className='p-4 h-[calc(100%-9rem)] overflow-y-auto space-y-4'>
											{/* Show loading message while fetching usage */}
											{isLoadingUsage && conversation.length === 0 && (
												<div className='flex justify-start'>
													<div className='max-w-[80%] rounded-lg p-3 bg-gray-100'>
														<div className='flex items-center gap-2'>
															<Loader className='w-4 h-4 animate-spin' />
															<span className='text-sm text-gray-600'>
																AI Sifu is preparing your personalized greeting...
															</span>
														</div>
													</div>
												</div>
											)}

											{conversation.map((msg, index) => (
												<div
													key={index}
													className={`flex ${
														msg.type === 'user' ? 'justify-end' : 'justify-start'
													}`}
												>
													<div
														className={`max-w-[80%] rounded-lg p-3 ${
															msg.type === 'user'
																? 'bg-secondary-500 text-white'
																: msg.type === 'error'
																? 'bg-red-100 text-red-800 border border-red-200'
																: 'bg-gray-100'
														}`}
													>
														{msg.type === 'error' && (
															<div className='flex items-center gap-2 mb-2'>
																<AlertCircle className='w-4 h-4' />
																<span className='text-sm font-medium'>Error</span>
															</div>
														)}
														<div className='whitespace-pre-line'>{msg.text}</div>

														{msg.translation && (
															<p
																className={`text-sm mt-1 ${
																	msg.type === 'user'
																		? 'text-secondary-100'
																		: 'text-gray-500'
																}`}
															>
																{msg.translation}
															</p>
														)}

														{/* AI response metadata */}
														{msg.type === 'sifu' &&
															(msg.terms_used ||
																msg.manual_sections ||
																msg.classical_references) && (
																<div className='mt-3 pt-2 border-t border-gray-200 text-xs text-gray-500'>
																	{msg.terms_used && msg.terms_used.length > 0 && (
																		<div className='mb-1'>
																			<strong>Terms:</strong>{' '}
																			{Array.isArray(msg.terms_used)
																				? msg.terms_used
																						.map((term) =>
																							typeof term === 'string'
																								? term
																								: JSON.stringify(term)
																						)
																						.join(', ')
																				: String(msg.terms_used)}
																		</div>
																	)}
																	{msg.manual_sections &&
																		msg.manual_sections.length > 0 && (
																			<div className='mb-1'>
																				<strong>References:</strong>{' '}
																				{Array.isArray(msg.manual_sections)
																					? msg.manual_sections
																							.map((section) =>
																								typeof section === 'string'
																									? section
																									: JSON.stringify(section)
																							)
																							.join(', ')
																					: String(msg.manual_sections)}
																			</div>
																		)}
																	{msg.classical_references &&
																		msg.classical_references.length > 0 && (
																			<div className='mb-1'>
																				<strong>Classical Sources:</strong>{' '}
																				{Array.isArray(msg.classical_references)
																					? msg.classical_references
																							.map((ref) =>
																								typeof ref === 'string'
																									? ref
																									: JSON.stringify(ref)
																							)
																							.join(', ')
																					: String(msg.classical_references)}
																			</div>
																		)}
																	<div className='flex justify-between items-center'>
																		{msg.response_time_ms && (
																			<div className='text-gray-400'>
																				Response time: {msg.response_time_ms}ms
																			</div>
																		)}
																		{msg.cached && (
																			<div className='text-blue-500 text-xs flex items-center gap-1'>
																				<svg
																					className='w-3 h-3'
																					fill='currentColor'
																					viewBox='0 0 20 20'
																				>
																					<path
																						fillRule='evenodd'
																						d='M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z'
																						clipRule='evenodd'
																					/>
																				</svg>
																				Cached
																			</div>
																		)}
																	</div>
																</div>
															)}
													</div>
												</div>
											))}

											{/* Loading indicator */}
											{isLoading && (
												<div className='flex justify-start'>
													<div className='max-w-[80%] rounded-lg p-3 bg-gray-100'>
														<div className='flex items-center gap-2'>
															<Loader className='w-4 h-4 animate-spin' />
															<span className='text-sm text-gray-600'>
																{thinkingMessages[currentThinkingMessage]}
															</span>
														</div>
													</div>
												</div>
											)}
										</div>

										{/* Input form */}
										<form
											onSubmit={handleSubmit}
											className='p-2 border-t border-gray-200'
										>
											<div className='flex gap-2'>
												<input
													type='text'
													value={message}
													onChange={(e) => setMessage(e.target.value)}
													placeholder={
														usageInfo && checkQuestionAccess() 
															? 'Ask about the Jing Wu Method...' 
															: 'Subscribe to ask AI Sifu questions...'
													}
													disabled={isLoading}
													className='flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-500'
												/>
												<button
													type='submit'
													disabled={isLoading || !message.trim() || !checkQuestionAccess()}
													className='px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed'
												>
													{isLoading ? (
														<Loader className='w-5 h-5 animate-spin' />
													) : (
														<Send className='w-5 h-5' />
													)}
												</button>
											</div>
										</form>
									</>
								)}
							</>
						)}
					</motion.div>
				)}
			</AnimatePresence>

			{/* Subscription Prompt Modal */}
			<AnimatePresence>
				{showSubscriptionPrompt && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
						onClick={() => setShowSubscriptionPrompt(false)}
					>
						<motion.div
							initial={{ scale: 0.9, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.9, opacity: 0 }}
							className="bg-white rounded-lg max-w-md w-full p-6"
							onClick={(e) => e.stopPropagation()}
						>
							<div className="text-center">
								<div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-secondary-100 mb-4">
									<Crown className="h-6 w-6 text-secondary-600" />
								</div>
								<h3 className="text-lg font-medium text-gray-900 mb-2">
									AI Sifu Subscription Required
								</h3>
								
								{(usageInfo?.global_free_questions?.remaining || 0) === 0 ? (
									<p className="text-sm text-gray-500 mb-6">
										You've used all your free questions. Subscribe to AI Sifu for unlimited access to course-specific guidance.
									</p>
								) : (
									<p className="text-sm text-gray-500 mb-6">
										Subscribe to AI Sifu for unlimited questions and personalized guidance for this course.
									</p>
								)}
								
								<div className="bg-gray-50 rounded-lg p-4 mb-6">
									<div className="text-center">
										<div className="text-2xl font-bold text-secondary-600 mb-1">$10.00</div>
										<div className="text-sm text-gray-600 mb-2">per month, per course</div>
										<div className="text-sm text-gray-500">12 questions monthly</div>
									</div>
								</div>
								
								<div className="flex flex-col gap-3">
									<div className="grid grid-cols-2 gap-2">
										<button
											onClick={() => handleSubscriptionPurchase('stripe')}
											disabled={isPurchasing || !currentCourseId}
											className="flex items-center justify-center px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm"
										>
											{isPurchasing ? (
												<>
													<div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-1"></div>
													Processing...
												</>
											) : (
												<>
													<ShoppingCart className="w-4 h-4 mr-1" />
													Subscribe with Card
												</>
											)}
										</button>
										<button
											onClick={() => handleSubscriptionPurchase('paypal')}
											disabled={isPurchasing || !currentCourseId}
											className="flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm"
										>
											{isPurchasing ? (
												<>
													<div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-1"></div>
													Processing...
												</>
											) : (
												<>
													<div className='w-4 h-4 bg-white rounded mr-1 flex items-center justify-center'>
														<span className='text-blue-600 font-bold text-xs'>PP</span>
													</div>
													Subscribe with PayPal
												</>
											)}
										</button>
									</div>
									<button
										onClick={() => setShowSubscriptionPrompt(false)}
										className="w-full px-4 py-2 text-gray-500 hover:text-gray-700 transition-colors"
									>
										Maybe Later
									</button>
								</div>
								
								{!currentCourseId && (
									<p className="text-xs text-red-500 mt-2">
										Please visit a course page to subscribe to AI Sifu for that course.
									</p>
								)}
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Cancel Subscription Confirmation Dialog */}
			<ConfirmDialog
				isOpen={showCancelConfirm}
				title="Cancel AI Sifu Subscription"
				message="Are you sure you want to cancel your AI Sifu subscription? You will retain access until the end of your current billing period."
				confirmText="Cancel Subscription"
				cancelText="Keep Subscription"
				variant="warning"
				onConfirm={confirmCancelSubscription}
				onCancel={() => setShowCancelConfirm(false)}
			/>
		</>
	);
};

export default AiSifu;
