import api from './api';

export interface Message {
	id: number;
	sender_id: number;
	recipient_id: number;
	conversation_id: number;
	text: string;
	is_read: boolean;
	sent_at: string;
	sender_name?: string;
	sender_avatar?: string;
	recipient_name?: string;
	recipient_avatar?: string;
	// Reply to a specific message
	reply_to_id?: number | null;
	reply_to_text?: string | null;
	reply_to_sender_id?: number | null;
	reply_to_sender_name?: string | null;
	// Admin flagged it as a request for personal feedback (the member sees an automated notice)
	/** Where it came from; null = typed in Messages (see the server's messaging-topics migration) */
	source?: 'welcome' | 'automated' | 'support' | 'qa' | 'feedback' | null;
	feedback_flagged_at?: string | null;
	feedback_flag_case?: 'free_period' | 'no_pass' | 'offer_qa' | 'quota_used' | null;
	feedback_flag_plan?: string | null;
	feedback_flag_renews_on?: string | null;
	feedback_flag_response?: 'used_qa' | 'declined' | null;
	feedback_flag_responded_at?: string | null;
	edited_at?: string | null;
	// One photo or file (private; the link expires after a few hours)
	attachment_id?: string | null;
	attachment_kind?: 'image' | 'file' | null;
	attachment_format?: string | null;
	attachment_name?: string | null;
	attachment_bytes?: number | null;
	attachment_url?: string | null;
}

export interface Conversation {
	id: number;
	user1_id: number;
	user2_id: number;
	created_at: string;
	updated_at: string;
	last_message?: Message;
	other_user?: {
		id: number;
		name: string;
		avatar: string;
	};
	unread_count?: number;
	/** Messages (direct), Feedback (practice questions, Q&A) or Support */
	folder?: MessageFolder;
}

export type MessageFolder = 'direct' | 'feedback' | 'support';

export interface MessageStats {
	total_messages: number;
	total_conversations: number;
	active_conversations: number;
	unread_messages: number;
}

export interface SearchableUser {
	id: number;
	name: string;
	username: string;
	avatar: string;
	location?: string;
	is_admin?: boolean;
}

class MessageService {
	/**
	 * Get user's conversations
	 */
	async getUserConversations(userId: number): Promise<Conversation[]> {
		try {
			const response = await api.get(`/users/${userId}/conversations`);
			return response.data;
		} catch (error) {
			console.error('Error fetching user conversations:', error);
			throw error;
		}
	}

	/**
	 * Get or create conversation between two users
	 */
	async getOrCreateConversation(user1Id: number, user2Id: number): Promise<{ conversation_id: number }> {
		try {
			const response = await api.post('/conversations', {
				user1_id: user1Id,
				user2_id: user2Id
			});
			return response.data;
		} catch (error) {
			console.error('Error getting/creating conversation:', error);
			throw error;
		}
	}

