import { useState, type ReactNode } from 'react';
import {
	ChevronLeft,
	ChevronDown,
	CheckCircle,
	Circle,
	Lock,
	PlayCircle,
	FileText,
	HelpCircle,
	ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Lesson } from '../../types';
import LessonViewer from './LessonViewer';
import { CourseDescription } from '../admin/CourseEditor';
import { safeHtml } from '../../utils/safeHtml';

interface PlayerModule {
	id: string;
	title: string;
	locked?: boolean;
	lessons?: Lesson[];
}

interface CoursePlayerProps {
	course: {
		id: string;
		title: string;
		description?: string;
		prerequisites?: string[];
		learningObjectives?: string[];
		modules: PlayerModule[];
	};
	/** The lessons that can be opened, in order */
	lessons: Lesson[];
	lesson: Lesson;
	userId: string;
	isAdmin: boolean;
	resources: { id: number | string; title: string; description?: string }[];
	onSelect: (lesson: Lesson) => void;
	onMarkComplete: (lessonId: string) => Promise<void> | void;
	onCoursePage: () => void;
	onEdit?: () => void;
	onReview?: () => void;
	/** Extra content for the Course overview tab (e.g. Pass buttons) */
	overviewExtra?: ReactNode;
}

type Tab = 'lesson' | 'overview' | 'resources';

const TypeIcon = ({ type }: { type: Lesson['type'] }) =>
	type === 'video' ? (
		<PlayCircle className='w-3.5 h-3.5' aria-hidden='true' />
	) : type === 'article' ? (
		<FileText className='w-3.5 h-3.5' aria-hidden='true' />
	) : (
		<HelpCircle className='w-3.5 h-3.5' aria-hidden='true' />
	);

const TYPE_LABEL: Record<Lesson['type'], string> = { video: 'Video', article: 'Reading', quiz: 'Quiz' };

const isHtml = (s: string) => /<[a-z][\s\S]*>/i.test(s);

