import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronDown, Download, ExternalLink, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { noindexSeo } from '../seo/routes';
import { useToast } from '../contexts/ToastContext';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { VideoFrame } from '../components/lineage/Disciples';
import DiscipleCardsManager from '../components/disciples/DiscipleCardsManager';
import ItemEditor from '../components/disciples/ItemEditor';
import { safeHref } from '../utils/safeHtml';
import { codeLocked, curriculumError } from '../services/curriculumService';
import discipleService, { type DiscipleItem, type DisciplesHub, type HubSyllabus } from '../services/discipleService';

const slug = (key: string) => key.replace(/_/g, '-');

const Paragraphs = ({ text }: { text: string }) => (
	<>
		{text
			.split('\n')
			.filter((p) => p.trim())
			.map((p, i) => (
				<p key={i} className='text-gray-700 leading-relaxed mt-2 whitespace-pre-line'>
					{p}
				</p>
			))}
	</>
);

const SharedItem = ({
	item,
	admin,
	onEdit,
	onDelete,
}: {
	item: DiscipleItem;
	admin: boolean;
	onEdit: () => void;
	onDelete: () => void;
}) => {
	const href = item.url ? safeHref(item.url) : undefined;
	return (
		<li className='bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5'>
			<div className='flex items-start gap-3'>
				<div className='min-w-0 flex-1'>
					<h3 className='text-lg font-semibold text-gray-900 break-words'>{item.title}</h3>
					<p className='text-xs text-gray-500'>{new Date(item.created_at).toLocaleDateString()}</p>
				</div>
				{admin && (
					<div className='flex gap-1 shrink-0'>
						<button type='button' onClick={onEdit} aria-label='Edit' className='p-2 rounded-lg text-gray-500 hover:bg-gray-100'>
							<Pencil className='w-4 h-4' />
						</button>
						<button type='button' onClick={onDelete} aria-label='Delete' className='p-2 rounded-lg text-red-600 hover:bg-red-50'>
							<Trash2 className='w-4 h-4' />
						</button>
					</div>
				)}
			</div>
			{item.body && <Paragraphs text={item.body} />}
			{item.kind === 'video' && item.video_src && (
				<div className='mt-3'>
					<VideoFrame src={item.video_src} kind={item.video_kind} title={item.title} />
				</div>
			)}
			{item.kind === 'file' && href && (
				<a
					href={href}
					target='_blank'
					rel='noopener noreferrer'
					className='mt-3 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary-500 text-white text-sm font-medium hover:bg-secondary-600 max-w-full'
				>
					<Download className='w-4 h-4 shrink-0' />
					<span className='truncate'>{item.file_name || 'Open the file'}</span>
				</a>
			)}
			{item.kind === 'link' && href && (
				<a
					href={href}
					target='_blank'
					rel='noopener noreferrer'
					className='mt-3 inline-flex items-center gap-1 text-secondary-700 underline break-all'
				>
					{item.url} <ExternalLink className='w-4 h-4 shrink-0' />
				</a>
			)}
		</li>
	);
};

