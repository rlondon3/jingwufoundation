import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, FileText, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import RichTextEditor from '../components/common/LazyRichTextEditor';
import { useToast } from '../contexts/ToastContext';
import { classDocumentPath } from '../utils/classDocuments';
import { disciplesSyllabusPath, protectedStagePath, type StageKey } from '../services/curriculumService';
import syllabusService, {
	syllabusError,
	type ClassTarget,
	type StageTarget,
	type SyllabusSummary,
} from '../services/syllabusService';

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm';

interface Draft {
	title: string;
	content: string;
	class_ids: number[];
	stage_keys: StageKey[];
}

/**
 * One syllabus: its title, text and where it's shown. A focus track's
 * syllabus is for disciples only, so it can't be shown anywhere public too.
 */
const SyllabusEditor = ({
	id,
	classes,
	stages,
	onDone,
}: {
	/** null: a new syllabus */
	id: number | null;
	classes: ClassTarget[];
	stages: StageTarget[];
	onDone: (changed: boolean) => void;
}) => {
	const { showToast } = useToast();
	const [draft, setDraft] = useState<Draft | null>(id ? null : { title: '', content: '', class_ids: [], stage_keys: [] });
	const [original, setOriginal] = useState('');
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (!id) return;
		syllabusService
			.get(id)
			.then((s) => {
				const d = {
					title: s.title,
					content: s.content || '',
					class_ids: s.classes.map((c) => c.id),
					stage_keys: s.stages.map((st) => st.stage_key),
				};
				setDraft(d);
				setOriginal(JSON.stringify(d));
			})
			.catch((e) => {
				showToast(syllabusError(e, 'Could not open the syllabus'), 'error');
				onDone(false);
			});
	}, [id, showToast, onDone]);

	if (!draft) return <p className='text-sm text-gray-500 py-6'>Loading…</p>;

	const set = (changes: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...changes } : d));
	const changed = JSON.stringify(draft) !== (id ? original : JSON.stringify({ title: '', content: '', class_ids: [], stage_keys: [] }));
	const protectedKeys = new Set(stages.filter((s) => s.is_protected).map((s) => s.stage_key));
	const forDisciples = draft.stage_keys.some((k) => protectedKeys.has(k));
	const isPublic = draft.class_ids.length > 0 || draft.stage_keys.some((k) => !protectedKeys.has(k));

	const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

	const save = async () => {
		setSaving(true);
		try {
			const fields = { ...draft, title: draft.title.trim() };
			if (id) await syllabusService.update(id, fields);
			else await syllabusService.create(fields);
			showToast(id ? 'Syllabus saved' : 'Syllabus created', 'success');
			onDone(true);
		} catch (e) {
			showToast(syllabusError(e, 'Could not save the syllabus'), 'error');
		} finally {
			setSaving(false);
		}
	};

	const cancel = () => {
		if (changed && !window.confirm('Close without saving your changes?')) return;
		onDone(false);
	};

	/** "now: Other syllabus" when linking would move it from another syllabus */
	const elsewhere = (t: { syllabus_id: number | null; syllabus_title: string | null }) =>
		t.syllabus_id && t.syllabus_id !== id ? (
			<span className='text-xs text-amber-700'> (now: {t.syllabus_title}; it will switch to this one)</span>
		) : null;

	return (
		<div className='bg-white rounded-lg shadow-sm p-6 mb-6 space-y-4' aria-label='Syllabus editor'>
			<h2 className='text-lg font-semibold text-gray-900'>{id ? 'Edit syllabus' : 'New syllabus'}</h2>
			<label className='block text-sm'>
				<span className='block font-medium text-gray-700 mb-1'>Title</span>
				<input
					value={draft.title}
					onChange={(e) => set({ title: e.target.value })}
					placeholder='e.g. Xingyiquan Syllabus'
					className={inputClass}
				/>
			</label>
			<div className='text-sm'>
				<span className='block font-medium text-gray-700 mb-1'>Syllabus</span>
				<RichTextEditor
					value={draft.content}
					onChange={(html: string) => set({ content: html })}
					label='Syllabus'
					placeholder='Week by week, what students will learn, what to bring…'
				/>
			</div>

			<div className='grid md:grid-cols-2 gap-4'>
				<fieldset className='border rounded-lg p-3'>
					<legend className='px-1 text-sm font-medium text-gray-700'>Show on these classes</legend>
					{classes.length === 0 ? (
						<p className='text-sm text-gray-500'>No classes yet.</p>
					) : (
						<ul className='space-y-1.5'>
							{classes.map((c) => (
								<li key={c.id}>
									<label className={`flex items-start gap-2 text-sm ${forDisciples ? 'opacity-50' : ''}`}>
										<input
											type='checkbox'
											className='mt-0.5'
											checked={draft.class_ids.includes(c.id)}
											disabled={forDisciples}
											onChange={() => set({ class_ids: toggle(draft.class_ids, c.id) })}
										/>
										<span>
											{c.class_name}
											{!c.is_published && <span className='text-xs text-gray-500'> (not published)</span>}
											{elsewhere(c)}
										</span>
									</label>
								</li>
							))}
						</ul>
					)}
				</fieldset>
				<fieldset className='border rounded-lg p-3'>
					<legend className='px-1 text-sm font-medium text-gray-700'>Show on the curriculum</legend>
					<ul className='space-y-1.5'>
						{stages.map((s) => {
							const off = s.is_protected ? isPublic : forDisciples;
							return (
								<li key={s.stage_key}>
									<label className={`flex items-start gap-2 text-sm ${off ? 'opacity-50' : ''}`}>
										<input
											type='checkbox'
											className='mt-0.5'
											checked={draft.stage_keys.includes(s.stage_key)}
											disabled={off}
											onChange={() => set({ stage_keys: toggle(draft.stage_keys, s.stage_key) })}
										/>
										<span>
											{s.is_protected && <Lock className='inline w-3.5 h-3.5 text-amber-600 mr-1 -mt-0.5' />}
											{s.title}
											{s.is_protected && <span className='text-xs text-amber-700'> (disciples only, with the access code)</span>}
											{elsewhere(s)}
										</span>
									</label>
								</li>
							);
						})}
					</ul>
				</fieldset>
			</div>
			<p className='text-xs text-gray-500'>
				A focus track's syllabus is for disciples only, so it can't also be shown on a class or a public stage.
			</p>

			<div className='flex justify-end gap-2'>
				<button type='button' onClick={cancel} className='px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100'>
					Cancel
				</button>
				<button
					type='button'
					onClick={save}
					disabled={saving || !draft.title.trim() || (!!id && !changed)}
					className='px-4 py-2 rounded-lg bg-secondary-500 text-white text-sm font-medium hover:bg-secondary-600 disabled:opacity-50'
				>
					{saving ? 'Saving…' : id ? 'Save' : 'Create syllabus'}
				</button>
			</div>
		</div>
	);
};

