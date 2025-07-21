import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import ratingService from '../services/ratingService';

interface Review {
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

interface RatingSummary {
  total_reviews: number;
  average_rating: number;
  five_star: number;
  four_star: number;
  three_star: number;
  two_star: number;
  one_star: number;
}

interface ReviewContextType {
  // Data
  reviews: { [courseId: string]: Review[] };
  ratingSummaries: { [courseId: string]: RatingSummary };
  allReviews: Review[];
  
  // Actions
  fetchCourseReviews: (courseId: number) => Promise<Review[]>;
  fetchCourseRatingSummary: (courseId: number) => Promise<RatingSummary>;
  fetchAllReviews: () => Promise<Review[]>;
  updateReviewInContext: (reviewId: number, updatedData: Partial<Review>) => void;
  deleteReviewFromContext: (reviewId: number) => void;
  refreshCourseData: (courseId: number) => Promise<void>;
  refreshAllData: () => Promise<void>;
  
  // CRUD Operations
  createReview: (review: { course_id: number; rating: number; review_text?: string; is_published?: boolean }) => Promise<Review>;
  updateReview: (reviewId: number, review: { rating: number; review_text?: string; is_published?: boolean }) => Promise<Review>;
  deleteReview: (reviewId: number) => Promise<void>;
  markReviewHelpful: (reviewId: number) => Promise<Review>;
  
  // Loading states
  loading: { [key: string]: boolean };
}

const ReviewContext = createContext<ReviewContextType | undefined>(undefined);

export const useReviews = () => {
  const context = useContext(ReviewContext);
  if (!context) {
    throw new Error('useReviews must be used within a ReviewProvider');
  }
  return context;
};

interface ReviewProviderProps {
  children: ReactNode;
}

export const ReviewProvider: React.FC<ReviewProviderProps> = ({ children }) => {
  const [reviews, setReviews] = useState<{ [courseId: string]: Review[] }>({});
  const [ratingSummaries, setRatingSummaries] = useState<{ [courseId: string]: RatingSummary }>({});
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState<{ [key: string]: boolean }>({});

  // Set loading state for a specific key
  const setLoadingState = useCallback((key: string, isLoading: boolean) => {
    setLoading(prev => ({ ...prev, [key]: isLoading }));
  }, []);

  // Fetch reviews for a specific course
  const fetchCourseReviews = useCallback(async (courseId: number): Promise<Review[]> => {
    const key = `reviews-${courseId}`;
    setLoadingState(key, true);
    
    try {
      const courseReviews = await ratingService.getCourseReviews(courseId);
      setReviews(prev => ({ ...prev, [courseId.toString()]: courseReviews }));
      setLoadingState(key, false);
      return courseReviews;
    } catch (error) {
      console.error('Error fetching course reviews:', error);
      setLoadingState(key, false);
      throw error;
    }
  }, [setLoadingState]);

  // Fetch rating summary for a specific course
  const fetchCourseRatingSummary = useCallback(async (courseId: number): Promise<RatingSummary> => {
    const key = `summary-${courseId}`;
    setLoadingState(key, true);
    
    try {
      const summary = await ratingService.getCourseRatingSummary(courseId);
      setRatingSummaries(prev => ({ ...prev, [courseId.toString()]: summary }));
      setLoadingState(key, false);
      return summary;
    } catch (error) {
      console.error('Error fetching course rating summary:', error);
      setLoadingState(key, false);
      throw error;
    }
  }, [setLoadingState]);

  // Fetch all reviews (for admin)
  const fetchAllReviews = useCallback(async (): Promise<Review[]> => {
    const key = 'all-reviews';
    setLoadingState(key, true);
    
    try {
      const allReviewsData = await ratingService.getAllReviews();
      setAllReviews(allReviewsData);
      setLoadingState(key, false);
      return allReviewsData;
    } catch (error) {
      console.error('Error fetching all reviews:', error);
      setLoadingState(key, false);
      throw error;
    }
  }, [setLoadingState]);

  // Update a review in the context (optimistic update)
  const updateReviewInContext = useCallback((reviewId: number, updatedData: Partial<Review>) => {
    // Update in course-specific reviews
    setReviews(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(courseId => {
        updated[courseId] = updated[courseId].map(review =>
          review.id === reviewId ? { ...review, ...updatedData } : review
        );
      });
      return updated;
    });

    // Update in all reviews
    setAllReviews(prev =>
      prev.map(review =>
        review.id === reviewId ? { ...review, ...updatedData } : review
      )
    );

    // If rating was updated, refresh the rating summary for the affected course
    if (updatedData.rating !== undefined) {
      const affectedReview = allReviews.find(r => r.id === reviewId);
      if (affectedReview) {
        fetchCourseRatingSummary(affectedReview.course_id);
      }
    }
  }, [allReviews, fetchCourseRatingSummary]);

