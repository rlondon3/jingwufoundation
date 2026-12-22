import type { ClassDocumentKind } from '../utils/classDocuments';
import type { BillingPeriod } from '../utils/classes';
import api from './api';

export interface ClassSession {
  id?: number;
  day_of_week: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  start_time: string;
  end_time: string;
}

export interface Class {
  id: number;
  class_name: string;
  description?: string;
  instructor_name: string;
  location: string;
  class_type: 'beginner' | 'intermediate' | 'advanced' | 'open_level';
  skill_focus: string;
  // Backwards compatibility - these may exist for old single-session classes
  day_of_week?: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  start_time?: string;
  end_time?: string;
  class_duration: number; // minutes (15-300)
  max_capacity: number; // 1-100
  price: number;
  /** What the price pays for; 'month' when not set */
  billing_period?: BillingPeriod;
  age_restrictions?: string;
  requires_membership: boolean;
  waitlist_enabled: boolean;
  is_published: boolean;
  video_embed_url?: string; // YouTube/Vimeo embed URL
  /** Formatted documents (HTML); admin list and single-class responses only */
  /** From the syllabus it links to (admin > Syllabus) */
  syllabus?: string | null;
  syllabus_updated_at?: string | null;
  syllabus_id?: number | null;
  syllabus_title?: string | null;
  grading_rubric?: string | null;
  grading_rubric_updated_at?: string | null;
  /** Public class list: whether there's a page to link to */
  has_syllabus?: boolean;
  has_grading_rubric?: boolean;
  created_at: string;
  updated_at: string;
  current_enrollment?: number;
  waitlist_count?: number;
  // New sessions support
  sessions?: ClassSession[];
}

export interface CreateClassData {
  class_name: string;
  description?: string;
  instructor_name: string;
  location: string;
  class_type: 'beginner' | 'intermediate' | 'advanced' | 'open_level';
  skill_focus: string;
  // Backwards compatibility for single session
  day_of_week?: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  start_time?: string;
  end_time?: string;
  class_duration: number;
  max_capacity: number;
  price: number;
  billing_period?: BillingPeriod;
  age_restrictions?: string;
  requires_membership?: boolean;
  waitlist_enabled?: boolean;
  is_published?: boolean;
  video_embed_url?: string; // YouTube/Vimeo embed URL
  // New sessions support
  sessions?: ClassSession[];
}

export interface ClassEnrollment {
  id: number;
  class_id: number;
  user_id: number;
  status: 'enrolled' | 'dropped' | 'transferred';
  enrolled_at: string;
  created_at: string;
  updated_at: string;
  user_name?: string;
  user_email?: string;
}

export interface ClassWaitlist {
  id: number;
  class_id: number;
  user_id: number;
  status: 'waiting' | 'promoted' | 'expired';
  joined_waitlist_at: string;
  created_at: string;
  updated_at: string;
  user_name?: string;
  user_email?: string;
}

export interface ClassStats {
  total_classes: number;
  published_classes: number;
  draft_classes: number;
  total_enrollments: number;
  average_enrollment: number;
  revenue: number;
}

class ClassService {
  // Get all published classes (public)
  async getPublishedClasses(): Promise<Class[]> {
    try {
      const response = await api.get('/classes');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching published classes:', error);
      console.error('Error details:', (error as any).response?.data || (error as any).message);
      // Return empty array if can't fetch classes
      return [];
    }
  }