	/**
	 * Get conversation details
	 */
	async getConversation(conversationId: number): Promise<Conversation> {
		try {
			const response = await api.get(`/conversations/${conversationId}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching conversation:', error);
			throw error;
		}
	}

	/**
	 * Get messages in a conversation
	 */
	async getConversationMessages(
		conversationId: number, 
		limit: number = 50, 
		offset: number = 0,
		{ beforeId, afterId }: { beforeId?: number; afterId?: number } = {}
	): Promise<Message[]> {
		try {
			// The newest messages; before_id pages back, after_id gets only what's new
			const response = await api.get(`/conversations/${conversationId}/messages`, {
				params: { limit, offset, before_id: beforeId, after_id: afterId },
			});
			return response.data;
		} catch (error) {
			console.error('Error fetching conversation messages:', error);
			throw error;
		}
	}

	/**
	 * Send a new message
	 */
	async sendMessage(
		recipientId: number,
		text: string,
		replyToId?: number | null,
		attachment?: { id: string; kind: 'image' | 'file'; name: string } | null,
		folder: MessageFolder = 'direct'
	): Promise<Message> {
		try {
			const response = await api.post('/messages', {
				recipient_id: recipientId,
				text: text,
				...(folder !== 'direct' ? { folder } : {}),
				...(replyToId ? { reply_to_id: replyToId } : {}),
				...(attachment ? { attachment } : {}),
			});
			return response.data;
		} catch (error) {
			console.error('Error sending message:', error);
			throw error;
		}
	}

	/** Edit your own message */
	async editMessage(messageId: number, text: string): Promise<Message> {
		const response = await api.put(`/messages/${messageId}`, { text });
		return response.data;
	}

	/**
	 * Mark message as read
	 */
	async markMessageRead(messageId: number): Promise<Message> {
		try {
			const response = await api.put(`/messages/${messageId}/read`);
			return response.data;
		} catch (error) {
			console.error('Error marking message as read:', error);
			throw error;
		}
	}

	/**
	 * Mark all messages in conversation as read
	 */
	async markConversationRead(conversationId: number): Promise<any> {
		try {
			const response = await api.put(`/conversations/${conversationId}/read`);
			return response.data;
		} catch (error) {
			console.error('Error marking conversation as read:', error);
			throw error;
		}
	}

	/**
	 * Delete a message
	 */
	async deleteMessage(messageId: number): Promise<any> {
		try {
			const response = await api.delete(`/messages/${messageId}`);
			return response.data;
		} catch (error) {
			console.error('Error deleting message:', error);
			throw error;
		}
	}

	/**
	 * Delete a conversation for current user only
	 */
	async deleteConversationForMe(conversationId: number): Promise<any> {
		try {
			const response = await api.delete(`/conversations/${conversationId}/delete-for-me`);
			return response.data;
		} catch (error) {
			console.error('Error deleting conversation for user:', error);
			throw error;
		}
	}

	/**
	 * Delete a conversation for everyone (global)
	 */
	async deleteConversation(conversationId: number): Promise<any> {
		try {
			const response = await api.delete(`/conversations/${conversationId}`);
			return response.data;
		} catch (error) {
			console.error('Error deleting conversation:', error);
			throw error;
		}
	}

	/**
	 * Delete a message for current user only
	 */
	async deleteMessageForMe(messageId: number): Promise<any> {
		try {
			const response = await api.delete(`/messages/${messageId}/delete-for-me`);
			return response.data;
		} catch (error) {
			console.error('Error deleting message for user:', error);
			throw error;
		}
	}

	/**
	 * Restore a previously deleted message
	 */
	async restoreMessage(messageId: number): Promise<any> {
		try {
			const response = await api.post(`/messages/${messageId}/restore`);
			return response.data;
		} catch (error) {
			console.error('Error restoring message:', error);
			throw error;
		}
	}

	/**
	 * Get user's deleted messages
	 */
	async getUserDeletedMessages(userId: number, limit: number = 50): Promise<Message[]> {
		try {
			const response = await api.get(`/users/${userId}/messages/deleted?limit=${limit}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching deleted messages:', error);
			throw error;
		}
	}

	/**
	 * Get unread message count for user
	 */
	async getUnreadCount(userId: number): Promise<{ unread_count: number }> {
		try {
			const response = await api.get(`/users/${userId}/messages/unread-count`);
			return response.data;
		} catch (error) {
			console.error('Error fetching unread count:', error);
			throw error;
		}
	}

	/**
	 * Get recent messages for user
	 */
	async getRecentMessages(userId: number, limit: number = 10): Promise<Message[]> {
		try {
			const response = await api.get(`/users/${userId}/messages/recent?limit=${limit}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching recent messages:', error);
			throw error;
		}
	}

	/**
	 * Search messages
	 */
	async searchMessages(userId: number, searchTerm: string, limit: number = 20): Promise<Message[]> {
		try {
			const response = await api.get(
				`/users/${userId}/messages/search?q=${encodeURIComponent(searchTerm)}&limit=${limit}`
			);
			return response.data;
		} catch (error) {
			console.error('Error searching messages:', error);
			throw error;
		}
	}

	/**
	 * Get all conversations (admin only)
	 */
	async getAllConversations(): Promise<Conversation[]> {
		try {
			const response = await api.get('/admin/conversations');
			return response.data;
		} catch (error) {
			console.error('Error fetching all conversations:', error);
			throw error;
		}
	}


	/**
	 * Get message statistics (admin only)
	 */
	async getMessageStats(): Promise<MessageStats> {
		try {
			const response = await api.get('/admin/messages/stats');
			return response.data;
		} catch (error) {
			console.error('Error fetching message stats:', error);
			throw error;
		}
	}
}

const messageService = new MessageService();
export default messageService;