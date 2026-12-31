import { comingSoonLabel } from '../utils/releaseDate';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
	ArrowLeft,
	BookOpen,
	Check,
	Clock,
	Construction,
	PlayCircle,
	Signal,
} from 'lucide-react';
import Seo from '../components/seo/Seo';
import { courseSeo, notFoundSeo } from '../seo/routes';
import { coursePath } from '../seo/courses';
import courseService from '../services/courseService';
import { useAuth } from '../contexts/AuthContext';
import { formatCoursePrice } from '../components/courses/CourseCard';
import type { ApiCourse, Course } from '../types';
import guidedFeedbackService, {
	type FeaturedFeedback,
} from '../services/guidedFeedbackService';
import FeaturedFeedbackSection from '../components/courses/FeaturedFeedback';
import CourseTestimonials from '../components/feedbackLicense/CourseTestimonials';
import ComingSoonSignup from '../components/courses/ComingSoonSignup';
import { htmlToText } from '../seo/content';
const logo =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

/**
 * Course descriptions are whole HTML pages with their own global styles, so
 * they render in a frame where those styles can't reach the site. The frame
 * grows to fit its content.
 */
const DescriptionFrame: React.FC<{ html: string; title: string }> = ({
	html,
	title,
}) => {
	const frameRef = useRef<HTMLIFrameElement>(null);
	const [height, setHeight] = useState(400);

	// Links open in the main window rather than inside the frame
	const doc = /<head[^>]*>/i.test(html)
		? html.replace(/<head([^>]*)>/i, '<head$1><base target="_top">')
		: `<base target="_top">${html}`;

	const fit = useCallback(() => {
		const body = frameRef.current?.contentDocument?.documentElement;
		if (body) setHeight(body.scrollHeight);
	}, []);

	useEffect(() => {
		const frame = frameRef.current;
		if (!frame) return;
		let observer: ResizeObserver | undefined;
		const onLoad = () => {
			fit();
			const root = frame.contentDocument?.documentElement;
			if (root && 'ResizeObserver' in window) {
				observer = new ResizeObserver(fit);
				observer.observe(root);
			}
		};
		frame.addEventListener('load', onLoad);
		return () => {
			frame.removeEventListener('load', onLoad);
			observer?.disconnect();
		};
	}, [fit, doc]);

	return (
		<iframe
			ref={frameRef}
			srcDoc={doc}
			// No scripts in the description; the page can still measure its height
			sandbox='allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation'
			title={title}
			className='w-full border-0 block'
			style={{ height }}
			allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
			allowFullScreen
		/>
	);
};

/**
 * Public page for one online course: what it covers, its outline and how to
 * enroll. Lesson content itself stays inside /app.
 */