/** Where a syllabus is shown, each a link to the public page */
const Shown = ({ s }: { s: SyllabusSummary }) => {
	const items = [
		...s.classes.map((c) => ({
			key: `c${c.id}`,
			label: `${c.class_name}${c.is_published ? '' : ' (not published)'}`,
			href: c.is_published ? classDocumentPath(c.id, 'syllabus') : null,
			locked: false,
		})),
		...s.stages.map((st) => ({
			key: st.stage_key,
			label: `Curriculum: ${st.title}`,
			href: st.is_protected ? disciplesSyllabusPath(st.stage_key) : protectedStagePath(st.stage_key),
			locked: st.is_protected,
		})),
	];
	if (!items.length) return <span className='text-gray-400'>Not shown anywhere yet</span>;
	return (
		<ul className='flex flex-wrap gap-1.5'>
			{items.map((i) => (
				<li key={i.key}>
					{i.href ? (
						<a
							href={i.href}
							target='_blank'
							rel='noopener noreferrer'
							className='inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs hover:bg-gray-200'
						>
							{i.locked && <Lock className='w-3 h-3 text-amber-600' />}
							{i.label}
							<ExternalLink className='w-3 h-3' />
						</a>
					) : (
						<span className='inline-flex px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-xs'>{i.label}</span>
					)}
				</li>
			))}
		</ul>
	);
};

