import api from './api';

export interface AISifuResponse {
  response: string;
  terms_used?: string[];
  manual_sections?: string[];
  classical_references?: string[];
  cached: boolean;
  response_time_ms: number;
  cost_cents: number;
}

export interface AISifuUsage {
  period_start: string;
  subscription: {
    active: boolean;
    used: number;
    limit: number;
    remaining: number;
  };
  courses: Array<{
    course_id: number;
    course_title: string;
    used: number;
    limit: number;
    remaining: number;
  }>;
  total_cost_cents: number;
  is_admin: boolean;
}

export interface QuestionHistoryItem {
  question_text: string;
  response_cached: boolean;
  cost_cents: number;
  response_time_ms: number;
  course_context?: number;
  created_at: string;
  course_title?: string;
}

export interface AISifuAnalytics {
  overview: {
    total_questions: number;
    unique_users: number;
    cache_hit_rate: number;
    avg_response_time: number;
    total_cost_cents: number;
  };
  popular_questions: Array<{
    question_text: string;
    usage_count: number;
    avg_response_time: number;
    total_cost_cents: number;
  }>;
  cache_stats: {
    total_cached: number;
    total_cache_hits: number;
    avg_usage_per_question: number;
  };
  daily_costs: Array<{
    date: string;
    questions_count: number;
    daily_cost_cents: number;
    cached_count: number;
  }>;
}

class AISifuService {
  /**
   * Ask a question to AI Sifu
   */
  async askQuestion(question: string, courseId?: number): Promise<AISifuResponse> {
    try {
      const response = await api.post('/ai-sifu/ask', {
        question,
        course_id: courseId
      });
      return response.data;
    } catch (error) {
      console.error('Error asking AI Sifu:', error);
      throw error;
    }
  }

  /**
   * Get user's AI Sifu usage status
   */
  async getUserUsage(): Promise<AISifuUsage> {
    try {
      const response = await api.get('/ai-sifu/usage');
      return response.data;
    } catch (error) {
      console.error('Error getting AI Sifu usage:', error);
      throw error;
    }
  }

  /**
   * Get user's question history
   */
  async getQuestionHistory(limit: number = 20): Promise<QuestionHistoryItem[]> {
    try {
      const response = await api.get(`/ai-sifu/history?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error getting question history:', error);
      throw error;
    }
  }

  // ========================
  // ADMIN METHODS
  // ========================

  /**
   * Get AI Sifu analytics (admin only)
   */
  async getAnalytics(): Promise<AISifuAnalytics> {
    try {
      const response = await api.get('/admin/ai-sifu/analytics');
      return response.data;
    } catch (error) {
      console.error('Error getting AI Sifu analytics:', error);
      throw error;
    }
  }

  /**
   * Get popular questions (admin only)
   */
  async getPopularQuestions(limit: number = 20): Promise<Array<{
    question_text: string;
    usage_count: number;
    avg_response_time: number;
    total_cost_cents: number;
  }>> {
    try {
      const response = await api.get(`/admin/ai-sifu/popular-questions?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error getting popular questions:', error);
      throw error;
    }
  }

  /**
   * Clean expired cache entries (admin only)
   */
  async cleanCache(): Promise<{ message: string; deleted_entries: number }> {
    try {
      const response = await api.post('/admin/ai-sifu/clean-cache');
      return response.data;
    } catch (error) {
      console.error('Error cleaning cache:', error);
      throw error;
    }
  }

  /**
   * Get user usage details (admin only)
   */
  async getUserUsageAdmin(userId: number): Promise<{
    usage: AISifuUsage;
    recent_questions: QuestionHistoryItem[];
  }> {
    try {
      const response = await api.get(`/admin/ai-sifu/user-usage/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error getting user usage details:', error);
      throw error;
    }
  }

  /**
   * Format error messages for better user experience
   */
  formatErrorMessage(error: any): string {
    if (error.response?.data?.error) {
      return error.response.data.error;
    }
    
    if (error.response?.data?.message) {
      return error.response.data.message;
    }

    if (error.response?.status === 403) {
      return 'You have reached your question limit. Please check your subscription or course purchases.';
    }

    if (error.response?.status === 401) {
      return 'Please log in to use AI Sifu.';
    }

    return 'Something went wrong. Please try again later.';
  }

  /**
   * Check if error is related to usage limits
   */
  isUsageLimitError(error: any): boolean {
    return error.response?.status === 403 && error.response?.data?.reason;
  }

  /**
   * Get usage limit details from error
   */
  getUsageLimitDetails(error: any): {
    reason: string;
    limit?: number;
    used?: number;
    courseId?: number;
    message?: string;
  } | null {
    if (this.isUsageLimitError(error)) {
      return {
        reason: error.response.data.reason,
        limit: error.response.data.limit,
        used: error.response.data.used,
        courseId: error.response.data.courseId,
        message: error.response.data.message
      };
    }
    return null;
  }
}

const aiSifuService = new AISifuService();
export default aiSifuService;