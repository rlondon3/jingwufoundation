import React, { useState, useEffect } from 'react';
import { X, ThumbsUp, User } from 'lucide-react';
import StarRating from '../ui/StarRating';
import { useReviews } from '../../contexts/ReviewContext';

interface ViewReviewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: number;
  courseTitle: string;
}

const ViewReviewsModal: React.FC<ViewReviewsModalProps> = ({
  isOpen,
  onClose,
  courseId,
  courseTitle
}) => {
  const { fetchCourseReviews, fetchCourseRatingSummary, reviews, ratingSummaries, loading, markReviewHelpful } = useReviews();
  const [error, setError] = useState<string | null>(null);
  const [localLoading, setLocalLoading] = useState(false);

  useEffect(() => {
    if (isOpen && courseId) {
      fetchReviews();
    }
  }, [isOpen, courseId]);

  const fetchReviews = async () => {
    setLocalLoading(true);
    setError(null);
    
    try {
      await Promise.all([
        fetchCourseReviews(courseId),
        fetchCourseRatingSummary(courseId)
      ]);
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
      setError('Failed to load reviews. Please try again.');
    } finally {
      setLocalLoading(false);
    }
  };

  const handleMarkHelpful = async (reviewId: number) => {
    try {
      await markReviewHelpful(reviewId);
      // Context will automatically update the helpful count
    } catch (error) {
      console.error('Failed to mark review as helpful:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getRatingBreakdown = () => {
    const ratingSummary = ratingSummaries[courseId];
    if (!ratingSummary) return [];
    
    const total = parseInt(ratingSummary.total_reviews.toString());
    if (total === 0) return [];

    return [
      { stars: 5, count: parseInt(ratingSummary.five_star.toString()), percentage: (parseInt(ratingSummary.five_star.toString()) / total) * 100 },
      { stars: 4, count: parseInt(ratingSummary.four_star.toString()), percentage: (parseInt(ratingSummary.four_star.toString()) / total) * 100 },
      { stars: 3, count: parseInt(ratingSummary.three_star.toString()), percentage: (parseInt(ratingSummary.three_star.toString()) / total) * 100 },
      { stars: 2, count: parseInt(ratingSummary.two_star.toString()), percentage: (parseInt(ratingSummary.two_star.toString()) / total) * 100 },
      { stars: 1, count: parseInt(ratingSummary.one_star.toString()), percentage: (parseInt(ratingSummary.one_star.toString()) / total) * 100 }
    ];
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Reviews for {courseTitle}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6">
          {(loading[`reviews-${courseId}`] || loading[`summary-${courseId}`] || localLoading) ? (
            <div className="flex justify-center items-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-secondary-500"></div>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={fetchReviews}
                className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : (
            <>
              {/* Rating Summary */}
              {ratingSummaries[courseId] && (
                <div className="mb-8 p-6 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-3xl font-bold">
                          {Number(ratingSummaries[courseId].average_rating).toFixed(1)}
                        </span>
                        <StarRating
                          rating={Number(ratingSummaries[courseId].average_rating)}
                          interactive={false}
                          size="md"
                          showValue={false}
                        />
                      </div>
                      <p className="text-gray-600">
                        Based on {ratingSummaries[courseId].total_reviews} review{ratingSummaries[courseId].total_reviews !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>

                  {/* Rating Breakdown */}
                  <div className="space-y-2">
                    {getRatingBreakdown().map(({ stars, count, percentage }) => (
                      <div key={stars} className="flex items-center gap-2">
                        <span className="text-sm w-8">{stars} ★</span>
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-yellow-400 h-2 rounded-full"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600 w-8">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviews List */}
              {(!reviews[courseId] || reviews[courseId].length === 0) ? (
                <div className="text-center py-8">
                  <p className="text-gray-600">No reviews yet. Be the first to leave a review!</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold">Student Reviews</h3>
                  {reviews[courseId].map((review) => (
                    <div key={review.id} className="border-b border-gray-200 pb-6 last:border-b-0">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          {review.user_avatar ? (
                            <img
                              src={review.user_avatar}
                              alt={review.user_name}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
                              <User className="w-6 h-6 text-gray-600" />
                            </div>
                          )}
                          <div>
                            <h4 className="font-medium">{review.user_name}</h4>
                            <div className="flex items-center gap-2">
                              <StarRating
                                rating={review.rating}
                                interactive={false}
                                size="sm"
                                showValue={false}
                              />
                              <span className="text-sm text-gray-500">
                                {formatDate(review.created_at)}
                              </span>
                            </div>
                          </div>
                        </div>
                        {review.is_verified && (
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                            Verified Purchase
                          </span>
                        )}
                        {review.is_guided_feedback && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                            Guided Feedback
                          </span>
                        )}
                      </div>
                      
                      {/* Display regular review text if it exists */}
                      {review.review_text && (
                        <p className="text-gray-700 mb-3 ml-13">{review.review_text}</p>
                      )}
                      
                      {/* Display guided feedback responses if they exist */}
                      {review.is_guided_feedback && review.guided_feedback_responses && review.guided_feedback_responses.length > 0 && (
                        <div className="ml-13 mb-3">
                          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                            <p className="text-xs text-blue-600 font-medium mb-2">Course Feedback:</p>
                            {review.guided_feedback_responses.map((response, index) => (
                              <div key={response.id} className="space-y-1">
                                <p className="text-sm font-medium text-gray-700">
                                  {response.question_text}
                                </p>
                                <div className="text-sm text-gray-600">
                                  {response.question_type === 'text' ? (
                                    <p className="bg-white p-2 rounded border italic">
                                      "{response.response_text}"
                                    </p>
                                  ) : (
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                                      response.response_boolean 
                                        ? 'bg-green-100 text-green-800' 
                                        : 'bg-red-100 text-red-800'
                                    }`}>
                                      {response.response_boolean ? 'Yes' : 'No'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {/* Show a message if it's guided feedback but has no responses */}
                      {review.is_guided_feedback && (!review.guided_feedback_responses || review.guided_feedback_responses.length === 0) && (
                        <p className="text-gray-500 italic mb-3 ml-13">Feedback responses not available</p>
                      )}
                      
                      
                      <div className="flex items-center gap-4 ml-13">
                        <button
                          onClick={() => handleMarkHelpful(review.id)}
                          className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800 transition-colors"
                        >
                          <ThumbsUp className="w-4 h-4" />
                          Helpful ({review.helpful_count})
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ViewReviewsModal;