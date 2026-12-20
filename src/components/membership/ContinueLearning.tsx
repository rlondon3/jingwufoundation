import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap, PlayCircle } from 'lucide-react';
import api from '../../services/api';
import { formatDate, PassCourseChoice } from '../../services/membershipService';

type Stop =
	| {
			kind: 'course' | 'series';
			course_id: number;
			title: string;
			lesson: { id: number; title: string } | null;
			lessons_done: number;
			lessons_total: number;
			opened_at: string | null;
	  }
	| { kind: 'ebook'; id: number; title: string; opened_at: string };

/** Records that the member opened a lesson or an ebook (for "pick up where you left off") */
export const recordOpened = (kind: 'lesson' | 'ebook', id: number | string) => {
	api.post('/me/activity', { kind, id: Number(id) }).catch(() => {
		/* not worth bothering anyone about */
	});
};

const ICON = { course: GraduationCap, series: PlayCircle, ebook: BookOpen };
const LABEL = { course: 'Course', series: 'Series', ebook: 'Ebook' };

/**
 * The Series Pass card's quick navigation: where to pick up. Monthly: the
 * chosen course and the last ebook; yearly: the last series, course and ebook.
 */
const ContinueLearning = ({ monthlyCourse }: { monthlyCourse?: PassCourseChoice }) => {
	const [items, setItems] = useState<Stop[] | null>(null);
	useEffect(() => {
		api
			.get('/me/continue')
			.then((r) => setItems(r.data.items))
			.catch(() => setItems([]));
	}, []);
	if (!items?.length) return null;

	return (
		<div className='mt-4'>
			<p className='m-0 mb-2 text-sm font-semibold text-primary-900'>Pick up where you left off</p>
			<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
				{items.map((item, i) => {
					const Icon = ICON[item.kind];
					const to =
						item.kind === 'ebook'
							? `/app/resources?open=${item.id}`
							: `/app/course/${item.course_id}${item.lesson ? `?lesson=${item.lesson.id}` : ''}`;
					const chosen = item.kind !== 'ebook' && monthlyCourse?.course_id === item.course_id ? monthlyCourse : undefined;
					return (
						<Link
							key={`${item.kind}-${item.kind === 'ebook' ? item.id : item.course_id}`}
							to={to}
							className={`group flex flex-col rounded-lg border bg-white p-3 no-underline transition-shadow hover:shadow-md ${
								i === 0 ? 'border-secondary-300' : 'border-gray-200'
							}`}
						>
							<span className='flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-secondary-700'>
								<Icon className='h-4 w-4' />
								{chosen ? 'Your course' : item.kind === 'ebook' ? 'Last ebook' : LABEL[item.kind]}
							</span>
							<span className='mt-1 font-semibold text-gray-900 group-hover:text-primary-700 line-clamp-2'>{item.title}</span>
							{item.kind !== 'ebook' && (
								<span className='mt-1 text-sm text-gray-600'>
									{item.lesson ? (
										<>
											{item.opened_at ? 'Continue' : 'Start'}: {item.lesson.title}
										</>
									) : (
										'Open the course'
									)}
								</span>
							)}
							{item.kind !== 'ebook' && (
								<span className='mt-auto pt-2 text-xs text-gray-500'>
									{chosen
										? `${Math.min(chosen.released_modules, chosen.module_count)} of ${chosen.module_count} modules open${
												chosen.next_release_at && chosen.released_modules < chosen.module_count
													? ` · next on ${formatDate(chosen.next_release_at)}`
													: ''
											}`
										: `${item.lessons_done} of ${item.lessons_total} lessons done`}
								</span>
							)}
							{item.kind === 'ebook' && <span className='mt-1 text-sm text-gray-600'>Keep reading</span>}
						</Link>
					);
				})}
			</div>
		</div>
	);
};

export default ContinueLearning;