/**
 * Admin > Syllabus: every syllabus, written once and shown on the classes and
 * curriculum stages it's linked to.
 */
const AdminSyllabiPage = () => {
	const { showToast } = useToast();
	const [params, setParams] = useSearchParams();
	const [data, setData] = useState<Awaited<ReturnType<typeof syllabusService.list>> | null>(null);

	const load = useCallback(
		() =>
			syllabusService
				.list()
				.then(setData)
				.catch((e) => showToast(syllabusError(e, 'Could not load the syllabi'), 'error')),
		[showToast]
	);
	useEffect(() => {
		load();
	}, [load]);

	// ?edit=<id> or ?new=1 opens the editor (links from Class Management and the Curriculum card)
	const editId = params.get('edit') ? Number(params.get('edit')) : null;
	const creating = params.get('new') === '1';
	const close = useCallback(
		(changed: boolean) => {
			setParams({}, { replace: true });
			if (changed) load();
		},
		[setParams, load]
	);

	const remove = async (s: SyllabusSummary) => {
		const where = s.classes.length + s.stages.length;
		if (!window.confirm(`Delete "${s.title}"?${where ? ' The classes and curriculum stages showing it will have no syllabus.' : ''}`)) return;
		try {
			await syllabusService.remove(s.id);
			showToast('Syllabus deleted', 'success');
			load();
		} catch (e) {
			showToast(syllabusError(e, 'Could not delete the syllabus'), 'error');
		}
	};

	return (
		<div className='min-h-screen bg-gray-50'>
			<div className='max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
				<div className='bg-white rounded-lg shadow-sm p-6 mb-6 flex flex-wrap items-start justify-between gap-4'>
					<div>
						<h1 className='text-2xl font-bold text-gray-900 flex items-center gap-2'>
							<FileText className='w-6 h-6' />
							Syllabus
						</h1>
						<p className='text-gray-600'>Write each syllabus once, then show it on classes and on the curriculum.</p>
					</div>
					{!creating && !editId && (
						<button
							type='button'
							onClick={() => setParams({ new: '1' })}
							className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium'
						>
							<Plus className='w-4 h-4' /> New syllabus
						</button>
					)}
				</div>

				{data && (creating || editId) && (
					<SyllabusEditor key={editId ?? 'new'} id={editId} classes={data.classes} stages={data.stages} onDone={close} />
				)}

				<div className='bg-white rounded-lg shadow-sm overflow-hidden'>
					{!data ? (
						<p className='p-6 text-gray-500'>Loading…</p>
					) : data.syllabi.length === 0 ? (
						<p className='p-6 text-gray-500'>No syllabi yet.</p>
					) : (
						<ul className='divide-y'>
							{data.syllabi.map((s) => (
								<li key={s.id} className={`p-4 flex flex-wrap items-start justify-between gap-3 ${s.id === editId ? 'bg-secondary-50' : ''}`}>
									<div className='min-w-0 space-y-1.5'>
										<p className='font-medium text-gray-900'>{s.title}</p>
										<div className='text-sm'>
											<Shown s={s} />
										</div>
										<p className='text-xs text-gray-500'>Updated {new Date(s.updated_at).toLocaleDateString()}</p>
									</div>
									<div className='flex items-center gap-1'>
										<button
											type='button'
											onClick={() => setParams({ edit: String(s.id) })}
											className='p-2 text-gray-500 hover:text-secondary-600 rounded-lg'
											title='Edit'
											aria-label={`Edit ${s.title}`}
										>
											<Pencil className='w-4 h-4' />
										</button>
										<button
											type='button'
											onClick={() => remove(s)}
											className='p-2 text-gray-500 hover:text-red-600 rounded-lg'
											title='Delete'
											aria-label={`Delete ${s.title}`}
										>
											<Trash2 className='w-4 h-4' />
										</button>
									</div>
								</li>
							))}
						</ul>
					)}
				</div>
			</div>
		</div>
	);
};

export default AdminSyllabiPage;
