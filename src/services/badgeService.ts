// Badge Service - Frontend API calls for badge notifications
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface SifuNotesBadgeCount {
  unread_conversations: number;
  unread_notes: number;
  total_unread: number;
}

class BadgeService {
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

  // Get unread count for Sifu's Notes badge
  async getSifuNotesUnreadCount(userId: number): Promise<SifuNotesBadgeCount> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/sifu-notes/unread-count`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch Sifu Notes unread count: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching Sifu Notes unread count:', error);
      throw error;
    }
  }

  // Mark conversations as viewed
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

  // Mark notes as read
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
const badgeService = new BadgeService();
export default badgeService;

// Export types for use in components
export type {
  SifuNotesBadgeCount,
};