/** "Jan 7" */
const opensOn = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const CoursePlayer = ({
	course,
	lessons,
	lesson,
	userId,
	isAdmin,
	resources,
	onSelect,
	onMarkComplete,
	onCoursePage,
	onEdit,
	onReview,
	overviewExtra,
}: CoursePlayerProps) => {
	const navigate = useNavigate();
	const [closed, setClosed] = useState<Record<string, boolean>>({});

	const index = lessons.findIndex((l) => l.id === lesson.id);
	const next = index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : null;
	const previous = index > 0 ? lessons[index - 1] : null;

	const allInCourse = course.modules.flatMap((m) => m.lessons || []);
	const total = allInCourse.length;
	const done = allInCourse.filter((l) => l.completed).length;
	const pct = total ? Math.round((done * 100) / total) : 0;

	const moduleIndex = course.modules.findIndex((m) => (m.lessons || []).some((l) => l.id === lesson.id));
	const lessonNumber = allInCourse.findIndex((l) => l.id === lesson.id) + 1;
	const position = `Module ${moduleIndex + 1} · Lesson ${lessonNumber} of ${total}`;

	const description = lesson.type === 'video' ? lesson.content.description?.trim() : '';
	const tabs: { id: Tab; label: string }[] = [
		...(description ? [{ id: 'lesson' as Tab, label: 'This lesson' }] : []),
		{ id: 'overview', label: 'Course overview' },
		...(resources.length ? [{ id: 'resources' as Tab, label: 'Resources' }] : []),
	];
	const [picked, setPicked] = useState<Tab>('lesson');
	const tab = tabs.some((t) => t.id === picked) ? picked : tabs[0].id;

	const go = (l: Lesson | null) => {
		if (!l) return;
		setPicked('lesson');
		onSelect(l);
		window.scrollTo({ top: 0, behavior: 'smooth' });
	};

	const completeAndContinue = async () => {
		await onMarkComplete(lesson.id);
		go(next);
	};

	return (
		<div>
			<header className='bg-primary-700 text-white px-4 md:px-6 py-3 flex flex-wrap items-center gap-x-6 gap-y-2'>
				<button
					type='button'
					onClick={onCoursePage}
					className='inline-flex items-center gap-1 min-h-[44px] text-sm text-primary-100 hover:text-white'
				>
					<ChevronLeft className='w-4 h-4' />
					Course page
				</button>
				<p className='m-0 flex-1 min-w-[200px] text-base md:text-lg font-semibold truncate'>{course.title}</p>
				<div className='flex items-center gap-3 flex-1 sm:flex-none sm:w-64'>
					<div
						className='flex-1 h-2 rounded-full bg-white/20 overflow-hidden'
						role='progressbar'
						aria-valuenow={pct}
						aria-valuemin={0}
						aria-valuemax={100}
						aria-label='Course progress'
					>
						<div className='h-2 rounded-full bg-secondary-400' style={{ width: `${pct}%` }} />
					</div>
					<span className='text-sm text-primary-100 whitespace-nowrap'>
						{done} of {total} done
					</span>
				</div>
				{isAdmin && onEdit && (
					<button
						type='button'
						onClick={onEdit}
						className='px-4 min-h-[40px] rounded-lg bg-white text-primary-800 text-sm font-semibold hover:bg-primary-50'
					>
						Edit course
					</button>
				)}
			</header>
			{isAdmin && (
				<p className='m-0 px-4 md:px-6 py-2 bg-yellow-50 border-b border-yellow-200 text-sm text-yellow-800'>
					Admin preview: lessons you complete here aren't saved.
				</p>
			)}

			<div className='flex flex-col lg:flex-row-reverse'>
				<main className='flex-1 min-w-0 p-3 md:p-6'>
					<div className='max-w-5xl mx-auto space-y-6'>
						<LessonViewer
							key={lesson.id}
							lesson={lesson}
							userId={userId}
							position={position}
							nextTitle={next?.title}
							onCompleteAndContinue={completeAndContinue}
							onNext={() => go(next)}
							onPrevious={() => go(previous)}
							onMarkComplete={onMarkComplete}
							hasNext={!!next}
							hasPrevious={!!previous}
							isAdmin={isAdmin}
						/>

						<div>
							<div className='flex flex-wrap gap-1 border-b border-gray-200' role='tablist'>
								{tabs.map((t) => (
									<button
										key={t.id}
										type='button'
										role='tab'
										aria-selected={tab === t.id}
										onClick={() => setPicked(t.id)}
										className={`px-4 min-h-[44px] -mb-px border-b-[3px] text-[15px] ${
											tab === t.id
												? 'border-secondary-700 text-gray-900 font-semibold'
												: 'border-transparent text-gray-600 hover:text-gray-900'
										}`}
									>
										{t.label}
									</button>
								))}
							</div>
							<div className='pt-5' role='tabpanel'>
								{tab === 'lesson' && description && (
									isHtml(description) ? (
										<div
											className='article-content prose max-w-none text-gray-700'
											dangerouslySetInnerHTML={{ __html: safeHtml(description) }}
										/>
									) : (
										<div className='whitespace-pre-wrap text-gray-700 leading-relaxed'>{description}</div>
									)
								)}
								{tab === 'overview' && (
									<div className='space-y-6'>
										{course.description && (
											<section>
												<h2 className='text-lg font-semibold mb-2'>About this course</h2>
												<CourseDescription content={course.description} className='text-gray-600' />
											</section>
										)}
										<div className='grid gap-6 sm:grid-cols-2'>
											{!!course.learningObjectives?.length && (
												<section>
													<h2 className='text-lg font-semibold mb-2'>What you'll learn</h2>
													<ul className='list-disc list-inside space-y-1 text-gray-600'>
														{course.learningObjectives.map((o, i) => (
															<li key={i}>{o}</li>
														))}
													</ul>
												</section>
											)}
											{!!course.prerequisites?.length && (
												<section>
													<h2 className='text-lg font-semibold mb-2'>Prerequisites</h2>
													<ul className='list-disc list-inside space-y-1 text-gray-600'>
														{course.prerequisites.map((p, i) => (
															<li key={i}>{p}</li>
														))}
													</ul>
												</section>
											)}
										</div>
										<div className='flex flex-wrap items-center gap-3'>
											{onReview && (
												<button
													type='button'
													onClick={onReview}
													className='px-4 min-h-[44px] rounded-lg border border-primary-200 bg-white text-primary-800 hover:bg-primary-50'
												>
													Leave a review
												</button>
											)}
											<button
												type='button'
												onClick={onCoursePage}
												className='px-1 min-h-[44px] text-primary-700 underline hover:text-primary-900'
											>
												Full course page
											</button>
										</div>
										{overviewExtra}
									</div>
								)}
								{tab === 'resources' && (
									<div className='space-y-2'>
										{resources.map((r) => (
											<button
												key={r.id}
												type='button'
												onClick={() => navigate(`/app/resources?resource=${r.id}`)}
												className='w-full text-left flex items-start gap-3 p-3 rounded-lg border border-gray-200 bg-white hover:bg-primary-50'
											>
												<ExternalLink className='w-4 h-4 mt-1 text-primary-600 shrink-0' aria-hidden='true' />
												<span>
													<span className='block font-medium text-primary-800'>{r.title}</span>
													{r.description && <span className='block text-sm text-gray-600'>{r.description}</span>}
												</span>
											</button>
										))}
									</div>
								)}
							</div>
						</div>
					</div>
				</main>

				<aside
					className='lg:w-80 shrink-0 bg-white border-t lg:border-t-0 lg:border-r border-gray-200 lg:sticky lg:top-16 lg:self-start lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto'
					aria-label='Course content'
				>
					<div className='px-5 pt-5 pb-3 border-b border-gray-200'>
						<h2 className='m-0 text-base font-semibold'>Course content</h2>
						<p className='m-0 mt-1 text-sm text-gray-500'>{pct}% complete</p>
					</div>
					{course.modules.map((m, mi) => {
						const ls = m.lessons || [];
						const open = !closed[m.id];
						return (
							<div key={m.id} className='border-b border-gray-100'>
								<button
									type='button'
									onClick={() => setClosed((c) => ({ ...c, [m.id]: open }))}
									aria-expanded={open}
									className='w-full flex items-center gap-2 px-5 py-3 min-h-[52px] bg-primary-50 text-left hover:bg-primary-100'
								>
									<span className='flex-1 min-w-0'>
										<span className='flex items-center gap-1.5 text-sm font-semibold text-gray-900'>
											{m.locked && <Lock className='w-3.5 h-3.5 text-gray-400' aria-label='Not open yet' />}
											Module {mi + 1}: {m.title}
										</span>
										<span className='block text-xs text-gray-500 mt-0.5'>
											{ls.filter((l) => l.completed).length} / {ls.length} lessons
										</span>
									</span>
									<ChevronDown
										className={`w-4 h-4 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`}
										aria-hidden='true'
									/>
								</button>
								{open &&
									ls.map((l) => {
										const current = l.id === lesson.id;
										const n = allInCourse.findIndex((x) => x.id === l.id) + 1;
										return (
											<button
												key={l.id}
												type='button'
												disabled={l.locked}
												onClick={() => go(l)}
												aria-current={current ? 'step' : undefined}
												className={`w-full flex items-start gap-3 pl-4 pr-4 py-2.5 min-h-[52px] text-left border-l-[3px] ${
													current
														? 'bg-secondary-50 border-secondary-700'
														: 'border-transparent hover:bg-gray-50'
												} disabled:opacity-60 disabled:cursor-default disabled:hover:bg-transparent`}
											>
												<span className='mt-0.5 shrink-0'>
													{l.locked ? (
														<Lock className='w-5 h-5 text-gray-400' aria-label='Not open yet' />
													) : l.completed ? (
														<CheckCircle className='w-5 h-5 text-green-600' aria-label='Completed' />
													) : (
														<Circle className='w-5 h-5 text-gray-300' aria-label='Not completed' />
													)}
												</span>
												<span className='min-w-0'>
													<span className={`block text-sm text-gray-900 ${current ? 'font-semibold' : ''}`}>
														{n}. {l.title}
													</span>
													<span className='flex items-center gap-1.5 text-xs text-gray-500 mt-0.5'>
														<TypeIcon type={l.type} />
														{TYPE_LABEL[l.type] || l.type}
														{l.type === 'video' && l.duration ? ` · ${l.duration}` : ''}
														{l.locked && l.opensAt ? ` · Opens ${opensOn(l.opensAt)}` : ''}
														{l.locked && l.afterSwitch ? ' · New since you switched' : ''}
													</span>
												</span>
											</button>
										);
									})}
							</div>
						);
					})}
				</aside>
			</div>
		</div>
	);
};

export default CoursePlayer;
