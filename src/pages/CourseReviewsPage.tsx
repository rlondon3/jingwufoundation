import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { noindexSeo, notFoundSeo } from '../seo/routes';
import { coursePath } from '../seo/courses';
import courseService from '../services/courseService';
import ratingService, { type RatingSummary } from '../services/ratingService';
import guidedFeedbackService, { type FeaturedFeedback } from '../services/guidedFeedbackService';
import FeaturedFeedbackSection from '../components/courses/FeaturedFeedback';
import StarRating from '../components/ui/StarRating';
import type { Course } from '../types';

/**
 * Public page with one online course's reviews, opened from the rating on its
 * card (/classes). The words are only the quotes the admin chose (Guided
 * Feedback > Quotes, the same ones the course page shows); the rating above
 * them is the card's: every review's stars. Address: the course's + /reviews.
 */
const CourseReviewsPage: React.FC = () => {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [course, setCourse] = useState<Course | null>(null);
	const [feedback, setFeedback] = useState<FeaturedFeedback | null>(null);
	const [summary, setSummary] = useState<RatingSummary | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		courseService
			.getPublicCourse(id || '')
			.then(async (result) => {
				if (cancelled) return;
				if (!result) return setCourse(null);
				// Numbered address: move to the course's readable one
				const path = `${coursePath(result.course)}/reviews`;
				if (path !== `/courses/${id}/reviews`) {
					navigate(path, { replace: true });
					return;
				}
				const courseId = parseInt(result.course.id);
				const [chosen, totals] = await Promise.all([
					guidedFeedbackService.getFeaturedFeedback(courseId).catch(() => null),
					ratingService.getCourseRatingSummary(courseId).catch(() => null),
				]);
				if (cancelled) return;
				setCourse(result.course);
				setFeedback(chosen);
				setSummary(totals);
			})
			.catch((err) => {
				console.error('Failed to load course reviews:', err);
				if (!cancelled) setCourse(null);
			})
			.finally(() => !cancelled && setLoading(false));
		return () => {
			cancelled = true;
		};
	}, [id, navigate]);

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='animate-spin rounded-full h-10 w-10 border-b-2 border-secondary-500'></div>
			</div>
		);
	}

	if (!course) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center px-4'>
				<Seo data={notFoundSeo()} />
				<div className='text-center'>
					<p className='text-gray-700 mb-4'>This course isn't available.</p>
					<Link to='/classes' className='btn-primary'>
						See all classes & courses
					</Link>
				</div>
			</div>
		);
	}

	// The server sends the counts as text
	const total = Number(summary?.total_reviews) || 0;
	const average = Number(summary?.average_rating) || 0;

	return (
		<div className='min-h-screen bg-gray-50 pt-16'>
			<Seo data={noindexSeo(`Reviews: ${course.title} | Jing Wu Pai`)} />

			<div className='bg-white border-b border-gray-200'>
				<div className='max-w-4xl mx-auto px-4 py-4'>
					<Link
						to='/classes#online-courses'
						className='inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors'
					>
						<ArrowLeft className='w-5 h-5 mr-2' />
						All classes & courses
					</Link>
				</div>
			</div>

			<div className='max-w-4xl mx-auto px-4 py-10 space-y-8'>
				<header>
					<p className='text-sm uppercase tracking-wide text-secondary-600 mb-1'>Reviews</p>
					<h1 className='text-3xl font-bold text-gray-900'>
						<Link to={coursePath(course)} className='hover:text-secondary-700'>
							{course.title}
						</Link>
					</h1>
					{total > 0 && (
						<div className='flex items-center gap-2 mt-3'>
							<StarRating rating={average} size='md' showValue={false} />
							<span className='font-semibold text-gray-900'>{average.toFixed(1)}</span>
							<span className='text-gray-600'>
								from {total} review{total === 1 ? '' : 's'}
							</span>
						</div>
					)}
				</header>

				<section className='bg-white rounded-lg border border-gray-200 p-6'>
					<FeaturedFeedbackSection
						feedback={feedback ?? { heading: null, questions: [] }}
						emptyText='No reviews at this time.'
					/>
				</section>
			</div>
		</div>
	);
};

export default CourseReviewsPage;
