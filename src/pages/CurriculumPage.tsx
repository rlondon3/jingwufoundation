import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { curriculumSeo } from '../seo/routes';
import curriculumService, {
	disciplesSyllabusPath,
	type CurriculumStage,
	type StageKey,
} from '../services/curriculumService';
import { safeHref } from '../utils/safeHtml';

/**
 * The curriculum as a diagram: Basics → Level 1 Neigong, which branches into
 * Taijiquan and Xingyiquan. Level 1 Neigong leads on to both focus tracks
 * (Neigong, Song-style Xingyiquan); Xingyiquan also leads to Song-style.
 * The focus tracks' syllabi open with a code.
 * Text and links come from the admin dashboard (Curriculum card).
 */

/** Where the boxes are, relative to the diagram, to draw the lines between them */
type Box = { cx: number; top: number; bottom: number };

/**
 * The lines: Basics → Level 1 Neigong → Taijiquan and Xingyiquan; Level 1
 * Neigong also runs down the middle to both focus tracks; Xingyiquan runs
 * down to Song-style. Taijiquan has nothing below it.
 */
const Lines = ({ boxes, width, height }: { boxes: Record<string, Box>; width: number; height: number }) => {
	const { basics, neigong_1: n1, taijiquan: tj, xingyiquan: xy, focus_neigong: fn, focus_song_xingyiquan: fs } = boxes;
	if (!basics || !n1 || !tj || !xy || !fn || !fs) return null;
	const mid = n1.cx;
	const y1 = (n1.bottom + Math.min(tj.top, xy.top)) / 2;
	const y2 = (Math.max(tj.bottom, xy.bottom) + Math.min(fn.top, fs.top)) / 2;
	const paths = [
		`M${basics.cx},${basics.bottom} V${n1.top}`,
		// Level 1 Neigong to Taijiquan and Xingyiquan
		`M${mid},${n1.bottom} V${y1} M${tj.cx},${y1} H${xy.cx} M${tj.cx},${y1} V${tj.top} M${xy.cx},${y1} V${xy.top}`,
		// Level 1 Neigong down the middle to both focus tracks
		`M${mid},${y1} V${y2} M${fn.cx},${y2} H${fs.cx} M${fn.cx},${y2} V${fn.top} M${fs.cx},${y2} V${fs.top}`,
		// Xingyiquan to Song-style Xingyiquan
		`M${xy.cx},${xy.bottom} V${y2}`,
	];
	return (
		<svg className='absolute inset-0 pointer-events-none' width={width} height={height} aria-hidden='true'>
			{paths.map((d) => (
				<path key={d} d={d} fill='none' className='stroke-secondary-300' strokeWidth={1.5} />
			))}
		</svg>
	);
};

/** Description cut to this many lines (Tailwind line-clamp classes, written out for the build) */
const CLAMP = { 3: 'line-clamp-3', 7: 'line-clamp-[7]' } as const;

/**
 * One stage. Side-by-side boxes pass `lines` so their descriptions stop at
 * the same length, and stretch to the same height with the links at the bottom.
 */
const StageBox = ({ stage, lines }: { stage?: CurriculumStage; lines?: keyof typeof CLAMP }) => {
	if (!stage) return <div className='rounded-xl bg-white/60 border border-dashed border-gray-300 min-h-[5rem]' />;
	// (relative + bg: the box sits above the lines drawn behind it)
	const internal = stage.link_url?.startsWith('/');
	const linkText = stage.link_label || 'View syllabus';
	return (
		<section
			data-stage={stage.stage_key}
			className={`relative rounded-xl bg-white shadow-sm border p-4 sm:p-5 text-left ${lines ? 'h-full flex flex-col' : ''} ${
				stage.is_protected ? 'border-amber-300' : 'border-gray-200'
			}`}
		>
			<h2 className='text-base sm:text-lg font-semibold text-gray-900 flex items-start gap-2'>
				{stage.is_protected && <Lock className='w-4 h-4 mt-1 shrink-0 text-amber-600' aria-label='Disciples only' />}
				{stage.title}
			</h2>
			{stage.subtitle && <p className='text-sm text-gray-500 mt-0.5'>{stage.subtitle}</p>}
			{stage.description && (
				<div
					className={`article-content text-sm sm:text-base mt-3 ${lines ? `${CLAMP[lines]} [&_*]:my-0` : ''}`}
					// Cleaned by the server when saved
					dangerouslySetInnerHTML={{ __html: stage.description }}
				/>
			)}
			<div className={`mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium ${lines ? 'mt-auto pt-3' : ''}`}>
				{stage.link_url &&
					(internal ? (
						<Link to={stage.link_url} className='inline-flex items-center gap-1 text-secondary-600 hover:underline'>
							{linkText} <ArrowRight className='w-4 h-4' />
						</Link>
					) : (
						<a
							href={safeHref(stage.link_url)}
							target='_blank'
							rel='noopener noreferrer'
							className='inline-flex items-center gap-1 text-secondary-600 hover:underline'
						>
							{linkText} <ArrowRight className='w-4 h-4' />
						</a>
					))}
				{stage.is_protected && stage.has_syllabus && (
					<Link
						to={disciplesSyllabusPath(stage.stage_key)}
						className='inline-flex items-center gap-1 text-amber-700 hover:underline'
					>
						<Lock className='w-3.5 h-3.5' /> Syllabus (access code)
					</Link>
				)}
			</div>
		</section>
	);
};

