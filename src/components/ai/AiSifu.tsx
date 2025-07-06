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
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import aiSifuService, { AISifuUsage } from '../../services/aiSifuService';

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

		// Determine if user is new or returning based on usage
		const isNewUser =
			!usage.subscription.used && usage.courses.every((course) => !course.used);
		const totalQuestionsAsked =
			usage.subscription.used +
			usage.courses.reduce((sum, course) => sum + course.used, 0);

		let greeting = '';

		if (isNewUser) {
			// First-time user introduction
			greeting = `欢迎 ${userName}! Welcome to your AI Sifu experience!\n\nI am your personal martial arts guide, here to share the wisdom of the Jing Wu Method. Think of me as your digital shifu (师父), ready to answer your questions and guide your training journey.\n\n`;
		} else {
			// Returning user welcome
			greeting = `欢迎回来 ${userName}! Welcome back!\n\nIt's wonderful to see you continuing your martial arts journey. You've asked ${totalQuestionsAsked} questions so far - I'm honored to be part of your learning path.\n\n`;
		}

		// Add access information
		if (usage.is_admin) {
			greeting += `As an administrator, you have unlimited access to my knowledge. Ask me anything about the Jing Wu Method training.`;
		} else if (usage.subscription.active) {
			const remaining = usage.subscription.remaining;
			if (isNewUser) {
				greeting += `With your subscription, you have full access to ask me ${usage.subscription.limit} questions each month. You currently have ${remaining} questions available.`;
			} else {
				greeting += `Your subscription gives you ${remaining} questions remaining this month (${usage.subscription.used}/${usage.subscription.limit} used).`;
			}
			greeting += ` Feel free to ask about any aspect of the Jing Wu Method!`;
		} else if (usage.courses.length > 0) {
			const totalRemaining = usage.courses.reduce(
				(sum, course) => sum + course.remaining,
				0
			);
			if (totalRemaining > 0) {
				if (isNewUser) {
					greeting += `Through your enrolled courses, you have access to ask me questions about your course content and general martial arts wisdom.`;
				} else {
					greeting += `I can provide guidance specific to your courses or general martial arts wisdom. Feel free to ask me anything!`;
				}
			} else {
				greeting += `You've used all your course-based questions this month. Consider subscribing for unlimited access, or your questions will reset next month.`;
			}
		} else {
			greeting += `To unlock my guidance, you can enroll in a course or subscribe for unlimited access. I'm here to help you understand the deep principles of the Jing Wu Method!`;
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

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!message.trim() || isLoading) return;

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

			// Usage info updated on backend - no need to fetch again since we don't display it
		} catch (error: any) {
			console.error('AI Sifu error:', error);

			// Check if it's a usage limit error
			const usageLimitDetails = aiSifuService.getUsageLimitDetails(error);
			let errorMessage = aiSifuService.formatErrorMessage(error);

			if (usageLimitDetails) {
				errorMessage = usageLimitDetails.message || errorMessage;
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
						className={`fixed bottom-4 right-6 w-96 bg-white rounded-lg shadow-xl overflow-hidden border border-gray-200 ${
							isMinimized ? 'h-auto' : 'h-[580px] max-h-[calc(100vh-2rem)]'
						}`}
					>
						{/* Header */}
						<div className='bg-secondary-500 text-white p-4 flex items-center justify-between'>
							<div className='flex items-center gap-2'>
								<Bot className='w-6 h-6' />
								<div>
									<h3 className='font-medium'>AI Sifu</h3>
									{currentCourseId && (
										<div className='text-xs text-secondary-100'>
											<p>Course Context Mode</p>
											{usageInfo && (() => {
												const currentCourse = usageInfo.courses.find(c => c.course_id === currentCourseId);
												if (currentCourse) {
													return (
														<p className='text-xs opacity-80'>
															{currentCourse.remaining} / {currentCourse.limit} questions left
														</p>
													);
												}
												return null;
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
														AI Sifu is thinking...
													</span>
												</div>
											</div>
										</div>
									)}
								</div>

								{/* Input form */}
								<form
									onSubmit={handleSubmit}
									className='p-4 border-t border-gray-200'
								>
									<div className='flex gap-2'>
										<input
											type='text'
											value={message}
											onChange={(e) => setMessage(e.target.value)}
											placeholder='Ask about the Jing Wu Method...'
											disabled={isLoading}
											className='flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-500'
										/>
										<button
											type='submit'
											disabled={isLoading || !message.trim()}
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
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
};

export default AiSifu;
