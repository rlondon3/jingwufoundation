import { useState } from 'react';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import { DiscipleCard, DiscipleModal, DiscipleName, DisciplePhoto } from '../lineage/Disciples';
import { curriculumError } from '../../services/curriculumService';
import discipleService, { type Disciple } from '../../services/discipleService';
import { uploadDiscipleFile } from './upload';
import RichTextEditor from '../common/LazyRichTextEditor';
import { toRichHtml, isEmptyRichHtml } from '../../utils/richText';

const input = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm';
const FOCUSES = ['Song Style Xingyiquan', 'Neigong'];

const blankDisciple: Disciple = {
	id: 0,
	name: '',
	chinese_name: null,
	pinyin: null,
	focus: '',
	photo_url: null,
	bio: null,
	video_src: null,
	video_kind: null,
	display_order: 0,
	rank: 'rumen',
	video_input: null,
};

const Editor = ({
	disciple,
	onSaved,
	onCancel,
}: {
	disciple: Disciple;
	onSaved: (d: Disciple) => void;
	onCancel: () => void;
}) => {
	const { showToast } = useToast();
	const [d, setD] = useState(disciple);
	const [video, setVideo] = useState(disciple.video_input ?? '');
	const [uploading, setUploading] = useState(false);
	const [saving, setSaving] = useState(false);
	const [preview, setPreview] = useState(false);
	const set = (patch: Partial<Disciple>) => setD((cur) => ({ ...cur, ...patch }));

	const upload = async (file: File | undefined) => {
		if (!file) return;
		if (!file.type.startsWith('image/')) return showToast('Choose an image file', 'error');
		setUploading(true);
		try {
			set({ photo_url: await uploadDiscipleFile(file) });
		} catch (err) {
			showToast((err as Error).message || 'The upload did not work', 'error');
		} finally {
			setUploading(false);
		}
	};

	const save = async () => {
		setSaving(true);
		try {
			const data = {
				name: d.name.trim(),
				chinese_name: d.chinese_name?.trim() || null,
				pinyin: d.pinyin?.trim() || null,
				focus: d.focus.trim(),
				photo_url: d.photo_url || null,
				bio: d.bio && !isEmptyRichHtml(d.bio) ? d.bio : null,
				video: video.trim() || null,
				rank: d.rank === 'jiming' ? 'jiming' : 'rumen',
			};
			onSaved(disciple.id ? await discipleService.update(disciple.id, data) : await discipleService.create(data));
			showToast('Saved: it shows on the Lineage page now', 'success');
		} catch (err) {
			showToast(curriculumError(err, 'Could not save'), 'error');
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className='bg-white rounded-xl border border-secondary-300 shadow-sm p-4 sm:p-5'>
			<div className='grid gap-5 md:grid-cols-[1fr_11rem]'>
				<div className='space-y-3 min-w-0'>
					<fieldset className='text-sm'>
						<legend className='block font-medium text-gray-700 mb-1'>Disciple</legend>
						<div className='flex flex-wrap gap-x-6 gap-y-2'>
							<label className='inline-flex items-center gap-2 cursor-pointer'>
								<input type='radio' name={`rank-${disciple.id}`} checked={d.rank !== 'jiming'} onChange={() => set({ rank: 'rumen' })} />
								<span>
									Rùmén dìzǐ (<span lang='zh'>入门弟子</span>): a card
								</span>
							</label>
							<label className='inline-flex items-center gap-2 cursor-pointer'>
								<input type='radio' name={`rank-${disciple.id}`} checked={d.rank === 'jiming'} onChange={() => set({ rank: 'jiming' })} />
								<span>
									Jìmíng dìzǐ (<span lang='zh'>记名弟子</span>): a name under the cards
								</span>
							</label>
						</div>
					</fieldset>
					<label className='block text-sm'>
						<span className='block font-medium text-gray-700 mb-1'>Name</span>
						<input value={d.name} onChange={(e) => set({ name: e.target.value })} className={input} />
					</label>
					<div className='grid gap-3 sm:grid-cols-2'>
						<label className='block text-sm'>
							<span className='block font-medium text-gray-700 mb-1'>Pinyin (optional)</span>
							<input value={d.pinyin ?? ''} onChange={(e) => set({ pinyin: e.target.value })} placeholder='Lǐ Xiángyuǎn' className={input} />
						</label>
						<label className='block text-sm'>
							<span className='block font-medium text-gray-700 mb-1'>Chinese name (optional)</span>
							<input value={d.chinese_name ?? ''} onChange={(e) => set({ chinese_name: e.target.value })} placeholder='李翔远' className={input} />
						</label>
					</div>
					<label className='block text-sm'>
						<span className='block font-medium text-gray-700 mb-1'>What they do</span>
						<input
							value={d.focus}
							onChange={(e) => set({ focus: e.target.value })}
							list='disciple-focuses'
							className={input}
						/>
						<datalist id='disciple-focuses'>
							{FOCUSES.map((f) => (
								<option key={f} value={f} />
							))}
						</datalist>
					</label>
					<div className='text-sm'>
						<span className='block font-medium text-gray-700 mb-1'>Photo</span>
						<div className='flex flex-wrap items-center gap-2'>
							<label className='inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 cursor-pointer hover:bg-gray-50'>
								<Upload className='w-4 h-4' /> {uploading ? 'Uploading…' : d.photo_url ? 'Replace photo' : 'Upload a photo'}
								<input type='file' accept='image/*' className='sr-only' disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
							</label>
							{d.photo_url && (
								<button type='button' onClick={() => set({ photo_url: null })} className='text-red-600 hover:underline'>
									Remove photo
								</button>
							)}
						</div>
					</div>
					<div className='text-sm'>
						<RichTextEditor value={toRichHtml(d.bio)} onChange={(bio) => set({ bio })} label='Biography' />
						<span className='block text-xs text-gray-500 mt-1'>Without a biography the card can't be clicked.</span>
					</div>
					<label className='block text-sm'>
						<span className='block font-medium text-gray-700 mb-1'>Video (optional): link or embed code</span>
						<textarea
							value={video}
							onChange={(e) => setVideo(e.target.value)}
							rows={2}
							placeholder='https://www.youtube.com/watch?v=… or <iframe src="…"></iframe>'
							className={input}
						/>
						<span className='block text-xs text-gray-500 mt-1'>YouTube, Vimeo or Bilibili, or a video from the Media library. Shown in the card's popup.</span>
					</label>
				</div>
				<div className='space-y-2'>
					<p className='text-xs font-medium uppercase tracking-wide text-gray-500'>{d.rank === 'jiming' ? 'Name preview' : 'Card preview'}</p>
					{d.rank === 'jiming' ? (
						<div className='py-2'>
							<DiscipleName d={{ ...d, name: d.name || 'Name' }} onOpen={() => setPreview(true)} />
						</div>
					) : (
						<DiscipleCard d={{ ...d, name: d.name || 'Name' }} onOpen={() => setPreview(true)} />
					)}
					{d.bio && !isEmptyRichHtml(d.bio) && <p className='text-xs text-gray-500'>Click it to preview the popup (the video shows after saving).</p>}
				</div>
			</div>
			<div className='flex justify-end gap-2 mt-4'>
				<button type='button' onClick={onCancel} className='px-3 py-2 rounded-lg border border-gray-300 text-sm'>
					Cancel
				</button>
				<button
					type='button'
					onClick={save}
					disabled={!d.name.trim() || uploading || saving}
					className='px-3 py-2 rounded-lg bg-secondary-500 text-white text-sm font-medium disabled:opacity-50'
				>
					{saving ? 'Saving…' : 'Save'}
				</button>
			</div>
			{preview && <DiscipleModal d={{ ...d, name: d.name || 'Name' }} onClose={() => setPreview(false)} />}
		</div>
	);
};

/**
 * Admin, on the disciples' page: the disciples' cards on /lineage (the 6th
 * generation). Add, edit, delete and reorder.
 */
const DiscipleCardsManager = ({
	disciples,
	onChange,
}: {
	disciples: Disciple[];
	onChange: (disciples: Disciple[]) => void;
}) => {
	const { showToast } = useToast();
	// 0: a new disciple
	const [editingId, setEditingId] = useState<number | null>(null);
	const [deleting, setDeleting] = useState<Disciple | null>(null);
	const [moving, setMoving] = useState(false);

	const saved = (d: Disciple) => {
		onChange(disciples.some((x) => x.id === d.id) ? disciples.map((x) => (x.id === d.id ? d : x)) : [...disciples, d]);
		setEditingId(null);
	};

	const move = async (index: number, by: -1 | 1) => {
		const next = [...disciples];
		[next[index], next[index + by]] = [next[index + by], next[index]];
		setMoving(true);
		try {
			onChange(await discipleService.reorder(next.map((d) => d.id)));
		} catch (err) {
			showToast(curriculumError(err, 'Could not save the order'), 'error');
		} finally {
			setMoving(false);
		}
	};

	const confirmDelete = async () => {
		if (!deleting) return;
		try {
			await discipleService.remove(deleting.id);
			onChange(disciples.filter((d) => d.id !== deleting.id));
			showToast('Removed from the Lineage page', 'success');
		} catch (err) {
			showToast(curriculumError(err, 'Could not delete'), 'error');
		} finally {
			setDeleting(null);
		}
	};

	return (
		<section>
			<div className='flex items-center justify-between gap-3 mb-1'>
				<h2 className='text-xl font-semibold text-gray-900'>Lineage cards</h2>
				{editingId === null && (
					<button
						type='button'
						onClick={() => setEditingId(0)}
						className='inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary-500 text-white text-sm font-medium hover:bg-secondary-600'
					>
						<Plus className='w-4 h-4' /> Add a disciple
					</button>
				)}
			</div>
			<p className='text-sm text-gray-500 mb-3'>Only you see this part. The 6th generation on the Lineage page, in this order.</p>
			{editingId === 0 && (
				<div className='mb-4'>
					<Editor disciple={blankDisciple} onSaved={saved} onCancel={() => setEditingId(null)} />
				</div>
			)}
			<ul className='space-y-2'>
				{disciples.map((d, i) =>
					editingId === d.id ? (
						<li key={d.id}>
							<Editor disciple={d} onSaved={saved} onCancel={() => setEditingId(null)} />
						</li>
					) : (
						<li key={d.id} className='flex items-center gap-3 bg-white rounded-lg border border-gray-200 p-2 sm:p-3'>
							<DisciplePhoto d={d} className='w-10 h-10 text-sm' />
							<div className='min-w-0 flex-1'>
								<p className='font-medium text-gray-900 truncate'>{d.name}</p>
								<p className='text-xs text-gray-500 truncate'>
									{[d.rank === 'jiming' ? 'Jìmíng (name only)' : 'Rùmén (card)', d.focus, d.bio ? 'Biography' : 'No biography (not clickable)', d.video_src && 'Video'].filter(Boolean).join(' · ')}
								</p>
							</div>
							<div className='flex shrink-0'>
								<button type='button' onClick={() => move(i, -1)} disabled={i === 0 || moving} aria-label='Move up' className='p-2 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30'>
									<ArrowUp className='w-4 h-4' />
								</button>
								<button type='button' onClick={() => move(i, 1)} disabled={i === disciples.length - 1 || moving} aria-label='Move down' className='p-2 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30'>
									<ArrowDown className='w-4 h-4' />
								</button>
								<button type='button' onClick={() => setEditingId(d.id)} aria-label='Edit' className='p-2 rounded-lg text-gray-500 hover:bg-gray-100'>
									<Pencil className='w-4 h-4' />
								</button>
								<button type='button' onClick={() => setDeleting(d)} aria-label='Delete' className='p-2 rounded-lg text-red-600 hover:bg-red-50'>
									<Trash2 className='w-4 h-4' />
								</button>
							</div>
						</li>
					)
				)}
			</ul>
			<ConfirmDialog
				isOpen={!!deleting}
				title={`Remove ${deleting?.name ?? ''}?`}
				message='Their card is removed from the Lineage page for good, with its biography and video. Their photo file is deleted too.'
				confirmText='Remove'
				cancelText='Keep'
				variant='danger'
				onConfirm={confirmDelete}
				onCancel={() => setDeleting(null)}
			/>
		</section>
	);
};

export default DiscipleCardsManager;
