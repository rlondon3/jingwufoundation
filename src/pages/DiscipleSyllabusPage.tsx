import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { noindexSeo } from '../seo/routes';
import { safeHtml } from '../utils/safeHtml';
import discipleService, { type HubSyllabus } from '../services/discipleService';

/**
 * One syllabus from the disciples' page, on its own page
 * (/disciples/syllabus/<stage>, opened in a new tab). Uses the code already
 * entered on the disciples' page (kept on this device); without it, points
 * there to enter it.
 */
const DiscipleSyllabusPage = () => {
	const { stage = '' } = useParams();
	const [syllabus, setSyllabus] = useState<HubSyllabus | null>(null);
	const [state, setState] = useState<'loading' | 'ok' | 'locked' | 'missing' | 'failed'>('loading');

	useEffect(() => {
		window.scrollTo(0, 0);
		discipleService
			.openSaved()
			.then((hub) => {
				if (!hub) return setState('locked');
				const s = hub.syllabi.find((x) => x.stage_key.replace(/_/g, '-') === stage);
				if (!s) return setState('missing');
				setSyllabus(s);
				setState('ok');
			})
			.catch(() => setState('failed'));
	}, [stage]);

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo data={noindexSeo(`${syllabus ? `${syllabus.title}: syllabus` : 'Syllabus'} | Jing Wu Pai`)} />
			<div className='max-w-3xl mx-auto px-4 sm:px-6 pt-24 pb-12'>
				<Link to='/disciples' className='inline-flex items-center gap-1.5 text-sm text-primary-700 hover:underline mb-6'>
					<ArrowLeft className='w-4 h-4' /> For disciples
				</Link>
				{state === 'loading' ? (
					<p className='text-gray-500'>Loading…</p>
				) : state === 'locked' ? (
					<div className='bg-white rounded-xl border border-gray-200 shadow-sm p-6'>
						<p className='flex items-center gap-2 font-medium text-gray-900'>
							<Lock className='w-4 h-4 text-amber-700' /> This syllabus is for disciples.
						</p>
						<p className='text-gray-600 mt-2'>
							Enter the access code on the{' '}
							<Link to='/disciples' className='text-primary-700 font-medium hover:underline'>
								disciples' page
							</Link>
							, then open the syllabus again.
						</p>
					</div>
				) : state === 'missing' ? (
					<p className='text-gray-600'>That syllabus isn't on the disciples' page.</p>
				) : state === 'failed' ? (
					<p className='text-red-700'>Could not load the syllabus. Please try again.</p>
				) : (
					syllabus && (
						<article className='bg-white rounded-xl border border-gray-200 shadow-sm p-6 sm:p-10'>
							<h1 className='text-2xl sm:text-3xl font-bold text-gray-900'>{syllabus.title}</h1>
							{syllabus.subtitle && <p className='text-gray-500 mt-1'>{syllabus.subtitle}</p>}
							<div className='mt-6'>
								{syllabus.syllabus ? (
									<div className='article-content' dangerouslySetInnerHTML={{ __html: safeHtml(syllabus.syllabus) }} />
								) : (
									<p className='text-gray-600'>The syllabus hasn't been written yet.</p>
								)}
							</div>
							<p className='text-xs text-gray-500 mt-6'>Last updated {new Date(syllabus.updated_at).toLocaleDateString()}</p>
						</article>
					)
				)}
			</div>
		</div>
	);
};

export default DiscipleSyllabusPage;