const PublicCoursePage: React.FC = () => {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const location = useLocation();
	const { isAuthenticated } = useAuth();
	const [data, setData] = useState<{
		course: Course;
		record: ApiCourse;
	} | null>(null);
	const [loading, setLoading] = useState(true);
	const [feedback, setFeedback] = useState<FeaturedFeedback | null>(null);
	const [feedbackLoaded, setFeedbackLoaded] = useState(false);
	const courseId = data?.course.id;

	// Student quotes the admin featured for this course
	useEffect(() => {
		if (!courseId) return;
		let cancelled = false;
		guidedFeedbackService
			.getFeaturedFeedback(parseInt(courseId))
			.then((f) => !cancelled && setFeedback(f))
			.catch(() => !cancelled && setFeedback(null))
			.finally(() => !cancelled && setFeedbackLoaded(true));
		return () => {
			cancelled = true;
		};
	}, [courseId]);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		courseService
			.getPublicCourse(id || '')
			.then((result) => {
				if (cancelled) return;
				// Numbered address: move to the course's readable one
				const path = result && coursePath(result.course);
				if (path && path !== `/courses/${id}`) {
					navigate(path + location.search, { replace: true });
					return;
				}
				setData(result);
			})
			.catch((err) => {
				console.error('Failed to load course:', err);
				if (!cancelled) setData(null);
			})
			.finally(() => !cancelled && setLoading(false));
		return () => {
			cancelled = true;
		};
	}, [id, navigate, location.search]);

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='animate-spin rounded-full h-10 w-10 border-b-2 border-secondary-500'></div>
			</div>
		);
	}

	if (!data) {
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

	const { course, record } = data;
	const enrollPath = `/app/courses?enroll=${course.id}`;
	const hasFeedback = !!feedback && feedback.questions.length > 0;

	const handleEnroll = () => {
		if (isAuthenticated) {
			navigate(enrollPath);
		} else {
			// The login page sends the student back here to finish enrolling
			navigate('/app/login', { state: { from: enrollPath } });
		}
	};
	const isFree = Number(course.pricing.regular) === 0;
	// Coming soon: everything shows, but the notify-me sign-up replaces Enroll
	const comingSoon = !course.isPublished;
	const hasDescription = Boolean(htmlToText(course.description || '').trim());
	const lessonCount = course.modules.reduce((n, m) => n + m.lessons.length, 0);

	return (
		<div className='min-h-screen bg-gray-50 pt-16'>
			<Seo data={courseSeo(record)} />

			<div className='bg-white border-b border-gray-200'>
				<div className='max-w-screen-2xl mx-auto px-4 py-4'>
					<Link
						to='/classes#online-courses'
						className='inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors'
					>
						<ArrowLeft className='w-5 h-5 mr-2' />
						All classes & courses
					</Link>
				</div>
			</div>

			<div className='max-w-screen-2xl mx-auto px-4 py-10'>
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.6 }}
					className='grid grid-cols-1 lg:grid-cols-3 gap-8'
				>
					<div className='lg:col-span-2 space-y-8 min-w-0'>
						<header className='flex items-start gap-5'>
							<img
								src={course.thumbnail || logo}
								alt={course.title}
								className='w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover shadow-md shrink-0'
							/>
							<div className='min-w-0'>
								<p className='text-sm uppercase tracking-wide text-secondary-600 mb-1'>
									Online course{course.category ? ` · ${course.category}` : ''}
								</p>
								<h1 className='text-3xl md:text-4xl font-bold text-gray-900'>
									{course.title}
								</h1>
								{course.instructor && (
									<p className='text-gray-600 mt-2'>
										Taught by {course.instructor}
									</p>
								)}
							</div>
						</header>

						{/* On phones the sidebar sits below the long description */}
						<div className='lg:hidden flex items-center justify-between gap-4 bg-white rounded-xl shadow-sm border border-gray-200 p-4'>
							<span className='text-2xl font-bold text-secondary-600'>
								{formatCoursePrice(
									course.pricing.regular,
									course.pricing.currency,
								)}
							</span>
							{!comingSoon && (
								<button
									onClick={handleEnroll}
									className='px-6 py-3 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium'
								>
									{isFree ? 'Enroll for Free' : 'Enroll Now'}
								</button>
							)}
						</div>
						{comingSoon && (
							<div className='lg:hidden bg-white rounded-xl shadow-sm border border-gray-200 p-4'>
								<ComingSoonSignup
									courseId={course.id}
									title={course.title}
									hasLaunchCode={course.hasLaunchCode}
								/>
							</div>
						)}

						{hasDescription ? (
							<section className='bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden'>
								<DescriptionFrame
									html={course.description}
									title={`About ${course.title}`}
								/>
							</section>
						) : (
							<section className='bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center'>
								<Construction className='w-8 h-8 text-secondary-500 mx-auto mb-2' />
								<h2 className='text-lg font-semibold text-gray-900'>
									Under construction
								</h2>
								<p className='text-gray-600 mt-1'>
									The full course description is on its way.
								</p>
							</section>
						)}

						{course.learningObjectives.length > 0 && (
							<section className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
								<h2 className='text-xl font-bold text-gray-900 mb-4'>
									What you'll learn
								</h2>
								<ul className='space-y-2'>
									{course.learningObjectives.map((objective, i) => (
										<li key={i} className='flex gap-2 text-gray-700'>
											<Check className='w-5 h-5 text-green-500 shrink-0 mt-0.5' />
											<span>{objective}</span>
										</li>
									))}
								</ul>
							</section>
						)}

						{course.modules.length > 0 && (
							<section className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
								<h2 className='text-xl font-bold text-gray-900 mb-1'>
									Course outline
								</h2>
								<p className='text-sm text-gray-500 mb-4'>
									{course.modules.length} modules · {lessonCount} lessons
								</p>
								<ol className='space-y-4'>
									{course.modules.map((module, i) => (
										<li key={module.id}>
											<h3 className='font-semibold text-gray-900'>
												{i + 1}. {module.title}
											</h3>
											{module.lessons.length > 0 && (
												<ul className='mt-2 ml-5 space-y-1'>
													{module.lessons.map((lesson) => (
														<li
															key={lesson.id}
															className='flex items-center gap-2 text-sm text-gray-600'
														>
															<PlayCircle className='w-4 h-4 text-gray-400 shrink-0' />
															{lesson.title}
														</li>
													))}
												</ul>
											)}
										</li>
									))}
								</ol>
							</section>
						)}

						{/* Testimonials the admin placed on this course (nothing until one is) */}
						{courseId && <CourseTestimonials courseId={parseInt(courseId)} />}

						{/* With reviews, wide screens show them in the sidebar under Enroll (always in view) */}
						{hasFeedback ? (
							<section className='lg:hidden bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
								<FeaturedFeedbackSection feedback={feedback} />
							</section>
						) : (
							feedbackLoaded && (
								<section className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
									<h2 className='text-xl font-semibold mb-2'>
										Student feedback
									</h2>
									<p className='text-gray-600'>No reviews yet.</p>
								</section>
							)
						)}

						{course.prerequisites.length > 0 && (
							<section className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
								<h2 className='text-xl font-bold text-gray-900 mb-4'>
									What you'll need
								</h2>
								<ul className='list-disc ml-5 space-y-1 text-gray-700'>
									{course.prerequisites.map((item, i) => (
										<li key={i}>{item}</li>
									))}
								</ul>
							</section>
						)}
					</div>

					<aside className='lg:col-span-1'>
						{/* Enroll and the reviews follow the page together; if both don't fit the
						    screen, the reviews scroll inside their card */}
						<div className='lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] flex flex-col gap-6'>
						<div className='shrink-0 bg-white rounded-xl shadow-lg border border-gray-200 p-6 space-y-5'>
							<div className='text-center'>
								<div className='text-3xl font-bold text-secondary-600'>
									{formatCoursePrice(
										course.pricing.regular,
										course.pricing.currency,
									)}
								</div>
								{!isFree && (
									<p className='text-sm text-gray-500 mt-1'>
										One-time payment, lifetime access
									</p>
								)}
							</div>

							{comingSoon ? (
								<div className='rounded-lg border border-secondary-200 bg-secondary-50 p-4'>
									<p className='font-semibold text-secondary-700 mb-1'>
										{comingSoonLabel(course.releaseDate)}
									</p>
									<ComingSoonSignup
										courseId={course.id}
										title={course.title}
										hasLaunchCode={course.hasLaunchCode}
									/>
								</div>
							) : (
								<button
									onClick={handleEnroll}
									className='w-full px-6 py-3 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium'
								>
									{isFree ? 'Enroll for Free' : 'Enroll Now'}
								</button>
							)}

							<ul className='space-y-3 text-sm text-gray-700'>
								<li className='flex items-center gap-2'>
									<Clock className='w-4 h-4 text-gray-500' />
									{course.duration.trim()} of video and practice
								</li>
								{lessonCount > 0 && (
									<li className='flex items-center gap-2'>
										<BookOpen className='w-4 h-4 text-gray-500' />
										{lessonCount} lessons
									</li>
								)}
								<li className='flex items-center gap-2 capitalize'>
									<Signal className='w-4 h-4 text-gray-500' />
									{course.skillLevel} level
								</li>
							</ul>

							{course.pricing.features.length > 0 && (
								<div className='pt-4 border-t border-gray-200'>
									<h3 className='font-semibold text-gray-900 mb-2'>
										What's included
									</h3>
									<ul className='space-y-2'>
										{course.pricing.features.map((feature, i) => (
											<li
												key={i}
												className='flex items-center gap-2 text-sm text-gray-600'
											>
												<Check className='w-4 h-4 text-green-500' />
												{typeof feature === 'string' ? feature : feature.name}
											</li>
										))}
									</ul>
								</div>
							)}

							{!isAuthenticated && !comingSoon && (
								<p className='text-xs text-gray-500 text-center'>
									You'll sign in or create a free account to enroll.
								</p>
							)}
						</div>
						{hasFeedback && (
							<section className='hidden lg:block min-h-0 overflow-y-auto bg-white rounded-xl shadow-lg border border-gray-200 px-6 pb-6'>
								<FeaturedFeedbackSection feedback={feedback} compact />
							</section>
						)}
						</div>
					</aside>
				</motion.div>
			</div>
		</div>
	);
};

export default PublicCoursePage;
