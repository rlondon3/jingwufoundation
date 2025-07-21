import api from './api';

export interface Review {
  id: number;
  user_id: number;
  course_id: number;
  rating: number;
  review_text?: string;
  is_verified: boolean;
  is_published: boolean;
  helpful_count: number;
  created_at: string;
  updated_at: string;
  user_name?: string;
  user_avatar?: string;
  is_guided_feedback?: boolean;
  triggered_at_percentage?: number;
  feedback_completed_at?: string;
  guided_feedback_responses?: {
    id: number;
    question_id: number;
    user_id: number;
    response_text?: string;
    response_boolean?: boolean;
    question_text: string;
    question_type: string;
    created_at: string;
  }[];
}

export interface RatingSummary {
  total_reviews: number;
  average_rating: number;
  five_star: number;
  four_star: number;
  three_star: number;
  two_star: number;
  one_star: number;
}

export interface CourseRequest {
  id: number;
  user_id: number;
  requested_course_title: string;
  request_description?: string;
  request_priority: number;
  request_status: 'pending' | 'approved' | 'rejected' | 'completed';
  created_at: string;
  updated_at: string;
  reviewed_at?: string;
  reviewed_by?: number;
  admin_notes?: string;
  user_name?: string;
  user_email?: string;
  reviewed_by_name?: string;
}

class RatingService {
  // ========================
  // PUBLIC METHODS
  // ========================

  /**
   * Get all reviews for a course
   */
  async getCourseReviews(courseId: number): Promise<Review[]> {
    try {
      const response = await api.get(`/courses/${courseId}/reviews`);
      return response.data;
    } catch (error) {
      console.error('Error fetching course reviews:', error);
      throw error;
    }
  }

  /**
   * Get course rating summary
   */
  async getCourseRatingSummary(courseId: number): Promise<RatingSummary> {
    try {
      const response = await api.get(`/courses/${courseId}/rating-summary`);
      return response.data;
    } catch (error) {
      console.error('Error fetching course rating summary:', error);
      throw error;
    }
  }

  /**
   * Get most requested courses
   */
  async getMostRequestedCourses(limit: number = 10): Promise<any[]> {
    try {
      const response = await api.get(`/course-requests/popular?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching most requested courses:', error);
      throw error;
    }
  }

  // ========================
  // USER METHODS
  // ========================

  /**
   * Get user's reviews
   */
  async getUserReviews(userId: number): Promise<Review[]> {
    try {
      const response = await api.get(`/users/${userId}/reviews`);
      return response.data;
    } catch (error) {
      console.error('Error fetching user reviews:', error);
      throw error;
    }
  }

  /**
   * Get user's specific review for a course
   */
  async getUserCourseReview(userId: number, courseId: number): Promise<Review | null> {
    try {
      const response = await api.get(`/users/${userId}/courses/${courseId}/review`);
      return response.data;
    } catch (error) {
      console.error('Error fetching user course review:', error);
      throw error;
    }
  }

  /**
   * Create new review
   */
  async createReview(review: {
    course_id: number;
    rating: number;
    review_text?: string;
    is_verified?: boolean;
    is_published?: boolean;
  }): Promise<Review> {
    try {
      const response = await api.post('/reviews', review);
      return response.data;
    } catch (error) {
      console.error('Error creating review:', error);
      throw error;
    }
  }

  /**
   * Update existing review
   */
  async updateReview(reviewId: number, review: {
    rating: number;
    review_text?: string;
    is_published?: boolean;
  }): Promise<Review> {
    try {
      const response = await api.put(`/reviews/${reviewId}`, review);
      return response.data;
    } catch (error) {
      console.error('Error updating review:', error);
      throw error;
    }
  }

  /**
   * Delete review
   */
  async deleteReview(reviewId: number): Promise<void> {
    try {
      await api.delete(`/reviews/${reviewId}`);
    } catch (error) {
      console.error('Error deleting review:', error);
      throw error;
    }
  }

  /**
   * Mark review as helpful
   */
  async markReviewHelpful(reviewId: number): Promise<Review> {
    try {
      const response = await api.post(`/reviews/${reviewId}/helpful`);
      return response.data;
    } catch (error) {
      console.error('Error marking review as helpful:', error);
      throw error;
    }
  }

  // ========================
  // COURSE REQUEST METHODS
  // ========================

  /**
   * Get user's course requests
   */
  async getUserCourseRequests(userId: number): Promise<CourseRequest[]> {
    try {
      const response = await api.get(`/users/${userId}/course-requests`);
      return response.data;
    } catch (error) {
      console.error('Error fetching user course requests:', error);
      throw error;
    }
  }

  /**
   * Create new course request
   */
  async createCourseRequest(request: {
    requested_course_title: string;
    request_description?: string;
    request_priority?: number;
  }): Promise<CourseRequest> {
    try {
      const response = await api.post('/course-requests', request);
      return response.data;
    } catch (error) {
      console.error('Error creating course request:', error);
      throw error;
    }
  }

  /**
   * Delete course request
   */
  async deleteCourseRequest(requestId: number): Promise<void> {
    try {
      await api.delete(`/course-requests/${requestId}`);
    } catch (error) {
      console.error('Error deleting course request:', error);
      throw error;
    }
  }

  // ========================
  // ADMIN METHODS (if needed in future)
  // ========================

  /**
   * Get all reviews (admin view)
   */
  async getAllReviews(): Promise<Review[]> {
    try {
      const response = await api.get('/admin/reviews');
      return response.data;
    } catch (error) {
      console.error('Error fetching all reviews:', error);
      throw error;
    }
  }

  /**
   * Get all course requests (admin view)
   */
  async getAllCourseRequests(status?: string): Promise<CourseRequest[]> {
    try {
      const url = status ? `/admin/course-requests?status=${status}` : '/admin/course-requests';
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('Error fetching all course requests:', error);
      throw error;
    }
  }

  /**
   * Update course request status (admin only)
   */
  async updateCourseRequestStatus(requestId: number, status: string, adminNotes?: string): Promise<CourseRequest> {
    try {
      const response = await api.put(`/admin/course-requests/${requestId}/status`, {
        status,
        admin_notes: adminNotes
      });
      return response.data;
    } catch (error) {
      console.error('Error updating course request status:', error);
      throw error;
    }
  }

  /**
   * Get review and request statistics
   */
  async getStats(): Promise<any> {
    try {
      const response = await api.get('/admin/reviews/stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching review stats:', error);
      throw error;
    }
  }
}

const ratingService = new RatingService();
export default ratingService;