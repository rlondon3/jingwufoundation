import { useEffect, useRef, useState } from 'react';
import { FileText, MoreHorizontal, Paperclip, X } from 'lucide-react';
import api from '../../services/api';
import { Message } from '../../services/messageService';

/** Phones and tablets: Enter makes a new line (there's no Shift key); Send is the button */
export const isTouchDevice = () =>
	typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

/**
 * Message box keys. Computer: Enter sends, Shift+Enter makes a new line.
 * Phone/tablet: Enter always makes a new line.
 */
export const composerKeyDown = (e: React.KeyboardEvent, send: () => void) => {
	if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
	if (isTouchDevice()) return;
	e.preventDefault();
	send();
};

export const ComposerHint = () =>
	isTouchDevice() ? null : (
		<p className='mt-1 text-xs text-gray-400'>Enter to send · Shift+Enter for a new line</p>
	);

// ---------- Photos and files ----------

export interface PendingAttachment {
	file: File;
	kind: 'image' | 'file';
	progress: number;
	id?: string;
	error?: string;
	preview?: string;
}

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic'];
export const ACCEPT = '.jpg,.jpeg,.png,.gif,.webp,.heic,.pdf,.doc,.docx,.txt';
const MAX_BYTES = 10 * 1024 * 1024;

export const formatBytes = (b?: number | null) =>
	!b ? '' : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;

/** Upload one photo or file straight to private storage; resolves with its id */
export const uploadAttachment = async (
	file: File,
	onProgress: (pct: number) => void
): Promise<{ id: string; kind: 'image' | 'file' }> => {
	if (file.size > MAX_BYTES) throw new Error('That file is over 10 MB.');
	const kind: 'image' | 'file' = IMAGE_TYPES.includes(file.type) || /\.(heic|jpe?g|png|gif|webp)$/i.test(file.name) ? 'image' : 'file';
	const { data } = await api.post('/messages/attachments/upload', { kind });
	const form = new FormData();
	Object.entries(data.fields as Record<string, string | number>).forEach(([k, v]) => form.append(k, String(v)));
	form.append('file', file);
	const result = await new Promise<any>((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open('POST', data.upload_url);
		xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
		xhr.onload = () => {
			let body: any = {};
			try {
				body = JSON.parse(xhr.responseText);
			} catch {
				/* not JSON */
			}
			if (xhr.status >= 200 && xhr.status < 300 && body.public_id) resolve(body);
			else reject(new Error(body?.error?.message?.includes('format') ? "That file type isn't supported." : 'The upload failed. Please try again.'));
		};
		xhr.onerror = () => reject(new Error('The upload failed. Please check your connection.'));
		xhr.send(form);
	});
	return { id: result.public_id, kind };
};

/** The chip above the message box: name, progress, remove */
export const PendingAttachmentChip = ({ a, onRemove }: { a: PendingAttachment; onRemove: () => void }) => (
	<div className='mb-2 flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-2 text-sm'>
		{a.preview ? (
			<img src={a.preview} alt='' className='h-10 w-10 rounded object-cover' />
		) : (
			<FileText className='h-5 w-5 text-gray-500' />
		)}
		<div className='min-w-0 flex-1'>
			<p className='m-0 truncate text-gray-800'>{a.file.name}</p>
			<p className={`m-0 text-xs ${a.error ? 'text-red-600' : 'text-gray-500'}`}>
				{a.error || (a.id ? formatBytes(a.file.size) : `Uploading… ${a.progress}%`)}
			</p>
		</div>
		<button type='button' onClick={onRemove} className='p-1 text-gray-400 hover:text-gray-700' aria-label='Remove attachment'>
			<X className='h-4 w-4' />
		</button>
	</div>
);

export const AttachButton = ({ onPick, disabled }: { onPick: (f: File) => void; disabled?: boolean }) => {
	const input = useRef<HTMLInputElement>(null);
	return (
		<>
			<input
				ref={input}
				type='file'
				accept={ACCEPT}
				className='hidden'
				onChange={(e) => {
					const f = e.target.files?.[0];
					if (f) onPick(f);
					e.target.value = '';
				}}
			/>
			<button
				type='button'
				onClick={() => input.current?.click()}
				disabled={disabled}
				className='p-2 mb-[5px] rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 disabled:opacity-50'
				title='Attach a photo or file (up to 10 MB)'
				aria-label='Attach a photo or file'
			>
				<Paperclip className='h-5 w-5' />
			</button>
		</>
	);
};

/** A photo or file inside a message bubble */
export const AttachmentView = ({ message, mine }: { message: Message; mine: boolean }) => {
	if (!message.attachment_id || !message.attachment_url) return null;
	if (message.attachment_kind === 'image') {
		return (
			<a href={message.attachment_url} target='_blank' rel='noopener noreferrer' className='block mb-1'>
				<img
					src={message.attachment_url}
					alt={message.attachment_name || 'Photo'}
					loading='lazy'
					className='max-h-64 max-w-full rounded-md bg-black/5 object-contain'
				/>
			</a>
		);
	}
	return (
		<a
			href={message.attachment_url}
			target='_blank'
			rel='noopener noreferrer'
			className={`mb-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${
				mine ? 'bg-white/15 hover:bg-white/25' : 'bg-white hover:bg-gray-50'
			}`}
		>
			<FileText className='h-4 w-4 flex-shrink-0' />
			<span className='min-w-0 flex-1 truncate'>{message.attachment_name || 'File'}</span>
			<span className='text-xs opacity-75'>{formatBytes(message.attachment_bytes)}</span>
		</a>
	);
};

// ---------- Edit / delete menu ----------

export const MessageMenu = ({
	mine,
	canEdit,
	onEdit,
	onDeleteForEveryone,
	onDeleteForMe,
}: {
	mine: boolean;
	canEdit: boolean;
	onEdit: () => void;
	onDeleteForEveryone: () => void;
	onDeleteForMe: () => void;
}) => {
	const [open, setOpen] = useState(false);
	const [confirm, setConfirm] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!open) return;
		const close = (e: MouseEvent) => {
			if (!ref.current?.contains(e.target as Node)) {
				setOpen(false);
				setConfirm(false);
			}
		};
		document.addEventListener('mousedown', close);
		return () => document.removeEventListener('mousedown', close);
	}, [open]);
	const item = 'block w-full px-3 py-1.5 text-left text-sm hover:bg-gray-100';
	return (
		<div ref={ref} className='relative'>
			<button
				type='button'
				onClick={() => setOpen(!open)}
				className='p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100'
				aria-label='More actions'
				title='More'
			>
				<MoreHorizontal className='w-4 h-4' />
			</button>
			{open && (
				<div className={`absolute z-20 mt-1 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-lg ${mine ? 'right-0' : 'left-0'}`}>
					{mine && canEdit && (
						<button
							type='button'
							className={item}
							onClick={() => {
								setOpen(false);
								onEdit();
							}}
						>
							Edit
						</button>
					)}
					{mine &&
						(confirm ? (
							<button
								type='button'
								className={`${item} font-medium text-red-600`}
								onClick={() => {
									setOpen(false);
									setConfirm(false);
									onDeleteForEveryone();
								}}
							>
								Yes, delete for everyone
							</button>
						) : (
							<button type='button' className={`${item} text-red-600`} onClick={() => setConfirm(true)}>
								Delete for everyone
							</button>
						))}
					<button
						type='button'
						className={item}
						onClick={() => {
							setOpen(false);
							onDeleteForMe();
						}}
					>
						Delete for me
					</button>
				</div>
			)}
		</div>
	);
};