const CurriculumPage = () => {
	const [stages, setStages] = useState<CurriculumStage[] | null>(null);
	const [error, setError] = useState(false);

	// Braces matter: an effect returning scrollTo's Promise crashes React on unmount
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);
	useEffect(() => {
		curriculumService
			.stages()
			.then(setStages)
			.catch(() => setError(true));
	}, []);

	const by = (key: StageKey) => stages?.find((s) => s.stage_key === key);

	// Measure the boxes (on load and whenever the layout changes) to draw the lines
	const diagram = useRef<HTMLDivElement>(null);
	const [boxes, setBoxes] = useState<Record<string, Box>>({});
	const [size, setSize] = useState({ w: 0, h: 0 });
	useLayoutEffect(() => {
		const el = diagram.current;
		if (!el) return;
		const measure = () => {
			const origin = el.getBoundingClientRect();
			const next: Record<string, Box> = {};
			el.querySelectorAll<HTMLElement>('[data-stage]').forEach((node) => {
				const r = node.getBoundingClientRect();
				next[node.dataset.stage!] = {
					cx: r.left - origin.left + r.width / 2,
					top: r.top - origin.top,
					bottom: r.bottom - origin.top,
				};
			});
			setBoxes(next);
			setSize({ w: origin.width, h: origin.height });
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		el.querySelectorAll('[data-stage]').forEach((node) => observer.observe(node));
		// Also after a window resize or once the fonts have loaded (text can rewrap)
		window.addEventListener('resize', measure);
		document.fonts?.ready.then(measure).catch(() => {});
		return () => {
			observer.disconnect();
			window.removeEventListener('resize', measure);
		};
	}, [stages]);

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo data={curriculumSeo()} />
			<div className='max-w-4xl mx-auto px-3 sm:px-6 pt-24 pb-12'>
				<Link to='/classes' className='inline-flex items-center gap-1 text-sm text-secondary-600 hover:underline mb-4'>
					<ArrowLeft className='w-4 h-4' /> Back to classes
				</Link>
				<h1 className='text-3xl md:text-4xl font-bold text-gray-900 mb-8 text-center'>Curriculum</h1>

				{error ? (
					<p className='text-center text-red-600'>The curriculum couldn't be loaded. Please try again later.</p>
				) : !stages ? (
					<p className='text-center text-gray-500'>Loading…</p>
				) : (
					<div ref={diagram} className='relative text-gray-700'>
						<Lines boxes={boxes} width={size.w} height={size.h} />
						<div className='mx-auto max-w-md'>
							<StageBox stage={by('basics')} />
						</div>
						<div className='mx-auto max-w-md mt-10'>
							<StageBox stage={by('neigong_1')} />
						</div>
						<div className='grid grid-cols-2 gap-8 sm:gap-16 mt-12 items-stretch'>
							<StageBox stage={by('taijiquan')} lines={7} />
							<StageBox stage={by('xingyiquan')} lines={7} />
						</div>
						<div className='grid grid-cols-2 gap-8 sm:gap-16 mt-12 items-stretch'>
							<StageBox stage={by('focus_neigong')} lines={3} />
							<StageBox stage={by('focus_song_xingyiquan')} lines={3} />
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

export default CurriculumPage;
