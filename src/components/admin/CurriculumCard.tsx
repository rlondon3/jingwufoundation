import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Lock, Map as MapIcon, ScrollText } from 'lucide-react';
import RichTextEditor from '../common/LazyRichTextEditor';
import { useToast } from '../../contexts/ToastContext';
import classService, { type Class } from '../../services/classService';
import { CLASS_DOCUMENTS, classDocumentPath } from '../../utils/classDocuments';
import curriculumService, {
	CURRICULUM_PATH,
	curriculumError,
	protectedStagePath,
	type AdminCurriculumStage,
} from '../../services/curriculumService';
import { ADMIN_SYLLABI_PATH, adminSyllabusPath } from '../../services/syllabusService';

/**
 * Admin: the curriculum page's boxes. Each has a title, a line under it,
 * text, and a link (any page). A box's syllabus is linked in admin >
 * Syllabus; when it has one, its link goes to that syllabus. The two focus
 * tracks' syllabi open with an access code, set here.
 */

interface Draft {
	title: string;
	subtitle: string;
	description: string;
	link_url: string;
	link_label: string;
}

const draftOf = (s: AdminCurriculumStage): Draft => ({
	title: s.title,
	subtitle: s.subtitle || '',
	description: s.description || '',
	link_url: s.own_link_url || '',
	link_label: s.link_label || '',
});

const input = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm';

const StageEditor = ({
	stage,
	documents,
	onSaved,
}: {
	stage: AdminCurriculumStage;
	documents: { url: string; label: string }[];
	onSaved: (s: AdminCurriculumStage) => void;
}) => {
	const { showToast } = useToast();
	const [draft, setDraft] = useState<Draft>(() => draftOf(stage));
	const [saving, setSaving] = useState(false);
	const [code, setCode] = useState('');
	const [codeSetAt, setCodeSetAt] = useState(stage.code_set_at);
	const changed = JSON.stringify(draft) !== JSON.stringify(draftOf(stage));
	const set = (changes: Partial<Draft>) => setDraft((d) => ({ ...d, ...changes }));
	const known = documents.some((d) => d.url === draft.link_url);

	const save = async () => {
		setSaving(true);
		try {
			const saved = await curriculumService.save(stage.stage_key, draft);
			onSaved(saved);
			showToast(`${saved.title} saved`, 'success');
		} catch (error) {
			showToast(curriculumError(error, 'Could not save'), 'error');
		} finally {
			setSaving(false);
		}
	};

	const saveCode = async () => {
		try {
			const { code_set_at } = await curriculumService.setCode(stage.stage_key, code.trim());
			setCodeSetAt(code_set_at);
			onSaved({ ...stage, has_code: true, code_set_at });
			setCode('');
			showToast(codeSetAt ? 'New code set: the old one no longer works' : 'Code set', 'success');
		} catch (error) {
			showToast(curriculumError(error, 'Could not set the code'), 'error');
		}
	};

	return (
		<div className='space-y-3'>
			<div className='grid sm:grid-cols-2 gap-3'>
				<label className='text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>Title</span>
					<input value={draft.title} onChange={(e) => set({ title: e.target.value })} className={input} />
				</label>
				<label className='text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>Line under the title (optional)</span>
					<input value={draft.subtitle} onChange={(e) => set({ subtitle: e.target.value })} className={input} />
				</label>
			</div>

			<div className='text-sm'>
				<span className='block font-medium text-gray-700 mb-1'>Text in the box</span>
				<RichTextEditor
					value={draft.description}
					onChange={(html: string) => set({ description: html })}
					label='Text in the box'
					placeholder='What this stage covers, who it is for…'
				/>
			</div>

			{/* The syllabus is linked in admin > Syllabus */}
			<p className='text-sm text-gray-700 flex flex-wrap items-center gap-x-2 gap-y-1'>
				<ScrollText className='w-4 h-4 text-gray-500' />
				{stage.syllabus_id ? (
					<>
						Syllabus: <span className='font-medium'>{stage.syllabus_title}</span>
						<Link to={adminSyllabusPath(stage.syllabus_id)} className='text-secondary-700 underline'>
							Edit in Syllabus
						</Link>
					</>
				) : (
					<>
						No syllabus.
						<Link to={ADMIN_SYLLABI_PATH} className='text-secondary-700 underline'>
							Link one in Syllabus
						</Link>
					</>
				)}
			</p>

			<div className='grid sm:grid-cols-2 gap-3'>
				<label className='text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>
						{stage.syllabus_id && !stage.is_protected ? 'Link (its syllabus is used instead)' : 'Link'}
					</span>
					<select
						value={known ? draft.link_url : draft.link_url ? '__other' : ''}
						onChange={(e) => {
							const v = e.target.value;
							if (v === '__other') set({ link_url: draft.link_url && !known ? draft.link_url : '/' });
							else set({ link_url: v });
						}}
						className={input}
					>
						<option value=''>No link</option>
						{documents.map((d) => (
							<option key={d.url} value={d.url}>
								{d.label}
							</option>
						))}
						<option value='__other'>Another page or website…</option>
					</select>
					{draft.link_url && !known && (
						<input
							value={draft.link_url}
							onChange={(e) => set({ link_url: e.target.value })}
							placeholder='/classes or https://…'
							className={`${input} mt-2`}
						/>
					)}
				</label>
				<label className='text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>Link text</span>
					<input
						value={draft.link_label}
						onChange={(e) => set({ link_label: e.target.value })}
						placeholder='View syllabus'
						className={input}
						disabled={!draft.link_url && !(stage.syllabus_id && !stage.is_protected)}
					/>
				</label>
			</div>

			{stage.is_protected && (
				<div className='rounded-lg border border-amber-200 bg-amber-50/50 p-3 space-y-3'>
					<p className='text-sm font-medium text-amber-800 flex items-center gap-1.5'>
						<Lock className='w-4 h-4' /> Disciples only: the syllabus opens with the access code
					</p>
					<div className='flex flex-wrap items-end gap-2'>
						<label className='text-sm flex-1 min-w-[12rem]'>
							<span className='block font-medium text-gray-700 mb-1'>
								{codeSetAt ? 'Change the access code' : 'Set the access code'}
							</span>
							<input
								value={code}
								onChange={(e) => setCode(e.target.value)}
								placeholder='At least 4 characters'
								autoComplete='off'
								className={input}
							/>
						</label>
						<button
							type='button'
							onClick={saveCode}
							disabled={code.trim().length < 4}
							className='px-3 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium disabled:opacity-50'
						>
							{codeSetAt ? 'Change code' : 'Set code'}
						</button>
					</div>
					<p className='text-xs text-gray-600'>
						{codeSetAt
							? `Code set ${new Date(codeSetAt).toLocaleDateString()}. It isn't shown again; changing it locks out everyone who used the old one.`
							: 'No code yet: no one can open this syllabus until you set one.'}{' '}
						<a
							href={protectedStagePath(stage.stage_key)}
							target='_blank'
							rel='noopener noreferrer'
							className='text-secondary-700 underline'
						>
							Open the disciples' page
						</a>
					</p>
				</div>
			)}

			<div className='flex justify-end gap-2'>
				<button
					type='button'
					onClick={() => setDraft(draftOf(stage))}
					disabled={!changed || saving}
					className='px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-40'
				>
					Undo changes
				</button>
				<button
					type='button'
					onClick={save}
					disabled={!changed || saving || !draft.title.trim()}
					className='px-4 py-2 rounded-lg bg-secondary-500 text-white text-sm font-medium hover:bg-secondary-600 disabled:opacity-50'
				>
					{saving ? 'Saving…' : 'Save'}
				</button>
			</div>
		</div>
	);
};