  // Delete a review from the context
  const deleteReviewFromContext = useCallback((reviewId: number) => {
    // Find the review to get course ID before deletion
    const reviewToDelete = allReviews.find(r => r.id === reviewId);
    
    // Remove from course-specific reviews
    setReviews(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(courseId => {
        updated[courseId] = updated[courseId].filter(review => review.id !== reviewId);
      });
      return updated;
    });

    // Remove from all reviews
    setAllReviews(prev => prev.filter(review => review.id !== reviewId));

    // Refresh rating summary for the affected course
    if (reviewToDelete) {
      fetchCourseRatingSummary(reviewToDelete.course_id);
    }
  }, [allReviews, fetchCourseRatingSummary]);

  // Refresh all data for a specific course
  const refreshCourseData = useCallback(async (courseId: number) => {
    await Promise.all([
      fetchCourseReviews(courseId),
      fetchCourseRatingSummary(courseId)
    ]);
  }, [fetchCourseReviews, fetchCourseRatingSummary]);

  // Refresh all data across the application
  const refreshAllData = useCallback(async () => {
    await fetchAllReviews();
    
    // Refresh summaries for all courses that have cached data
    const courseIds = Object.keys(ratingSummaries).map(id => parseInt(id));
    await Promise.all(
      courseIds.map(courseId => fetchCourseRatingSummary(courseId))
    );
  }, [fetchAllReviews, ratingSummaries, fetchCourseRatingSummary]);

  // ========================
  // CRUD OPERATIONS
  // ========================

  // Create new review
  const createReview = useCallback(async (reviewData: {
    course_id: number;
    rating: number;
    review_text?: string;
    is_published?: boolean;
  }): Promise<Review> => {
    const key = `create-review-${reviewData.course_id}`;
    setLoadingState(key, true);
    
    try {
      const newReview = await ratingService.createReview(reviewData);
      
      // Add to course-specific reviews
      setReviews(prev => ({
        ...prev,
        [reviewData.course_id.toString()]: [
          ...(prev[reviewData.course_id.toString()] || []),
          newReview
        ]
      }));
      
      // Add to all reviews
      setAllReviews(prev => [...prev, newReview]);
      
      // Refresh rating summary for the course
      await fetchCourseRatingSummary(reviewData.course_id);
      
      setLoadingState(key, false);
      return newReview;
    } catch (error) {
      console.error('Error creating review:', error);
      setLoadingState(key, false);
      throw error;
    }
  }, [setLoadingState, fetchCourseRatingSummary]);

  // Update existing review
  const updateReview = useCallback(async (reviewId: number, reviewData: {
    rating: number;
    review_text?: string;
    is_published?: boolean;
  }): Promise<Review> => {
    const key = `update-review-${reviewId}`;
    setLoadingState(key, true);
    
    try {
      const updatedReview = await ratingService.updateReview(reviewId, reviewData);
      
      // Update in course-specific reviews
      setReviews(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(courseId => {
          updated[courseId] = updated[courseId].map(review =>
            review.id === reviewId ? updatedReview : review
          );
        });
        return updated;
      });
      
      // Update in all reviews
      setAllReviews(prev =>
        prev.map(review =>
          review.id === reviewId ? updatedReview : review
        )
      );
      
      // Refresh rating summary for the affected course
      await fetchCourseRatingSummary(updatedReview.course_id);
      
      setLoadingState(key, false);
      return updatedReview;
    } catch (error) {
      console.error('Error updating review:', error);
      setLoadingState(key, false);
      throw error;
    }
  }, [setLoadingState, fetchCourseRatingSummary]);

  // Delete review
  const deleteReview = useCallback(async (reviewId: number): Promise<void> => {
    const key = `delete-review-${reviewId}`;
    setLoadingState(key, true);
    
    try {
      // Find the review to get course ID before deletion
      const reviewToDelete = allReviews.find(r => r.id === reviewId);
      
      await ratingService.deleteReview(reviewId);
      
      // Remove from course-specific reviews
      setReviews(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(courseId => {
          updated[courseId] = updated[courseId].filter(review => review.id !== reviewId);
        });
        return updated;
      });
      
      // Remove from all reviews
      setAllReviews(prev => prev.filter(review => review.id !== reviewId));
      
      // Refresh rating summary for the affected course
      if (reviewToDelete) {
        await fetchCourseRatingSummary(reviewToDelete.course_id);
      }
      
      setLoadingState(key, false);
    } catch (error) {
      console.error('Error deleting review:', error);
      setLoadingState(key, false);
      throw error;
    }
  }, [setLoadingState, allReviews, fetchCourseRatingSummary]);

  // Mark review as helpful
  const markReviewHelpful = useCallback(async (reviewId: number): Promise<Review> => {
    const key = `helpful-review-${reviewId}`;
    setLoadingState(key, true);
    
    try {
      const updatedReview = await ratingService.markReviewHelpful(reviewId);
      
      // Update in course-specific reviews
      setReviews(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(courseId => {
          updated[courseId] = updated[courseId].map(review =>
            review.id === reviewId ? updatedReview : review
          );
        });
        return updated;
      });
      
      // Update in all reviews
      setAllReviews(prev =>
        prev.map(review =>
          review.id === reviewId ? updatedReview : review
        )
      );
      
      setLoadingState(key, false);
      return updatedReview;
    } catch (error) {
      console.error('Error marking review as helpful:', error);
      setLoadingState(key, false);
      throw error;
    }
  }, [setLoadingState]);

  const value: ReviewContextType = {
    // Data
    reviews,
    ratingSummaries,
    allReviews,
    
    // Actions
    fetchCourseReviews,
    fetchCourseRatingSummary,
    fetchAllReviews,
    updateReviewInContext,
    deleteReviewFromContext,
    refreshCourseData,
    refreshAllData,
    
    // CRUD Operations
    createReview,
    updateReview,
    deleteReview,
    markReviewHelpful,
    
    // Loading states
    loading,
  };

  return (
    <ReviewContext.Provider value={value}>
      {children}
    </ReviewContext.Provider>
  );
};

export default ReviewContext;