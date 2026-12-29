import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import messageService, {
	Message,
	Conversation,
	type MessageFolder,
} from '../services/messageService';
import { useAuth } from './AuthContext';

interface MessageContextType {
	conversations: Conversation[];
	unreadCount: number;
	loading: boolean;
	sendMessage: (
		recipientId: number,
		text: string,
		replyToId?: number | null,
		attachment?: { id: string; kind: 'image' | 'file'; name: string } | null,
		folder?: MessageFolder
	) => Promise<Message>;
	getConversation: (conversationId: number) => Promise<Message[]>;
	getOrCreateConversation: (
		user1Id: number,
		user2Id: number
	) => Promise<number>;
	markConversationRead: (conversationId: number) => Promise<void>;
	deleteConversation: (conversationId: number) => Promise<void>;
	deleteConversationForMe: (conversationId: number) => Promise<void>;
	deleteMessageForMe: (messageId: number) => Promise<void>;
	restoreMessage: (messageId: number) => Promise<void>;
	refreshUnreadCount: () => Promise<void>;
	refreshConversations: () => Promise<void>;
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

export const MessageProvider = ({
	children,
}: {
	children: React.ReactNode;
}) => {
	const [conversations, setConversations] = useState<Conversation[]>([]);
	const [unreadCount, setUnreadCount] = useState<number>(0);
	const [loading, setLoading] = useState<boolean>(false);
	const { user } = useAuth();
	const userIdRef = useRef<number | undefined>(user?.id);
	// Another person signing in gets the first-load spinner again
	const loadedOnceRef = useRef(false);
	
	// Update ref when user changes
	useEffect(() => {
		userIdRef.current = user?.id;
		loadedOnceRef.current = false;
	}, [user?.id]);

	// Fetch unread count for current user
	const refreshUnreadCount = useCallback(async () => {
		const userId = userIdRef.current;
		if (!userId) return;

		try {
			const response = await messageService.getUnreadCount(userId);
			setUnreadCount(response.unread_count);
		} catch (error) {
			console.error('Failed to fetch unread count:', error);
		}
	}, []);

	// Fetch user's conversations
	const refreshConversations = useCallback(async () => {
		const userId = userIdRef.current;
		if (!userId) return;

		try {
			// Spinner only for the first load; later refreshes (every 30 seconds,
			// after reading) happen quietly, so an open thread isn't rebuilt
			if (!loadedOnceRef.current) setLoading(true);
			const userConversations = await messageService.getUserConversations(
				userId
			);
			setConversations(userConversations);
			loadedOnceRef.current = true;
		} catch (error) {
			console.error('Failed to fetch conversations:', error);
		} finally {
			setLoading(false);
		}
	}, []);

	// Send a new message with optimistic updates
	const sendMessage = async (
		recipientId: number,
		text: string,
		replyToId?: number | null,
		attachment?: { id: string; kind: 'image' | 'file'; name: string } | null,
		folder: MessageFolder = 'direct'
	): Promise<Message> => {
		// One person can have a conversation in each folder
		const isTarget = (c: Conversation) => c.other_user?.id === recipientId && (c.folder ?? 'direct') === folder;
		// Optimistic update - immediately add message to UI
		// Placeholder until the server responds (no recipient_id / is_read yet)
		const optimisticMessage = {
			id: Date.now(), // Temporary ID
			conversation_id: 0, // Will be updated when server responds
			sender_id: user!.id,
			sender_name: user!.name,
			text,
			sent_at: new Date().toISOString(),
			message_status: 'sending',
		} as Message & { message_status: string };

		// Update conversations optimistically
		setConversations(prev => prev.map(c => {
			// Find conversation with this recipient
			if (isTarget(c)) {
				return { ...c, last_message: optimisticMessage };
			}
			return c;
		}));

		try {
			const message = await messageService.sendMessage(recipientId, text, replyToId, attachment, folder);
			
			// Update with real message from server
			setConversations(prev => prev.map(c => {
				if (isTarget(c)) {
					return { ...c, last_message: message };
				}
				return c;
			}));
			
			return message;
		} catch (error) {
			// Revert optimistic update on error  
			setConversations(prev => prev.map(c => {
				if (isTarget(c)) {
					return { ...c, last_message: c.last_message?.id === optimisticMessage.id ? undefined : c.last_message };
				}
				return c;
			}));
			console.error('Failed to send message:', error);
			throw error;
		}
	};

	// Get messages in a conversation
	const getConversation = useCallback(async (
		conversationId: number
	): Promise<Message[]> => {
		try {
			return await messageService.getConversationMessages(conversationId);
		} catch (error) {
			console.error('Failed to fetch conversation messages:', error);
			throw error;
		}
	}, []);

	// Get or create conversation between users
	const getOrCreateConversation = async (
		user1Id: number,
		user2Id: number
	): Promise<number> => {
		try {
			const response = await messageService.getOrCreateConversation(
				user1Id,
				user2Id
			);
			// Refresh conversations after creating/getting
			await refreshConversations();
			return response.conversation_id;
		} catch (error) {
			console.error('Failed to get/create conversation:', error);
			throw error;
		}
	};

	// Mark conversation as read
	const markConversationRead = async (
		conversationId: number
	): Promise<void> => {
		try {
			await messageService.markConversationRead(conversationId);
			
			// Update local state only to avoid any refresh-related loops
			setConversations(prev => prev.map(conv => 
				conv.id === conversationId 
					? { ...conv, unread_count: 0 }
					: conv
			));
			
			// Calculate and update unread count locally instead of calling API
			setUnreadCount(prev => {
				const currentConv = conversations.find(c => c.id === conversationId);
				return Math.max(0, prev - (currentConv?.unread_count || 0));
			});
		} catch (error) {
			console.error('Failed to mark conversation as read:', error);
			throw error;
		}
	};

	// Delete conversation for everyone
	const deleteConversation = async (conversationId: number): Promise<void> => {
		try {
			await messageService.deleteConversation(conversationId);
			// Refresh conversations and unread count after deletion
			await Promise.all([refreshConversations(), refreshUnreadCount()]);
		} catch (error) {
			console.error('Failed to delete conversation:', error);
			throw error;
		}
	};

	// Delete conversation for current user only
	const deleteConversationForMe = async (
		conversationId: number
	): Promise<void> => {
		try {
			await messageService.deleteConversationForMe(conversationId);
			// Refresh conversations and unread count after deletion
			await Promise.all([refreshConversations(), refreshUnreadCount()]);
		} catch (error) {
			console.error('Failed to delete conversation for user:', error);
			throw error;
		}
	};

	// Delete message for current user only
	const deleteMessageForMe = async (messageId: number): Promise<void> => {
		try {
			await messageService.deleteMessageForMe(messageId);
			// No need to refresh everything, just let parent component handle UI update
		} catch (error) {
			console.error('Failed to delete message for user:', error);
			throw error;
		}
	};

	// Restore deleted message
	const restoreMessage = async (messageId: number): Promise<void> => {
		try {
			await messageService.restoreMessage(messageId);
			// No need to refresh everything, just let parent component handle UI update
		} catch (error) {
			console.error('Failed to restore message:', error);
			throw error;
		}
	};


	// Load initial data when user changes
	useEffect(() => {
		if (user?.id) {
			refreshUnreadCount();
			refreshConversations();
		}
	}, [user?.id]);

	// New messages: check the unread count and conversation list every 30 seconds
	// while the tab is in view (the old live-update stream is switched off)
	useEffect(() => {
		if (!user?.id) return;
		const tick = () => {
			if (document.visibilityState !== 'visible') return;
			refreshUnreadCount();
			refreshConversations();
		};
		const timer = window.setInterval(tick, 30000);
		document.addEventListener('visibilitychange', tick);
		return () => {
			window.clearInterval(timer);
			document.removeEventListener('visibilitychange', tick);
		};
	}, [user?.id]);

	return (
		<MessageContext.Provider
			value={{
				conversations,
				unreadCount,
				loading,
				sendMessage,
				getConversation,
				getOrCreateConversation,
				markConversationRead,
				deleteConversation,
				deleteConversationForMe,
				deleteMessageForMe,
				restoreMessage,
				refreshUnreadCount,
				refreshConversations,
			}}
		>
			{children}
		</MessageContext.Provider>
	);
};

export const useMessages = () => {
	const context = useContext(MessageContext);
	if (context === undefined) {
		throw new Error('useMessages must be used within a MessageProvider');
	}
	return context;
};
