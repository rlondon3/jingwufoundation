import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { noindexSeo } from '../seo/routes';
import curriculumService, {
	CURRICULUM_PATH,
	codeLocked,
	curriculumError,
	disciplesSyllabusPath,
	stageKeyFromSlug,
	type ProtectedSyllabus,
} from '../services/curriculumService';

/**
 * A curriculum stage's syllabus (/curriculum/<stage>). A public stage's shows
 * straight away. A focus track's is for disciples: it asks for the code the
 * admin set, remembered on this device until the code is changed.
 */
const ProtectedSyllabusPage = () => {
	const { stage: slug = '' } = useParams();
	const key = stageKeyFromSlug(slug);
	const [syllabus, setSyllabus] = useState<ProtectedSyllabus | null>(null);
	const [checking, setChecking] = useState(true);
	const [code, setCode] = useState('');
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	// Today's tries for the code are used up (5 wrong codes per IP per day)
	const [locked, setLocked] = useState(false);
	// A public stage with no syllabus linked: nothing to ask a code for
	const [missing, setMissing] = useState(false);
	// A focus track's syllabus: it's on the disciples' page now
	const [toDisciples, setToDisciples] = useState(false);

	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);
	useEffect(() => {
		setChecking(true);
		curriculumService
			.openSaved(key)
			.then(async (s) => {
				if (s?.is_protected) return setToDisciples(true);
				setSyllabus(s);
				if (s) return;
				const stage = (await curriculumService.stages().catch(() => [])).find((x) => x.stage_key === key);
				if (!stage?.is_protected) return setMissing(true);
				setToDisciples(true);
			})
			.catch(() => setError('The syllabus could not be loaded. Please try again later.'))
			.finally(() => setChecking(false));
	}, [key]);

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!code.trim()) return;
		setBusy(true);
		setError('');
		try {
			setSyllabus(await curriculumService.unlock(key, code.trim()));
		} catch (err) {
			setError(curriculumError(err, 'That did not work. Please try again.'));
			if (codeLocked(err)) setLocked(true);
		} finally {
			setBusy(false);
		}
	};

	if (toDisciples) return <Navigate to={disciplesSyllabusPath(key)} replace />;

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo data={noindexSeo(syllabus ? `${syllabus.title} | Jing Wu Pai` : 'Curriculum | Jing Wu Pai')} />
			<div className='max-w-3xl mx-auto px-4 sm:px-6 pt-24 pb-12'>
				<Link to={CURRICULUM_PATH} className='inline-flex items-center gap-1 text-sm text-secondary-600 hover:underline mb-8'>
					<ArrowLeft className='w-4 h-4' /> Curriculum
				</Link>

				{checking ? (
					<p className='text-gray-500'>Loading…</p>
				) : syllabus ? (
					<>
						<h1 className='text-3xl md:text-4xl font-bold text-gray-900'>{syllabus.title}</h1>
						{syllabus.subtitle && <p className='text-gray-500 mt-1'>{syllabus.subtitle}</p>}
						{syllabus.syllabus ? (
							<article
								className='article-content mt-8 bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8'
								// Cleaned by the server when saved
								dangerouslySetInnerHTML={{ __html: syllabus.syllabus }}
							/>
						) : (
							<p className='mt-8 text-gray-600'>The syllabus hasn't been written yet.</p>
						)}
						<p className='text-xs text-gray-500 mt-3'>
							Last updated {new Date(syllabus.updated_at).toLocaleDateString()}
						</p>
					</>
				) : missing ? (
					<p className='text-gray-600'>This syllabus isn't available.</p>
				) : locked ? (
					<div className='max-w-sm mx-auto bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center'>
						<Lock className='w-8 h-8 mx-auto text-gray-400 mb-3' />
						<h1 className='text-xl font-semibold text-gray-900 mb-1'>For disciples</h1>
						<p className='text-sm text-gray-600'>
							You've used today's tries for the access code. You can try again tomorrow.
						</p>
					</div>
				) : (
					<form onSubmit={submit} className='max-w-sm mx-auto bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center'>
						<Lock className='w-8 h-8 mx-auto text-amber-600 mb-3' />
						<h1 className='text-xl font-semibold text-gray-900 mb-1'>For disciples</h1>
						<p className='text-sm text-gray-600 mb-4'>Enter the access code you were given.</p>
						<input
							value={code}
							onChange={(e) => setCode(e.target.value)}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg mb-3 text-center'
							aria-label='Access code'
							autoComplete='off'
							autoFocus
						/>
						{error && <p className='text-sm text-red-600 mb-3'>{error}</p>}
						<button
							type='submit'
							disabled={busy || !code.trim()}
							className='w-full px-4 py-2 rounded-lg bg-secondary-500 text-white font-medium hover:bg-secondary-600 disabled:opacity-50'
						>
							{busy ? 'Checking…' : 'Open syllabus'}
						</button>
					</form>
				)}
			</div>
		</div>
	);
};

export default ProtectedSyllabusPage;
