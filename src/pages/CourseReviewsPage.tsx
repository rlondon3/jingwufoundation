import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, User } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { noindexSeo, notFoundSeo } from '../seo/routes';
import { coursePath } from '../seo/courses';
import courseService from '../services/courseService';
import ratingService, { type RatingSummary, type Review } from '../services/ratingService';
import StarRating from '../components/ui/StarRating';
import type { Course } from '../types';

/** "Jane Doe" -> "Jane D.": the page is public, so students' surnames aren't shown in full */
const publicName = (name?: string) => {
	const parts = (name || '').trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return 'Student';
	return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0]}.`;
};

const formatDate = (s: string) =>
	new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

/**
 * Public page with just one online course's reviews, opened from the rating
 * on its card (/classes). Address: the course's own address + /reviews.
 */
const CourseReviewsPage: React.FC = () => {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [course, setCourse] = useState<Course | null>(null);
	const [reviews, setReviews] = useState<Review[]>([]);
	const [summary, setSummary] = useState<RatingSummary | null>(null);
	const [loading, setLoading] = useState(true);
	// Profile pictures that no longer load show the plain icon instead
	const [brokenAvatars, setBrokenAvatars] = useState<Set<number>>(new Set());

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
				const [list, totals] = await Promise.all([
					ratingService.getCourseReviews(courseId).catch(() => []),
					ratingService.getCourseRatingSummary(courseId).catch(() => null),
				]);
				if (cancelled) return;
				setCourse(result.course);
				setReviews(Array.isArray(list) ? list : []);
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
	const total = Number(summary?.total_reviews ?? reviews.length) || 0;
	const average = Number(summary?.average_rating) || 0;
	const breakdown = summary
		? ([
				[5, summary.five_star],
				[4, summary.four_star],
				[3, summary.three_star],
				[2, summary.two_star],
				[1, summary.one_star],
			] as const)
		: [];

	return (
		<div className='min-h-screen bg-gray-50 pt-16'>
			<Seo data={noindexSeo(`Reviews: ${course.title} | Jing Wu Pai`)} />

			<div className='bg-white border-b border-gray-200'>
				<div className='max-w-3xl mx-auto px-4 py-4'>
					<Link
						to='/classes#online-courses'
						className='inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors'
					>
						<ArrowLeft className='w-5 h-5 mr-2' />
						All classes & courses
					</Link>
				</div>
			</div>

			<div className='max-w-3xl mx-auto px-4 py-10 space-y-8'>
				<header>
					<p className='text-sm uppercase tracking-wide text-secondary-600 mb-1'>Reviews</p>
					<h1 className='text-3xl font-bold text-gray-900'>
						<Link to={coursePath(course)} className='hover:text-secondary-700'>
							{course.title}
						</Link>
					</h1>
				</header>

				{total > 0 && (
					<section className='bg-white rounded-lg border border-gray-200 p-6 grid gap-6 sm:grid-cols-[auto_1fr] items-center'>
						<div className='text-center sm:pr-6 sm:border-r border-gray-200'>
							<p className='text-4xl font-bold text-gray-900'>{average.toFixed(1)}</p>
							<StarRating rating={average} size='md' showValue={false} />
							<p className='text-sm text-gray-600 mt-1'>
								{total} review{total === 1 ? '' : 's'}
							</p>
						</div>
						<div className='space-y-1.5'>
							{breakdown.map(([stars, count]) => (
								<div key={stars} className='flex items-center gap-2 text-sm'>
									<span className='w-8 text-gray-700'>{stars} ★</span>
									<div className='flex-1 bg-gray-200 rounded-full h-2'>
										<div
											className='bg-yellow-400 h-2 rounded-full'
											style={{ width: `${total ? (Number(count) / total) * 100 : 0}%` }}
										/>
									</div>
									<span className='w-6 text-right text-gray-600'>{count}</span>
								</div>
							))}
						</div>
					</section>
				)}

				{reviews.length === 0 ? (
					<p className='text-gray-600'>No reviews yet.</p>
				) : (
					<ul className='space-y-4'>
						{reviews.map((r) => {
							const answers = (r.guided_feedback_responses || []).filter(
								(a) => a.question_type === 'text' && a.response_text?.trim()
							);
							return (
								<li key={r.id} className='bg-white rounded-lg border border-gray-200 p-5'>
									<div className='flex items-center gap-3 mb-3'>
										{r.user_avatar && !brokenAvatars.has(r.id) ? (
											<img
												src={r.user_avatar}
												alt=''
												className='w-10 h-10 rounded-full object-cover'
												onError={() => setBrokenAvatars((b) => new Set(b).add(r.id))}
											/>
										) : (
											<div className='w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center'>
												<User className='w-5 h-5 text-gray-500' />
											</div>
										)}
										<div>
											<p className='font-medium text-gray-900'>{publicName(r.user_name)}</p>
											<div className='flex items-center gap-2'>
												<StarRating rating={r.rating} size='sm' showValue={false} />
												<span className='text-sm text-gray-500'>{formatDate(r.created_at)}</span>
											</div>
										</div>
									</div>
									{r.review_text && <p className='text-gray-700 whitespace-pre-line'>{r.review_text}</p>}
									{answers.length > 0 && (
										<dl className='mt-3 space-y-2'>
											{answers.map((a) => (
												<div key={a.id}>
													<dt className='text-sm font-medium text-gray-700'>{a.question_text}</dt>
													<dd className='text-gray-700'>“{a.response_text}”</dd>
												</div>
											))}
										</dl>
									)}
								</li>
							);
						})}
					</ul>
				)}
			</div>
		</div>
	);
};

export default CourseReviewsPage;
