import React, { useState, useEffect, useCallback } from 'react';
import { useMessages } from '../contexts/MessageContext';
import { useAuth } from '../contexts/AuthContext';
import {
	Search,
	Send,
	ArrowLeft,
	User,
	Trash2,
	ChevronUp,
	ChevronDown,
} from 'lucide-react';
import { Message, Conversation } from '../services/messageService';
import Alert from '../components/ui/Alert';

const MessagesPage = () => {
	const {
		conversations,
		loading,
		getConversation,
		sendMessage,
		markConversationRead,
		deleteConversationForMe,
		deleteConversation,
		refreshConversations,
	} = useMessages();
	const { user } = useAuth();
	const [selectedConversation, setSelectedConversation] =
		useState<Conversation | null>(null);
	const [messages, setMessages] = useState<Message[]>([]);
	const [messageText, setMessageText] = useState('');
	const [loadingMessages, setLoadingMessages] = useState(false);
	const [searchQuery, setSearchQuery] = useState('');
	const [showHideAlert, setShowHideAlert] = useState(false);
	const [showDeleteAlert, setShowDeleteAlert] = useState(false);
	const [showErrorAlert, setShowErrorAlert] = useState(false);
	const [errorMessage, setErrorMessage] = useState('');
	const [showDeleteNavbar, setShowDeleteNavbar] = useState(false);
	const messagesEndRef = React.useRef<HTMLDivElement>(null);

	// Check if message is a support message (contains support message formatting)
	const isSupportMessage = (text: string) => {
		return text.includes('**Support Request**') || text.includes('**Category:**');
	};

	// Format message text to handle basic markdown-style formatting used in support messages
	const formatMessageText = (text: string) => {
		// Convert **bold** to <strong> tags
		const boldFormatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
		return boldFormatted;
	};

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	};

	const loadMessages = useCallback(
		async (conversationId: number) => {
			try {
				setLoadingMessages(true);
				const conversationMessages = await getConversation(conversationId);
				setMessages(conversationMessages);
			} catch (error) {
				console.error('Failed to load messages:', error);
			} finally {
				setLoadingMessages(false);
			}
		},
		[getConversation]
	);

	// Load messages when conversation is selected
	useEffect(() => {
		if (selectedConversation) {
			loadMessages(selectedConversation.id);
			// Mark conversation as read
			markConversationRead(selectedConversation.id);
		}
	}, [selectedConversation, loadMessages, markConversationRead]);

	// Auto-scroll to bottom when messages change
	useEffect(() => {
		scrollToBottom();
	}, [messages]);

	const handleSendMessage = async () => {
		if (!messageText.trim()) return;

		if (!selectedConversation?.other_user) {
			setErrorMessage(
				"Please select a conversation first, or visit a user's profile from the Community page to start a new conversation."
			);
			setShowErrorAlert(true);
			return;
		}

		try {
			const newMessage = await sendMessage(
				selectedConversation.other_user.id,
				messageText.trim()
			);
			setMessages((prev) => [...prev, newMessage]);
			setMessageText('');
		} catch (error) {
			console.error('Failed to send message:', error);
			setErrorMessage('Failed to send message. Please try again.');
			setShowErrorAlert(true);
		}
	};

	const confirmHideConversation = async () => {
		if (!selectedConversation) return;

		try {
			await deleteConversationForMe(selectedConversation.id);
			// Force refresh to ensure UI updates immediately
			await refreshConversations();
			setSelectedConversation(null);
			setMessages([]);
			setShowHideAlert(false);
		} catch (error: any) {
			console.error('Failed to hide conversation:', error);
			console.error('Error details:', error.response?.data || error.message);
			setErrorMessage(
				`Failed to hide conversation: ${
					error.response?.data?.error || error.message || 'Unknown error'
				}`
			);
			setShowErrorAlert(true);
			setShowHideAlert(false);
		}
	};

	const confirmDeleteConversation = async () => {
		if (!selectedConversation) return;

		try {
			await deleteConversation(selectedConversation.id);
			// Force refresh to ensure UI updates immediately
			await refreshConversations();
			setSelectedConversation(null);
			setMessages([]);
			setShowDeleteAlert(false);
		} catch (error) {
			console.error('Failed to delete conversation:', error);
			const errorMsg = error instanceof Error ? error.message : 'Unknown error';
			const apiError = (error as any)?.response?.data?.error;
			console.error(
				'Error details:',
				(error as any)?.response?.data || errorMsg
			);
			setErrorMessage(
				`Failed to delete conversation permanently: ${apiError || errorMsg}`
			);
			setShowErrorAlert(true);
			setShowDeleteAlert(false);
		}
	};

	const handleKeyPress = (e: React.KeyboardEvent) => {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			handleSendMessage();
		}
	};

	const formatTime = (timestamp: string) => {
		const date = new Date(timestamp);
		const now = new Date();
		const diff = now.getTime() - date.getTime();
		const days = Math.floor(diff / (1000 * 60 * 60 * 24));

		if (days === 0) {
			return date.toLocaleTimeString([], {
				hour: '2-digit',
				minute: '2-digit',
			});
		} else if (days === 1) {
			return 'Yesterday';
		} else if (days < 7) {
			return date.toLocaleDateString([], { weekday: 'short' });
		} else {
			return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
		}
	};

	const filteredConversations = conversations.filter((conv) =>
		conv.other_user?.name.toLowerCase().includes(searchQuery.toLowerCase())
	);

	if (loading) {
		return (
			<div className='h-screen flex items-center justify-center'>
				<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600'></div>
			</div>
		);
	}

	return (
		<div className='h-screen flex bg-gray-50 overflow-hidden'>
			{/* Conversations List */}
			<div
				className={`${
					selectedConversation ? 'hidden md:flex' : 'flex'
				} w-full md:w-80 flex-col bg-white border-r border-gray-200`}
			>
				{/* Header */}
				<div className='p-4 border-b border-gray-200'>
					<h1 className='text-xl font-semibold text-gray-900 mb-4'>Messages</h1>

					{/* Search */}
					<div className='relative'>
						<Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
						<input
							type='text'
							placeholder='Search conversations...'
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
						/>
					</div>
				</div>

				{/* Conversations */}
				<div className='flex-1 overflow-y-auto'>
					{filteredConversations.length === 0 ? (
						<div className='flex flex-col items-center justify-center h-full text-gray-500'>
							<User className='w-12 h-12 mb-4' />
							<p className='text-center px-4'>
								{searchQuery
									? 'No conversations found'
									: 'No conversations yet'}
							</p>
							{!searchQuery && (
								<p className='text-sm text-center px-4 mt-2'>
									Start a conversation from the Community page
								</p>
							)}
						</div>
					) : (
						filteredConversations.map((conversation) => (
							<div
								key={conversation.id}
								onClick={() => setSelectedConversation(conversation)}
								className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
									selectedConversation?.id === conversation.id
										? 'bg-blue-50 border-blue-200'
										: ''
								}`}
							>
								<div className='flex items-center space-x-3'>
									{conversation.other_user?.avatar ? (
										<img
											src={conversation.other_user.avatar}
											alt={conversation.other_user?.name}
											className='w-12 h-12 rounded-full object-cover'
											onError={(e) => {
												e.currentTarget.style.display = 'none';
												const fallback = e.currentTarget.nextElementSibling as HTMLElement;
												if (fallback) fallback.style.display = 'flex';
											}}
										/>
									) : null}
									<div 
										className='w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center'
										style={{ display: conversation.other_user?.avatar ? 'none' : 'flex' }}
									>
										<User className='w-6 h-6 text-gray-600' />
									</div>
									<div className='flex-1 min-w-0'>
										<div className='flex items-center justify-between'>
											<h3 className='text-sm font-medium text-gray-900 truncate'>
												{conversation.other_user?.name}
											</h3>
											<span className='text-xs text-gray-500'>
												{conversation.last_message
													? formatTime(conversation.last_message.sent_at)
													: ''}
											</span>
										</div>
										<p className='text-sm text-gray-600 truncate mt-1'>
											{conversation.last_message?.text || 'No messages yet'}
										</p>
									</div>
									{conversation.unread_count &&
										conversation.unread_count > 0 && (
											<div className='bg-primary-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center'>
												{conversation.unread_count}
											</div>
										)}
								</div>
							</div>
						))
					)}
				</div>
			</div>

			{/* Chat Window */}
			<div
				className={`${
					selectedConversation ? 'flex' : 'hidden md:flex'
				} flex-1 flex-col`}
			>
				{selectedConversation ? (
					<>
						{/* Chat Header */}
						<div className='bg-white border-b border-gray-200 p-4 flex items-center justify-between'>
							<div className='flex items-center space-x-3'>
								<button
									onClick={() => setSelectedConversation(null)}
									className='md:hidden p-2 hover:bg-gray-100 rounded-lg'
								>
									<ArrowLeft className='w-5 h-5' />
								</button>
								{selectedConversation.other_user?.avatar ? (
									<img
										src={selectedConversation.other_user.avatar}
										alt={selectedConversation.other_user?.name}
										className='w-10 h-10 rounded-full object-cover'
										onError={(e) => {
											e.currentTarget.style.display = 'none';
											const fallback = e.currentTarget.nextElementSibling as HTMLElement;
											if (fallback) fallback.style.display = 'flex';
										}}
									/>
								) : null}
								<div 
									className='w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center'
									style={{ display: selectedConversation.other_user?.avatar ? 'none' : 'flex' }}
								>
									<User className='w-6 h-6 text-gray-600' />
								</div>
								<div>
									<h2 className='font-medium text-gray-900'>
										{selectedConversation.other_user?.name}
									</h2>
								</div>
							</div>
						</div>

						{/* Collapsible Delete Navbar */}
						<div className='bg-gray-100 border-b border-gray-200'>
							<button
								onClick={() => setShowDeleteNavbar(!showDeleteNavbar)}
								className='w-full px-4 py-2 flex items-center justify-between text-sm text-gray-700 hover:bg-gray-50 transition-colors'
							>
								<span>Message Actions</span>
								{showDeleteNavbar ? (
									<ChevronUp className='w-4 h-4' />
								) : (
									<ChevronDown className='w-4 h-4' />
								)}
							</button>

							{showDeleteNavbar && (
								<div className='px-4 pb-3 border-t border-gray-200 bg-white'>
									<div className='space-y-3'>
										<div className='flex items-center space-x-4 text-sm'>
											<button
												onClick={() => {
													setShowHideAlert(true);
													setShowDeleteNavbar(false);
												}}
												className='flex items-center space-x-2 px-3 py-2 text-yellow-700 hover:text-yellow-800 rounded-lg transition-colors'
											>
												<Trash2 className='w-4 h-4' />
												<span>Hide Conversation</span>
											</button>
											<div className='text-gray-500 text-xs'>
												Hide from your view only
											</div>
										</div>
										{user?.isAdmin && (
											<div className='flex items-center space-x-4 text-sm'>
												<button
													onClick={() => {
														setShowDeleteAlert(true);
														setShowDeleteNavbar(false);
													}}
													className='flex items-center space-x-2 px-3 py-2 text-red-700 hover:text-red-800 rounded-lg transition-colors border border-red-300'
												>
													<Trash2 className='w-4 h-4' />
													<span>Delete Permanently</span>
												</button>
												<div className='text-gray-500 text-xs'>
													Delete for everyone (Admin only)
												</div>
											</div>
										)}
									</div>
								</div>
							)}
						</div>

						{/* Messages */}
						<div className='flex-1 overflow-y-auto p-4 space-y-4 min-h-0 max-h-[calc(100vh-200px)] sm:max-h-[calc(100vh-250px)] md:max-h-[calc(100vh-300px)]'>
							{loadingMessages ? (
								<div className='flex items-center justify-center h-full'>
									<div className='animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600'></div>
								</div>
							) : messages.length === 0 ? (
								<div className='flex items-center justify-center h-full text-gray-500'>
									<p>No messages in this conversation yet</p>
								</div>
							) : (
								messages.map((message) => (
									<div
										key={message.id}
										className={`flex flex-col ${
											message.sender_id === user?.id
												? 'items-end'
												: 'items-start'
										}`}
									>
										<div className='mb-1'>
											<p className='text-xs text-gray-500 px-1'>
												{message.sender_id === user?.id
													? 'You'
													: message.sender_name ||
													  selectedConversation?.other_user?.name}
											</p>
										</div>
										<div
											className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
												message.sender_id === user?.id
													? 'bg-primary-600 text-white'
													: 'bg-gray-200 text-gray-900'
											}`}
										>
											{isSupportMessage(message.text) ? (
												<div 
													className='text-sm whitespace-pre-wrap'
													dangerouslySetInnerHTML={{ __html: formatMessageText(message.text) }}
												/>
											) : (
												<p className='text-sm'>{message.text}</p>
											)}
											<p
												className={`text-xs mt-1 ${
													message.sender_id === user?.id
														? 'text-blue-100'
														: 'text-gray-500'
												}`}
											>
												{formatTime(message.sent_at)}
											</p>
										</div>
									</div>
								))
							)}
							<div ref={messagesEndRef} />
						</div>

						{/* Message Input */}
						<div className='bg-white border-t border-gray-200 p-4 pb-32 flex-shrink-0'>
							<div className='flex items-end space-x-2'>
								<div className='flex-1'>
									<textarea
										value={messageText}
										onChange={(e) => setMessageText(e.target.value)}
										onKeyDown={handleKeyPress}
										placeholder='Type a message...'
										rows={1}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none'
										style={{ minHeight: '40px', maxHeight: '120px' }}
									/>
								</div>
								<button
									onClick={handleSendMessage}
									disabled={!messageText.trim()}
									className='btn-primary p-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
								>
									<Send className='w-5 h-5' />
								</button>
							</div>
						</div>
					</>
				) : (
					<div className='flex-1 flex flex-col min-h-0'>
						<div className='flex-1 flex items-center justify-center min-h-0 bg-gray-50'>
							<div className='text-center'>
								<User className='w-16 h-16 text-gray-400 mx-auto mb-4' />
								<h3 className='text-lg font-medium text-gray-900 mb-2'>
									Select a conversation
								</h3>
								<p className='text-gray-500'>
									Choose a conversation from the sidebar to start messaging
								</p>
							</div>
						</div>

						{/* Always available message input */}
						<div className='bg-white border-t border-gray-200 p-4 pb-32 flex-shrink-0'>
							<div className='flex items-end space-x-2'>
								<div className='flex-1'>
									<textarea
										value={messageText}
										onChange={(e) => setMessageText(e.target.value)}
										onKeyDown={handleKeyPress}
										placeholder='Start a new conversation...'
										rows={1}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none'
										style={{ minHeight: '40px', maxHeight: '120px' }}
									/>
								</div>
								<button
									onClick={handleSendMessage}
									disabled={!messageText.trim()}
									className='btn-primary p-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
								>
									<Send className='w-5 h-5' />
								</button>
							</div>
							<p className='text-xs text-gray-500 mt-2'>
								To start a new conversation, first visit a user's profile from
								the Community page
							</p>
						</div>
					</div>
				)}
			</div>

			{/* Error Alert */}
			{showErrorAlert && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='max-w-md mx-4'>
						<Alert
							type='error'
							title='Error'
							message={errorMessage}
							actions={
								<button
									onClick={() => setShowErrorAlert(false)}
									className='px-4 py-2 btn-primary rounded-lg transition-colors'
								>
									OK
								</button>
							}
							onClose={() => setShowErrorAlert(false)}
						/>
					</div>
				</div>
			)}

			{/* Hide Conversation Alert */}
			{showHideAlert && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='max-w-md mx-4'>
						<Alert
							type='warning'
							title='Hide Conversation'
							message={`This will hide the conversation with ${selectedConversation?.other_user?.name} from your view only. The other user will still see the conversation.`}
							actions={
								<div className='flex space-x-3'>
									<button
										onClick={confirmHideConversation}
										className='px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors'
									>
										Hide for Me
									</button>
									<button
										onClick={() => setShowHideAlert(false)}
										className='px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors'
									>
										Cancel
									</button>
								</div>
							}
							onClose={() => setShowHideAlert(false)}
						/>
					</div>
				</div>
			)}

			{/* Delete Permanently Alert */}
			{showDeleteAlert && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='max-w-md mx-4'>
						<Alert
							type='error'
							title='Delete Conversation Permanently'
							message={`This will permanently delete the conversation with ${selectedConversation?.other_user?.name} for EVERYONE. This action cannot be undone.`}
							actions={
								<div className='flex space-x-3'>
									<button
										onClick={confirmDeleteConversation}
										className='px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors'
									>
										Delete Permanently
									</button>
									<button
										onClick={() => setShowDeleteAlert(false)}
										className='px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors'
									>
										Cancel
									</button>
								</div>
							}
							onClose={() => setShowDeleteAlert(false)}
						/>
					</div>
				</div>
			)}
		</div>
	);
};

export default MessagesPage;
