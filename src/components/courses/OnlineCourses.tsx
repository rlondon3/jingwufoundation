import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MonitorPlay } from 'lucide-react';
import type { Course } from '../../types';
import courseService from '../../services/courseService';
import ratingService from '../../services/ratingService';
import CourseCard, { ComingSoonBadge } from './CourseCard';
import ComingSoonSignup from './ComingSoonSignup';
import { coursePath } from '../../seo/courses';

const container = {
	hidden: { opacity: 0 },
	show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

/**
 * Online courses on the public Classes page. Same cards as /app/courses; each
 * links to the course's public page at /courses/:id.
 */
const OnlineCourses: React.FC = () => {
	const [courses, setCourses] = useState<Course[]>([]);
	const [ratings, setRatings] = useState<Record<string, number>>({});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(false);
	const { hash } = useLocation();

	// Links to /classes#online-courses land here once the cards are in
	useEffect(() => {
		if (!loading && hash === '#online-courses') {
			document
				.getElementById('online-courses')
				?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}
	}, [loading, hash]);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				const list = await courseService.getPublicCourses();
				if (cancelled) return;
				setCourses(list);
				const summaries = await Promise.all(
					list
						.filter((c) => c.isPublished)
						.map((c) =>
							ratingService
								.getCourseRatingSummary(parseInt(c.id))
								.then((s) => [c.id, s.average_rating] as const)
								.catch(() => [c.id, 0] as const),
						),
				);
				if (!cancelled) setRatings(Object.fromEntries(summaries));
			} catch (err) {
				console.error('Failed to load online courses:', err);
				if (!cancelled) setError(true);
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	const available = courses.filter((c) => c.isPublished).length;

	return (
		<motion.section
			id='online-courses'
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.8, delay: 0.3 }}
			className='bg-white rounded-xl shadow-lg p-6 mt-8 scroll-mt-24'
		>
			<div className='flex items-center justify-between mb-6'>
				<h2 className='text-2xl font-bold text-gray-900'>Online Courses</h2>
				{!loading && !error && (
					<div className='flex items-center gap-2 text-sm text-gray-600'>
						<MonitorPlay className='w-4 h-4' />
						<span>
							{available} {available === 1 ? 'course' : 'courses'} available
							{courses.length > available &&
								` · ${courses.length - available} coming soon`}
						</span>
					</div>
				)}
			</div>

			{loading ? (
				<div className='flex justify-center py-12'>
					<div className='animate-spin rounded-full h-10 w-10 border-b-2 border-secondary-500'></div>
				</div>
			) : error ? (
				<div className='bg-red-50 border border-red-200 rounded-lg p-4'>
					<p className='text-red-800 text-center'>
						Failed to load online courses. Please try again later.
					</p>
				</div>
			) : courses.length === 0 ? (
				<div className='text-center py-12'>
					<MonitorPlay className='h-16 w-16 text-gray-300 mx-auto mb-4' />
					<h3 className='text-xl font-semibold text-gray-900 mb-2'>
						No Online Courses Yet
					</h3>
					<p className='text-gray-600'>Check back soon for new courses.</p>
				</div>
			) : (
				<motion.div
					className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'
					variants={container}
					initial='hidden'
					animate='show'
				>
					{courses.map((course) =>
						course.isPublished ? (
							<Link
								key={course.id}
								to={coursePath(course)}
								className='block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500'
							>
								<CourseCard
									course={course}
									averageRating={ratings[course.id]}
									showStudents={false}
								/>
							</Link>
						) : (
							// Coming soon: no page or purchase yet, just the pre-signup
							<div key={course.id} className='flex flex-col gap-3'>
								<CourseCard
									course={course}
									showStudents={false}
									clickable={false}
									showRating={false}
									priceLabel='Coming soon'
									badge={<ComingSoonBadge />}
								/>
								<div className='rounded-lg border border-secondary-200 bg-secondary-50 p-4'>
									<ComingSoonSignup courseId={course.id} title={course.title} />
								</div>
							</div>
						),
					)}
				</motion.div>
			)}
		</motion.section>
	);
};

export default OnlineCourses;