const CurriculumCard = () => {
	const { showToast } = useToast();
	const [stages, setStages] = useState<AdminCurriculumStage[]>([]);
	const [classes, setClasses] = useState<Class[]>([]);
	const [open, setOpen] = useState<string | null>(null);

	useEffect(() => {
		curriculumService
			.adminStages()
			.then(setStages)
			.catch(() => showToast('Could not load the curriculum', 'error'));
		classService
			.getAllClasses()
			.then(setClasses)
			.catch(() => {});
	}, [showToast]);

	// Every class rubric, to link a box to (syllabi are linked in admin > Syllabus)
	const documents = useMemo(
		() =>
			classes.flatMap((c) =>
				CLASS_DOCUMENTS.filter((d) => d.kind !== 'syllabus' && c[d.column]).map((d) => ({
					url: classDocumentPath(c.id, d.kind),
					label: `${c.class_name}: ${d.label}`,
				}))
			),
		[classes]
	);

	return (
		<div className='bg-white rounded-xl shadow-lg p-6 mb-8'>
			<div className='flex flex-wrap items-center justify-between gap-3 mb-1'>
				<div className='flex items-center gap-2'>
					<MapIcon className='w-5 h-5 text-primary-600' />
					<h2 className='text-lg font-semibold text-gray-900'>Curriculum</h2>
				</div>
				<a
					href={CURRICULUM_PATH}
					target='_blank'
					rel='noopener noreferrer'
					className='inline-flex items-center gap-1 text-sm text-secondary-700 hover:underline'
				>
					View the page <ExternalLink className='w-3.5 h-3.5' />
				</a>
			</div>
			<p className='text-sm text-gray-500 mb-4'>
				The boxes in the curriculum diagram. Click one to edit its text and link.
			</p>
			<ul className='divide-y border rounded-lg'>
				{stages.map((s) => (
					<li key={s.stage_key}>
						<button
							type='button'
							onClick={() => setOpen(open === s.stage_key ? null : s.stage_key)}
							className='w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-gray-50'
							aria-expanded={open === s.stage_key}
						>
							<span className='font-medium text-gray-900 flex items-center gap-2'>
								{s.is_protected && <Lock className='w-4 h-4 text-amber-600' />}
								{s.title}
							</span>
							<span className='text-xs text-gray-500 text-right'>
								{[
									s.description ? 'text' : 'no text',
									s.has_syllabus ? 'syllabus' : 'no syllabus',
									...(s.is_protected ? [s.has_code ? 'code set' : 'no code'] : [s.link_url ? 'link' : 'no link']),
								].join(' · ')}
							</span>
						</button>
						{open === s.stage_key && (
							<div className='px-4 pb-4'>
								<StageEditor
									stage={s}
									documents={documents}
									onSaved={(saved) => setStages((all) => all.map((x) => (x.stage_key === saved.stage_key ? saved : x)))}
								/>
							</div>
						)}
					</li>
				))}
			</ul>
		</div>
	);
};

export default CurriculumCard;