  // Get single class by ID (public)
  async getClass(classId: number): Promise<Class> {
    try {
      const response = await api.get(`/classes/${classId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching class:', error);
      throw error;
    }
  }

  // Get user's enrolled classes (authenticated)
  async getUserClasses(userId: number): Promise<Class[]> {
    try {
      const response = await api.get(`/users/${userId}/classes`);
      return response.data || [];
    } catch (error) {
      console.error('Error fetching user classes:', error);
      console.error('Error details:', (error as any).response?.data || (error as any).message);
      // Return empty array if can't fetch classes
      return [];
    }
  }

  // Enroll in class (authenticated)
  async enrollInClass(classId: number): Promise<{ message: string }> {
    try {
      const response = await api.post(`/classes/${classId}/enroll`);
      return response.data;
    } catch (error) {
      console.error('Error enrolling in class:', error);
      throw error;
    }
  }

  // Drop from class (authenticated)
  async dropFromClass(classId: number): Promise<{ message: string }> {
    try {
      const response = await api.delete(`/classes/${classId}/enroll`);
      return response.data;
    } catch (error) {
      console.error('Error dropping from class:', error);
      throw error;
    }
  }

  // ===== ADMIN METHODS =====

  // Get all classes (admin)
  async getAllClasses(): Promise<Class[]> {
    try {
      const response = await api.get('/admin/classes');
      return response.data || [];
    } catch (error) {
      console.error('Error fetching all classes:', error);
      console.error('Error details:', (error as any).response?.data || (error as any).message);
      // Return empty array if can't fetch classes
      return [];
    }
  }

  // Create new class (admin)
  async createClass(classData: CreateClassData): Promise<Class> {
    try {
      const response = await api.post('/admin/classes', classData);
      return response.data.class;
    } catch (error) {
      console.error('Error creating class:', error);
      throw error;
    }
  }

  // Update class (admin)
  async updateClass(classId: number, updateData: Partial<CreateClassData>): Promise<Class> {
    try {
      const response = await api.put(`/admin/classes/${classId}`, updateData);
      return response.data.class;
    } catch (error) {
      console.error('Error updating class:', error);
      throw error;
    }
  }

  // Create or replace a class's syllabus or grading rubric (admin). The server cleans the HTML.
  async saveDocument(
    classId: number,
    kind: ClassDocumentKind,
    content: string
  ): Promise<{ id: number; content: string; updated_at: string }> {
    const response = await api.put(`/admin/classes/${classId}/${kind}`, { content });
    return response.data;
  }

  // Remove a class's syllabus or grading rubric (admin)
  async deleteDocument(classId: number, kind: ClassDocumentKind): Promise<void> {
    await api.delete(`/admin/classes/${classId}/${kind}`);
  }

  // Delete class (admin)
  async deleteClass(classId: number): Promise<{ message: string }> {
    try {
      const response = await api.delete(`/admin/classes/${classId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting class:', error);
      throw error;
    }
  }

  // Get class statistics (admin)
  async getClassStats(): Promise<ClassStats> {
    try {
      const response = await api.get('/admin/classes/stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching class stats:', error);
      throw error;
    }
  }

  // Get upcoming classes (admin)
  async getUpcomingClasses(limit: number = 10): Promise<Class[]> {
    try {
      const response = await api.get(`/admin/classes/upcoming?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching upcoming classes:', error);
      throw error;
    }
  }

  // Get class enrollments (admin)
  async getClassEnrollments(classId: number): Promise<ClassEnrollment[]> {
    try {
      const response = await api.get(`/admin/classes/${classId}/enrollments`);
      return response.data;
    } catch (error) {
      console.error('Error fetching class enrollments:', error);
      throw error;
    }
  }

  // Update class status (admin)
  async updateClassStatus(classId: number, status: 'draft' | 'published' | 'cancelled' | 'completed'): Promise<Class> {
    try {
      const response = await api.put(`/admin/classes/${classId}/status`, { status });
      return response.data.class;
    } catch (error) {
      console.error('Error updating class status:', error);
      throw error;
    }
  }

  // Admin enroll user in class
  async adminEnrollUser(classId: number, userId: number): Promise<{ message: string }> {
    try {
      const response = await api.post(`/admin/classes/${classId}/enroll`, { userId });
      return response.data;
    } catch (error) {
      console.error('Error enrolling user in class:', error);
      throw error;
    }
  }

  // Admin enroll student manually (for offline students)
  async adminEnrollStudent(classId: number, studentData: { name: string; email: string; phone?: string; notes?: string }): Promise<{ message: string }> {
    try {
      const response = await api.post(`/admin/classes/${classId}/enroll/manual`, studentData);
      return response.data;
    } catch (error) {
      console.error('Error enrolling student in class:', error);
      throw error;
    }
  }

  // Admin remove user from class
  async adminRemoveUser(classId: number, userId: number): Promise<{ message: string }> {
    try {
      const response = await api.delete(`/admin/classes/${classId}/enroll/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error removing user from class:', error);
      throw error;
    }
  }

  // Register interest in a class (public)
  async registerInterest(classId: number, data: { name: string; email: string; phone?: string }): Promise<{ message: string }> {
    try {
      const response = await api.post(`/classes/${classId}/interest`, data);
      return response.data;
    } catch (error) {
      console.error('Error registering interest:', error);
      throw error;
    }
  }
}

const classService = new ClassService();
export default classService;