const SyllabusSection = ({ s, open, onToggle }: { s: HubSyllabus; open: boolean; onToggle: () => void }) => (
	<section id={slug(s.stage_key)} className='bg-white rounded-xl border border-gray-200 shadow-sm scroll-mt-24'>
		<button type='button' onClick={onToggle} aria-expanded={open} className='w-full flex items-center gap-3 p-4 sm:p-5 text-left'>
			<div className='min-w-0 flex-1'>
				<h3 className='text-lg font-semibold text-gray-900'>{s.title}</h3>
				{s.subtitle && <p className='text-sm text-gray-500'>{s.subtitle}</p>}
			</div>
			<ChevronDown className={`w-5 h-5 text-gray-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
		</button>
		{open && (
			<div className='px-4 sm:px-8 pb-6'>
				{s.syllabus ? (
					// Cleaned by the server when saved
					<article className='article-content' dangerouslySetInnerHTML={{ __html: s.syllabus }} />
				) : (
					<p className='text-gray-600'>The syllabus hasn't been written yet.</p>
				)}
				<p className='text-xs text-gray-500 mt-3'>Last updated {new Date(s.updated_at).toLocaleDateString()}</p>
			</div>
		)}
	</section>
);

/** Admin: set or change the one code */
const CodeBox = ({ setAt, onSaved }: { setAt: string | null | undefined; onSaved: (at: string) => void }) => {
	const { showToast } = useToast();
	const [code, setCode] = useState('');
	const [busy, setBusy] = useState(false);
	const save = async () => {
		setBusy(true);
		try {
			const r = await discipleService.setCode(code.trim());
			onSaved(r.code_set_at);
			setCode('');
			showToast('Access code saved', 'success');
		} catch (err) {
			showToast(curriculumError(err, 'Could not save the code'), 'error');
		} finally {
			setBusy(false);
		}
	};
	return (
		<div className='rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3'>
			<p className='text-sm font-medium text-amber-800 flex items-center gap-1.5'>
				<Lock className='w-4 h-4' /> Access code (you don't need it; disciples do)
			</p>
			<div className='flex flex-wrap items-end gap-2'>
				<input
					value={code}
					onChange={(e) => setCode(e.target.value)}
					placeholder={setAt ? 'New code, at least 4 characters' : 'At least 4 characters'}
					autoComplete='off'
					aria-label='Access code'
					className='flex-1 min-w-[12rem] px-3 py-2 border border-gray-300 rounded-lg text-sm'
				/>
				<button
					type='button'
					onClick={save}
					disabled={busy || code.trim().length < 4}
					className='px-3 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium disabled:opacity-50'
				>
					{setAt ? 'Change code' : 'Set code'}
				</button>
			</div>
			<p className='text-xs text-gray-600'>
				{setAt
					? `Code set ${new Date(setAt).toLocaleDateString()}. It isn't shown again; changing it locks out everyone who used the old one until you give them the new one.`
					: 'No code yet: no one but you can open this page until you set one.'}
			</p>
		</div>
	);
};

/**
 * /disciples: what the instructor shares with disciples (notes, files,
 * videos, links) and the focus tracks' syllabi, opened with one shared code.
 * The admin sees it without the code and manages everything here, including
 * the disciples' cards on /lineage.
 */
