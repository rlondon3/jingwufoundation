// AI Sifu History Service - Frontend API calls for conversation history
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface ConversationHistory {
  id: number;
  question_text: string;
  response_text: string;
  course_context: number | null;
  course_title: string | null;
  course_thumbnail: string | null;
  cost_cents: number;
  response_time_ms: number;
  cached_response: boolean;
  session_id: string | null;
  created_at: string;
}

interface ConversationStats {
  total_conversations: number;
  courses_discussed: number;
  total_cost_cents: number;
  avg_response_time: number;
  cached_responses: number;
  recent_conversations: number;
}

interface ConversationToSave {
  user_id: number;
  question_text: string;
  response_text: string;
  course_context?: number | null;
  cost_cents?: number;
  response_time_ms?: number;
  cached_response?: boolean;
  session_id?: string | null;
}

class AiSifuHistoryService {
  private getAuthToken(): string {
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No authentication token found');
    }
    return token;
  }

  private getHeaders() {
    return {
      'Authorization': `Bearer ${this.getAuthToken()}`,
      'Content-Type': 'application/json',
    };
  }

  // Get user's conversation history with pagination
  async getUserConversations(userId: number, limit: number = 20, offset: number = 0): Promise<ConversationHistory[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/ai-conversations?limit=${limit}&offset=${offset}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch conversations: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching user conversations:', error);
      throw error;
    }
  }

  // Search user's conversation history
  async searchUserConversations(userId: number, searchTerm: string, limit: number = 20): Promise<ConversationHistory[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/ai-conversations/search?q=${encodeURIComponent(searchTerm)}&limit=${limit}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to search conversations: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error searching conversations:', error);
      throw error;
    }
  }

  // Get conversations by course
  async getConversationsByCourse(userId: number, courseId: number, limit: number = 20): Promise<ConversationHistory[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/ai-conversations/course/${courseId}?limit=${limit}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch course conversations: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching course conversations:', error);
      throw error;
    }
  }

  // Get single conversation by ID
  async getConversation(conversationId: number): Promise<ConversationHistory> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/ai-conversations/${conversationId}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch conversation: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching conversation:', error);
      throw error;
    }
  }

  // Delete conversation
  async deleteConversation(conversationId: number): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/ai-conversations/${conversationId}`,
        {
          method: 'DELETE',
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to delete conversation: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting conversation:', error);
      throw error;
    }
  }

  // Get user's conversation statistics
  async getUserConversationStats(userId: number): Promise<ConversationStats> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/ai-conversations/stats`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch conversation stats: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching conversation stats:', error);
      throw error;
    }
  }

  // Save new conversation (used internally by AI Sifu)
  async saveConversation(conversationData: ConversationToSave): Promise<ConversationHistory> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/ai-conversations`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(conversationData),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to save conversation: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error saving conversation:', error);
      throw error;
    }
  }

  // Admin-only methods
  
  // Get all conversations (admin view)
  async getAllConversations(limit: number = 50, offset: number = 0): Promise<ConversationHistory[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/ai-conversations?limit=${limit}&offset=${offset}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch all conversations: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching all conversations:', error);
      throw error;
    }
  }

  // Get conversation analytics (admin)
  async getConversationAnalytics(): Promise<any> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/ai-conversations/analytics`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch conversation analytics: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching conversation analytics:', error);
      throw error;
    }
  }

  // Get most active users (admin)
  async getMostActiveUsers(limit: number = 10): Promise<any[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/ai-conversations/active-users?limit=${limit}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch most active users: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching most active users:', error);
      throw error;
    }
  }

  // Clean old conversations (admin)
  async cleanOldConversations(daysOld: number = 365): Promise<{ deleted_count: number }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/ai-conversations/cleanup`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify({ days_old: daysOld }),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to clean old conversations: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error cleaning old conversations:', error);
      throw error;
    }
  }

  // Badge-related methods

  // Mark conversations as viewed (for badge system)
  async markConversationsAsViewed(userId: number, conversationIds?: number[]): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/sifu-notes/mark-conversations-viewed`,
        {
          method: 'PUT',
          headers: this.getHeaders(),
          body: JSON.stringify(
            conversationIds ? { conversation_ids: conversationIds } : {}
          ),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to mark conversations as viewed: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking conversations as viewed:', error);
      throw error;
    }
  }

  // Mark notes as read (for badge system)
  async markNotesAsRead(userId: number, noteIds?: number[]): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/sifu-notes/mark-notes-read`,
        {
          method: 'PUT',
          headers: this.getHeaders(),
          body: JSON.stringify(
            noteIds ? { note_ids: noteIds } : {}
          ),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to mark notes as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking notes as read:', error);
      throw error;
    }
  }
}

// Export singleton instance
const aiSifuHistoryService = new AiSifuHistoryService();
export default aiSifuHistoryService;

// Export types for use in components
export type {
  ConversationHistory,
  ConversationStats,
  ConversationToSave,
};