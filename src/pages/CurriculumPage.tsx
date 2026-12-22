import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { curriculumSeo } from '../seo/routes';
import curriculumService, {
	protectedStagePath,
	type CurriculumStage,
	type StageKey,
} from '../services/curriculumService';

/**
 * The curriculum as a diagram: Basics → Level 1 Neigong, which branches into
 * Taijiquan and Xingyiquan; completing either leads to the focus tracks
 * (Neigong, Song-style Xingyiquan), whose syllabi open with a code.
 * Text and links come from the admin dashboard (Curriculum card).
 */

/** A vertical connector between rows */
const Down = () => <div className='mx-auto h-8 w-px bg-secondary-300' aria-hidden='true' />;

/** Connector from one box to two: down, across between the column centres, down */
const Split = () => (
	<div aria-hidden='true'>
		<div className='mx-auto h-6 w-px bg-secondary-300' />
		<div className='mx-[25%] h-px bg-secondary-300' />
		<div className='grid grid-cols-2'>
			<div className='mx-auto h-6 w-px bg-secondary-300' />
			<div className='mx-auto h-6 w-px bg-secondary-300' />
		</div>
	</div>
);

/** Two boxes to two: down from each, joined across, down to each */
const Join = ({ label }: { label: string }) => (
	<div aria-hidden='true'>
		<div className='grid grid-cols-2'>
			<div className='mx-auto h-6 w-px bg-secondary-300' />
			<div className='mx-auto h-6 w-px bg-secondary-300' />
		</div>
		<div className='relative mx-[25%] h-px bg-secondary-300'>
			<span className='absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gray-50 px-3 text-xs sm:text-sm text-gray-500 whitespace-nowrap'>
				{label}
			</span>
		</div>
		<div className='grid grid-cols-2'>
			<div className='mx-auto h-6 w-px bg-secondary-300' />
			<div className='mx-auto h-6 w-px bg-secondary-300' />
		</div>
	</div>
);

const StageBox = ({ stage }: { stage?: CurriculumStage }) => {
	if (!stage) return <div className='rounded-xl bg-white/60 border border-dashed border-gray-300 min-h-[5rem]' />;
	const internal = stage.link_url?.startsWith('/');
	const linkText = stage.link_label || 'View syllabus';
	return (
		<section
			className={`h-full rounded-xl bg-white shadow-sm border p-4 sm:p-5 text-left ${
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
					className='article-content text-sm sm:text-base mt-3'
					// Cleaned by the server when saved
					dangerouslySetInnerHTML={{ __html: stage.description }}
				/>
			)}
			<div className='mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium'>
				{stage.link_url &&
					(internal ? (
						<Link to={stage.link_url} className='inline-flex items-center gap-1 text-secondary-600 hover:underline'>
							{linkText} <ArrowRight className='w-4 h-4' />
						</Link>
					) : (
						<a
							href={stage.link_url}
							target='_blank'
							rel='noopener noreferrer'
							className='inline-flex items-center gap-1 text-secondary-600 hover:underline'
						>
							{linkText} <ArrowRight className='w-4 h-4' />
						</a>
					))}
				{stage.is_protected && stage.has_syllabus && (
					<Link
						to={protectedStagePath(stage.stage_key)}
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

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo data={curriculumSeo()} />
			<div className='max-w-4xl mx-auto px-3 sm:px-6 py-12'>
				<h1 className='text-3xl md:text-4xl font-bold text-gray-900 mb-8 text-center'>Curriculum</h1>

				{error ? (
					<p className='text-center text-red-600'>The curriculum couldn't be loaded. Please try again later.</p>
				) : !stages ? (
					<p className='text-center text-gray-500'>Loading…</p>
				) : (
					<div className='text-gray-700'>
						<div className='mx-auto max-w-md'>
							<StageBox stage={by('basics')} />
						</div>
						<Down />
						<div className='mx-auto max-w-md'>
							<StageBox stage={by('neigong_1')} />
						</div>
						<Split />
						<div className='grid grid-cols-2 gap-3 sm:gap-6'>
							<StageBox stage={by('taijiquan')} />
							<StageBox stage={by('xingyiquan')} />
						</div>
						<Join label='On completing either' />
						<div className='grid grid-cols-2 gap-3 sm:gap-6'>
							<StageBox stage={by('focus_neigong')} />
							<StageBox stage={by('focus_song_xingyiquan')} />
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

export default CurriculumPage;
