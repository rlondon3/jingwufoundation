import { useState } from 'react';
import { FileText, Link2, StickyNote, Upload, Video } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { curriculumError } from '../../services/curriculumService';
import discipleService, { type DiscipleItem, type DiscipleItemKind } from '../../services/discipleService';
import { uploadDiscipleFile } from './upload';
import RichTextEditor from '../common/LazyRichTextEditor';
import { toRichHtml, isEmptyRichHtml } from '../../utils/richText';

const KINDS: { kind: DiscipleItemKind; label: string; Icon: typeof FileText }[] = [
	{ kind: 'note', label: 'Note', Icon: StickyNote },
	{ kind: 'file', label: 'File', Icon: FileText },
	{ kind: 'video', label: 'Video', Icon: Video },
	{ kind: 'link', label: 'Link', Icon: Link2 },
];

const input = 'w-full px-3 py-2 border border-gray-300 rounded-lg text-sm';

/** Admin: share something on the disciples' page, or edit what was shared */
const ItemEditor = ({
	item,
	onSaved,
	onCancel,
}: {
	item?: DiscipleItem;
	onSaved: (item: DiscipleItem) => void;
	onCancel: () => void;
}) => {
	const { showToast } = useToast();
	const [kind, setKind] = useState<DiscipleItemKind>(item?.kind ?? 'note');
	const [title, setTitle] = useState(item?.title ?? '');
	const [body, setBody] = useState(toRichHtml(item?.body));
	const [url, setUrl] = useState(item?.url ?? '');
	const [fileName, setFileName] = useState(item?.file_name ?? '');
	const [uploading, setUploading] = useState(false);
	const [saving, setSaving] = useState(false);

	const upload = async (file: File | undefined) => {
		if (!file) return;
		setUploading(true);
		try {
			setUrl(await uploadDiscipleFile(file));
			setFileName(file.name);
			if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, ''));
		} catch (err) {
			showToast((err as Error).message || 'The upload did not work', 'error');
		} finally {
			setUploading(false);
		}
	};

	const needsUrl = kind !== 'note';
	const ready = title.trim() && (!needsUrl || url.trim()) && !uploading;

	const save = async () => {
		setSaving(true);
		try {
			const data = { kind, title: title.trim(), body: isEmptyRichHtml(body) ? null : body, url: needsUrl ? url.trim() : null, file_name: kind === 'file' ? fileName || null : null };
			onSaved(item ? await discipleService.updateItem(item.id, data) : await discipleService.createItem(data));
			showToast(item ? 'Saved' : 'Shared with your disciples', 'success');
		} catch (err) {
			showToast(curriculumError(err, 'Could not save it'), 'error');
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className='bg-white rounded-xl border border-secondary-300 shadow-sm p-4 sm:p-5 space-y-3'>
			<div className='flex flex-wrap gap-2' role='radiogroup' aria-label='What to share'>
				{KINDS.map(({ kind: k, label, Icon }) => (
					<button
						key={k}
						type='button'
						role='radio'
						aria-checked={kind === k}
						onClick={() => setKind(k)}
						className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm ${
							kind === k ? 'bg-secondary-500 border-secondary-500 text-white' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
						}`}
					>
						<Icon className='w-4 h-4' /> {label}
					</button>
				))}
			</div>

			<label className='block text-sm'>
				<span className='block font-medium text-gray-700 mb-1'>Title</span>
				<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} className={input} />
			</label>

			{kind === 'file' && (
				<div className='text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>File</span>
					<div className='flex flex-wrap items-center gap-2'>
						<label className='inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 cursor-pointer hover:bg-gray-50'>
							<Upload className='w-4 h-4' /> {uploading ? 'Uploading…' : url ? 'Replace file' : 'Upload a file'}
							<input type='file' className='sr-only' disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
						</label>
						{url && <span className='text-gray-600 truncate max-w-full'>{fileName || url}</span>}
					</div>
				</div>
			)}

			{kind === 'video' && (
				<label className='block text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>Video link or embed code</span>
					<textarea
						value={url}
						onChange={(e) => setUrl(e.target.value)}
						rows={2}
						placeholder='https://www.youtube.com/watch?v=… or <iframe src="…"></iframe>'
						className={input}
					/>
					<span className='block text-xs text-gray-500 mt-1'>YouTube, Vimeo or Bilibili, or a video from the Media library.</span>
				</label>
			)}

			{kind === 'link' && (
				<label className='block text-sm'>
					<span className='block font-medium text-gray-700 mb-1'>Link</span>
					<input value={url} onChange={(e) => setUrl(e.target.value)} placeholder='https://…' className={input} />
				</label>
			)}

			<div className='text-sm'>
				<RichTextEditor value={body} onChange={setBody} label={kind === 'note' ? 'Note' : 'Description (optional)'} />
			</div>

			<div className='flex justify-end gap-2'>
				<button type='button' onClick={onCancel} className='px-3 py-2 rounded-lg border border-gray-300 text-sm'>
					Cancel
				</button>
				<button
					type='button'
					onClick={save}
					disabled={!ready || saving}
					className='px-3 py-2 rounded-lg bg-secondary-500 text-white text-sm font-medium disabled:opacity-50'
				>
					{saving ? 'Saving…' : item ? 'Save' : 'Share'}
				</button>
			</div>
		</div>
	);
};

export default ItemEditor;