const DisciplesPage = () => {
	const location = useLocation();
	const { showToast } = useToast();
	const [hub, setHub] = useState<DisciplesHub | null>(null);
	const [checking, setChecking] = useState(true);
	const [loadFailed, setLoadFailed] = useState(false);
	const [code, setCode] = useState('');
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);
	const [locked, setLocked] = useState(false);
	const [openSyllabi, setOpenSyllabi] = useState<Set<string>>(new Set());
	// null: closed; 'new': a new item; else the item being edited
	const [editing, setEditing] = useState<DiscipleItem | 'new' | null>(null);
	const [deleting, setDeleting] = useState<DiscipleItem | null>(null);

	useEffect(() => {
		window.scrollTo(0, 0);
		discipleService
			.openSaved()
			.then(setHub)
			.catch(() => setLoadFailed(true))
			.finally(() => setChecking(false));
	}, []);

	// A link to one syllabus (/disciples#focus-neigong) opens it
	useEffect(() => {
		if (!hub) return;
		const want = location.hash.slice(1);
		const match = hub.syllabi.find((s) => slug(s.stage_key) === want);
		if (!match) return;
		setOpenSyllabi((cur) => new Set(cur).add(match.stage_key));
		requestAnimationFrame(() => document.getElementById(want)?.scrollIntoView({ behavior: 'smooth' }));
	}, [hub, location.hash]);

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!code.trim()) return;
		setBusy(true);
		setError('');
		try {
			setHub(await discipleService.unlock(code.trim()));
		} catch (err) {
			setError(curriculumError(err, 'That did not work. Please try again.'));
			if (codeLocked(err)) setLocked(true);
		} finally {
			setBusy(false);
		}
	};

	const saved = (item: DiscipleItem) => {
		setHub((h) =>
			h && {
				...h,
				items: h.items.some((i) => i.id === item.id)
					? h.items.map((i) => (i.id === item.id ? item : i))
					: [item, ...h.items],
			}
		);
		setEditing(null);
	};

	const confirmDelete = async () => {
		if (!deleting) return;
		try {
			await discipleService.removeItem(deleting.id);
			setHub((h) => h && { ...h, items: h.items.filter((i) => i.id !== deleting.id) });
			showToast('Deleted', 'success');
		} catch (err) {
			showToast(curriculumError(err, 'Could not delete it'), 'error');
		} finally {
			setDeleting(null);
		}
	};

	const admin = Boolean(hub?.admin);

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo data={noindexSeo('For disciples | Jing Wu Pai')} />
			<div className='max-w-3xl mx-auto px-4 sm:px-6 pt-24 pb-12'>
				{checking ? (
					<p className='text-gray-500'>Loading…</p>
				) : loadFailed ? (
					<p className='text-gray-600'>The page could not be loaded. Please try again later.</p>
				) : hub ? (
					<div className='space-y-10'>
						<header>
							<h1 className='text-3xl md:text-4xl font-bold text-gray-900'>For disciples</h1>
							<p className='text-gray-600 mt-1'>Notes, files, videos and links for disciples, and the focus tracks' syllabi.</p>
						</header>

						{admin && <CodeBox setAt={hub.code_set_at} onSaved={(at) => setHub((h) => h && { ...h, code_set_at: at })} />}

						<section>
							<div className='flex items-center justify-between gap-3 mb-3'>
								<h2 className='text-xl font-semibold text-gray-900'>Shared with you</h2>
								{admin && !editing && (
									<button
										type='button'
										onClick={() => setEditing('new')}
										className='inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary-500 text-white text-sm font-medium hover:bg-secondary-600'
									>
										<Plus className='w-4 h-4' /> Share something
									</button>
								)}
							</div>
							{admin && editing === 'new' && (
								<div className='mb-4'>
									<ItemEditor onSaved={saved} onCancel={() => setEditing(null)} />
								</div>
							)}
							{hub.items.length ? (
								<ul className='space-y-4'>
									{hub.items.map((item) =>
										admin && editing !== 'new' && editing?.id === item.id ? (
											<li key={item.id}>
												<ItemEditor item={item} onSaved={saved} onCancel={() => setEditing(null)} />
											</li>
										) : (
											<SharedItem
												key={item.id}
												item={item}
												admin={admin}
												onEdit={() => setEditing(item)}
												onDelete={() => setDeleting(item)}
											/>
										)
									)}
								</ul>
							) : (
								<p className='text-gray-500'>Nothing has been shared yet.</p>
							)}
						</section>

						{hub.syllabi.length > 0 && (
							<section>
								<h2 className='text-xl font-semibold text-gray-900 mb-3'>Syllabi</h2>
								<div className='space-y-4'>
									{hub.syllabi.map((s) => (
										<SyllabusSection
											key={s.stage_key}
											s={s}
											open={openSyllabi.has(s.stage_key)}
											onToggle={() =>
												setOpenSyllabi((cur) => {
													const next = new Set(cur);
													if (!next.delete(s.stage_key)) next.add(s.stage_key);
													return next;
												})
											}
										/>
									))}
								</div>
							</section>
						)}

						{admin && hub.disciples && (
							<DiscipleCardsManager
								disciples={hub.disciples}
								onChange={(disciples) => setHub((h) => h && { ...h, disciples })}
							/>
						)}
					</div>
				) : locked ? (
					<div className='max-w-sm mx-auto bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center'>
						<Lock className='w-8 h-8 mx-auto text-gray-400 mb-3' />
						<h1 className='text-xl font-semibold text-gray-900 mb-1'>For disciples</h1>
						<p className='text-sm text-gray-600'>You've used today's tries for the access code. You can try again tomorrow.</p>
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
							{busy ? 'Checking…' : 'Open'}
						</button>
					</form>
				)}
			</div>

			<ConfirmDialog
				isOpen={!!deleting}
				title='Delete this?'
				message={`"${deleting?.title ?? ''}" is removed from the disciples' page. An uploaded file is deleted for good.`}
				confirmText='Delete'
				cancelText='Keep it'
				variant='danger'
				onConfirm={confirmDelete}
				onCancel={() => setDeleting(null)}
			/>
		</div>
	);
};

export default DisciplesPage;
