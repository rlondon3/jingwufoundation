// Student Notes Service - Frontend API calls for student notes
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface StudentNote {
  id: number;
  user_id: number;
  ai_conversation_id: number;
  course_id: number;
  title: string | null;
  note_text: string;
  created_at: string;
  updated_at: string;
  course_title?: string;
  question_text?: string;
  conversation_date?: string;
}

interface StudentNoteStats {
  total_notes: number;
  courses_with_notes: number;
  conversations_with_notes: number;
  recent_notes: number;
}

interface CreateNoteData {
  ai_conversation_id: number;
  course_id: number;
  title?: string;
  note_text: string;
}

interface UpdateNoteData {
  title?: string;
  note_text: string;
}

class StudentNotesService {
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

  // Create new student note
  async createNote(noteData: CreateNoteData): Promise<StudentNote> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/student-notes`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(noteData),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to create note: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating note:', error);
      throw error;
    }
  }

  // Get user's notes with pagination
  async getUserNotes(userId: number, limit: number = 20, offset: number = 0): Promise<StudentNote[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/notes?limit=${limit}&offset=${offset}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch notes: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching user notes:', error);
      throw error;
    }
  }

  // Get notes by course
  async getNotesByCourse(userId: number, courseId: number, limit: number = 20): Promise<StudentNote[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/notes/course/${courseId}?limit=${limit}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch course notes: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching course notes:', error);
      throw error;
    }
  }

  // Get single note by ID
  async getNote(noteId: number): Promise<StudentNote> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/student-notes/${noteId}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch note: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching note:', error);
      throw error;
    }
  }

  // Update existing note
  async updateNote(noteId: number, noteData: UpdateNoteData): Promise<StudentNote> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/student-notes/${noteId}`,
        {
          method: 'PUT',
          headers: this.getHeaders(),
          body: JSON.stringify(noteData),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to update note: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating note:', error);
      throw error;
    }
  }

  // Delete note
  async deleteNote(noteId: number): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/student-notes/${noteId}`,
        {
          method: 'DELETE',
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to delete note: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting note:', error);
      throw error;
    }
  }

  // Search user's notes
  async searchNotes(userId: number, searchTerm: string, limit: number = 20): Promise<StudentNote[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/notes/search?q=${encodeURIComponent(searchTerm)}&limit=${limit}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to search notes: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error searching notes:', error);
      throw error;
    }
  }

  // Get notes for specific AI conversation
  async getNotesByConversation(conversationId: number): Promise<StudentNote[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/ai-conversations/${conversationId}/notes`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch conversation notes: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching conversation notes:', error);
      throw error;
    }
  }

  // Get user's note statistics
  async getUserNotesStats(userId: number): Promise<StudentNoteStats> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${userId}/notes/stats`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch note stats: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching note stats:', error);
      throw error;
    }
  }
}

// Export singleton instance
const studentNotesService = new StudentNotesService();
export default studentNotesService;

// Export types for use in components
export type {
  StudentNote,
  StudentNoteStats,
  CreateNoteData,
  UpdateNoteData,
};