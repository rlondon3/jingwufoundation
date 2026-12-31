import { useEffect, useState } from 'react';
import { Pencil, Star, Trash2 } from 'lucide-react';
import type { Course } from '../../types';
import courseService from '../../services/courseService';
import ConfirmDialog from '../ui/ConfirmDialog';
import Alert from '../ui/Alert';
import LeaveReviewModal from '../reviews/LeaveReviewModal';
import { useReviews } from '../../contexts/ReviewContext';
import RichContent from '../common/RichContent';

const reviewsPerPage = 1; // For Reviews - one per page

type Review = ReturnType<typeof useReviews>['allReviews'][number];

/** Members' course reviews (rating, text or guided feedback), newest first. */
const CourseReviewsCard = () => {
	const { allReviews, fetchAllReviews, updateReview, deleteReview } = useReviews();
	// For the course titles on each review
	const [courses, setCourses] = useState<Course[]>([]);
	const [reviewDeleteDialog, setReviewDeleteDialog] = useState({
		isOpen: false,
		reviewId: 0,
		reviewText: '',
	});
	const [editingReview, setEditingReview] = useState<Review | null>(null);
	const [showReviewModal, setShowReviewModal] = useState(false);
	const [alert, setAlert] = useState({
		isOpen: false,
		type: 'info' as 'success' | 'error' | 'warning' | 'info',
		title: '',
		message: '',
	});
	const [reviewsPage, setReviewsPage] = useState(0);

	useEffect(() => {
		Promise.all([courseService.getAllCourses(), fetchAllReviews()])
			.then(([coursesData]) => setCourses(coursesData))
			.catch((err) => console.error('Failed to fetch reviews:', err));
	}, [fetchAllReviews]);

	// Sort reviews by most recent first
	const sortedReviews = allReviews.slice().sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

	// Handle review deletion
	const handleDeleteReview = (reviewId: number, reviewText?: string) => {
		setReviewDeleteDialog({
			isOpen: true,
			reviewId,
			reviewText: reviewText
				? reviewText.substring(0, 50) + '...'
				: 'No review text',
		});
	};

	const confirmDeleteReview = async () => {
		if (!reviewDeleteDialog.reviewId) return;

		try {
			// Delete review using context method
			await deleteReview(reviewDeleteDialog.reviewId);

			setAlert({
				isOpen: true,
				type: 'success',
				title: 'Review Deleted',
				message: 'The review has been successfully deleted.',
			});
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);
		} catch (error) {
			console.error('Error deleting review:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Delete Failed',
				message: 'Failed to delete review. Please try again.',
			});
		} finally {
			setReviewDeleteDialog({ isOpen: false, reviewId: 0, reviewText: '' });
		}
	};

	const handleEditReview = (review: Review) => {
		setEditingReview(review);
		setShowReviewModal(true);
	};

	const handleUpdateReview = async (rating: number, reviewText: string) => {
		if (!editingReview) return;

		try {
			// Update review using context method
			await updateReview(editingReview.id, {
				rating: rating,
				review_text: reviewText,
				is_published: true, // Keep reviews published by default for admin updates
			});

			setAlert({
				isOpen: true,
				type: 'success',
				title: 'Review Updated',
				message: 'The review has been successfully updated.',
			});
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);

			setShowReviewModal(false);
			setEditingReview(null);
		} catch (error) {
			console.error('Error updating review:', error);
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Update Failed',
				message: 'Failed to update review. Please try again.',
			});
		}
	};

	const getPaginatedReviews = (items: Review[], page: number) => {
		const start = page * reviewsPerPage;
		const end = start + reviewsPerPage;
		return items.slice(start, end);
	};
	const getTotalReviewPages = (items: Review[]) => {
		return Math.ceil(items.length / reviewsPerPage);
	};

	return (
		<>
			<div id='course-reviews' className='mb-8 rounded-xl bg-white p-6 shadow-lg'>
				<h2 className='text-xl font-bold text-gray-900 mb-4'>Course reviews</h2>
				<div className='bg-white rounded-lg border border-gray-200 divide-y divide-gray-200'>
					{getPaginatedReviews(sortedReviews, reviewsPage).map((review) => {
						const course = courses.find(
							(c) => String(c.id) === String(review.course_id)
						);
						return (
							<div
								key={review.id}
								className='p-3'
							>
								<div className='flex items-center justify-between mb-2'>
									<div className='flex items-center gap-2'>
										<span className='text-xs text-gray-500'>
											{new Date(review.created_at).toLocaleDateString()}
										</span>
										<div className='flex'>
											{[1, 2, 3, 4, 5].map((star) => (
												<Star
													key={star}
													className={`w-3 h-3 ${
														star <= review.rating
															? 'text-yellow-400 fill-current'
															: 'text-gray-300'
													}`}
												/>
											))}
										</div>
									</div>
									<div className='flex items-center gap-1'>
										<button
											onClick={() => handleEditReview(review)}
											className='text-gray-400 hover:text-secondary-500 transition-colors'
											title='Edit review'
										>
											<Pencil className='w-3 h-3' />
										</button>
										<button
											onClick={() =>
												handleDeleteReview(
													review.id,
													review.review_text
												)
											}
											className='text-gray-400 hover:text-red-500 transition-colors'
											title='Delete review'
										>
											<Trash2 className='w-3 h-3' />
										</button>
									</div>
								</div>
								<div className='text-sm text-gray-600 mb-2 break-words'>
									{/* Display regular review text if it exists */}
									{review.review_text ? (
										<p>"{review.review_text}"</p>
									) : review.is_guided_feedback &&
									  review.guided_feedback_responses &&
									  review.guided_feedback_responses.length > 0 ? (
										<div className='space-y-2'>
											<p className='text-xs text-blue-600 font-medium'>
												Guided Feedback:
											</p>
											{review.guided_feedback_responses.map(
												(response: {
													id: number;
													question_text: string;
													question_type: string;
													response_text?: string;
													response_boolean?: boolean;
												}) => (
													<div
														key={response.id}
														className='text-xs space-y-1 pl-2 border-l-2 border-blue-200'
													>
														<p className='font-medium'>
															{response.question_text}
														</p>
														{response.question_type === 'text' ? (
															<RichContent html={response.response_text} className='text-gray-500 text-xs' />
														) : (
															<p className='text-gray-500'>{response.response_boolean ? 'Yes' : 'No'}</p>
														)}
													</div>
												)
											)}
										</div>
									) : (
										<p className='italic text-gray-500'>
											No written review
										</p>
									)}
								</div>
								<div className='flex flex-wrap justify-between items-center gap-x-4 gap-y-1'>
									<span className='text-xs text-gray-500'>
										Course: {course?.title || 'Unknown Course'}
									</span>
									<span className='text-xs text-gray-500'>
										By: {review.user_name || 'Anonymous'}
									</span>
								</div>
							</div>
						);
					})}
					{sortedReviews.length === 0 && (
						<div className='p-6 text-center text-gray-500'>
							No reviews found
						</div>
					)}
				</div>
				{/* Reviews Pagination */}
				{getTotalReviewPages(sortedReviews) > 1 && (
					<div className='flex justify-center gap-2 mt-3'>
						<button
							onClick={() =>
								setReviewsPage(Math.max(0, reviewsPage - 1))
							}
							disabled={reviewsPage === 0}
							className='px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded'
						>
							Prev
						</button>
						<span className='px-2 py-1 text-xs'>
							{reviewsPage + 1} of {getTotalReviewPages(sortedReviews)}
						</span>
						<button
							onClick={() =>
								setReviewsPage(
									Math.min(
										getTotalReviewPages(sortedReviews) - 1,
										reviewsPage + 1
									)
								)
							}
							disabled={reviewsPage >= getTotalReviewPages(sortedReviews) - 1}
							className='px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 disabled:opacity-50 rounded'
						>
							Next
						</button>
					</div>
				)}
			</div>

			{/* Review Delete Dialog */}
			<ConfirmDialog
				isOpen={reviewDeleteDialog.isOpen}
				title='Delete Review'
				message={`Are you sure you want to delete this review: "${reviewDeleteDialog.reviewText}"? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteReview}
				onCancel={() =>
					setReviewDeleteDialog({
						isOpen: false,
						reviewId: 0,
						reviewText: '',
					})
				}
			/>

			{/* Review Edit Modal */}
			{editingReview && (
				<LeaveReviewModal
					isOpen={showReviewModal}
					onClose={() => {
						setShowReviewModal(false);
						setEditingReview(null);
					}}
					onSubmit={handleUpdateReview}
					courseTitle={
						courses.find(
							(c) => String(c.id) === String(editingReview.course_id)
						)?.title || 'Unknown Course'
					}
					currentRating={editingReview.rating}
					currentReviewText={editingReview.review_text || ''}
					isEditing={true}
				/>
			)}

			{alert.isOpen && (
				<div className='fixed top-4 right-4 z-50 max-w-md'>
					<Alert
						type={alert.type}
						title={alert.title}
						message={alert.message}
						onClose={() => setAlert({ ...alert, isOpen: false })}
					/>
				</div>
			)}
		</>
	);
};

export default CourseReviewsCard;
