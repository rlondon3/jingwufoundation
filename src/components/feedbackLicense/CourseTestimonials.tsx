import { useEffect, useState } from 'react';
import api from '../../services/api';

interface Item {
	id: number;
	testimonial_text: string;
	student_name: string;
	attribution?: string | null;
	instructor_context?: string | null;
}

/**
 * Testimonials the admin placed on this course (published from members'
 * messages, shown as "First L., Art, N years"). Renders nothing until one exists.
 */
const CourseTestimonials = ({ courseId }: { courseId: number }) => {
	const [items, setItems] = useState<Item[]>([]);
	useEffect(() => {
		let cancelled = false;
		api
			.get('/testimonials', { params: { course_id: courseId } })
			.then((r) => !cancelled && setItems(r.data || []))
			.catch(() => {});
		return () => {
			cancelled = true;
		};
	}, [courseId]);
	if (!items.length) return null;

	return (
		<section className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
			<h2 className='text-xl font-semibold text-gray-900 mb-4'>What students say</h2>
			<ul className='space-y-5'>
				{items.map((t) => (
					<li key={t.id}>
						<blockquote className='text-gray-700 italic'>“{t.testimonial_text}”</blockquote>
						<p className='text-sm text-gray-500 mt-1'>
							— {t.attribution || [t.student_name, t.instructor_context].filter(Boolean).join(', ')}
						</p>
					</li>
				))}
			</ul>
		</section>
	);
};

export default CourseTestimonials;
