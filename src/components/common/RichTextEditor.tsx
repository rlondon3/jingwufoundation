import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Youtube from '@tiptap/extension-youtube';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder } from '@tiptap/extensions';
import {
	Bold,
	Italic,
	Underline as UnderlineIcon,
	Strikethrough,
	Heading2,
	Heading3,
	List,
	ListOrdered,
	Quote,
	Minus,
	Link as LinkIcon,
	Unlink,
	Video,
	Undo2,
	Redo2,
	Code,
	Type,
	Table as TableIcon,
} from 'lucide-react';

/**
 * A designed page (its own <html>/<head>/<style>) can't be represented in the
 * editor without losing its design, so it stays in HTML mode.
 */
export const isDesignedHtml = (html: string) => /<(html|head|body|style)\b/i.test(html || '');

const escapeHtml = (t: string) =>
	t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * What the editor should load: HTML as is; plain text (older descriptions)
 * as paragraphs, blank lines between them and single line breaks kept.
 */
const toEditorHtml = (value: string) => {
	if (!value) return '';
	if (/<[a-z][\s\S]*>/i.test(value)) return value;
	return value
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.filter(Boolean)
		.map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
		.join('');
};

interface RichTextEditorProps {
	value: string;
	onChange: (html: string) => void;
	placeholder?: string;
	/** Offer an HTML tab (default true) */
	allowHtml?: boolean;
	/** Accessible name for the typing area */
	label?: string;
	/**
	 * The tabs and toolbar stay pinned while scrolling through long text;
	 * this is how far from the top of the scrolling area (e.g. below a
	 * pinned form header), in pixels
	 */
	stickyTop?: number;
}

type Prompt = { kind: 'link' | 'video'; value: string } | null;

const ToolButton: React.FC<{
	onClick: () => void;
	active?: boolean;
	disabled?: boolean;
	title: string;
	children: React.ReactNode;
}> = ({ onClick, active, disabled, title, children }) => (
	<button
		type='button'
		onMouseDown={(e) => e.preventDefault()}
		onClick={onClick}
		disabled={disabled}
		title={title}
		aria-label={title}
		aria-pressed={active}
		className={`p-1.5 rounded transition-colors disabled:opacity-40 ${
			active ? 'bg-gray-800 text-white' : 'text-gray-700 hover:bg-gray-200'
		}`}
	>
		{children}
	</button>
);

const Toolbar: React.FC<{ editor: Editor; onPrompt: (p: Prompt) => void }> = ({ editor, onPrompt }) => {
	const is = (name: string, attrs?: Record<string, unknown>) => editor.isActive(name, attrs);
	const chain = () => editor.chain().focus();
	const sep = <span className='w-px h-5 bg-gray-300 mx-1' aria-hidden='true' />;
	return (
		<div className='flex flex-wrap items-center gap-0.5 border-b border-gray-200 bg-gray-50 px-2 py-1.5 rounded-t-lg'>
			<ToolButton title='Normal text' active={is('paragraph')} onClick={() => chain().setParagraph().run()}>
				<Type className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Heading' active={is('heading', { level: 2 })} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
				<Heading2 className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Subheading' active={is('heading', { level: 3 })} onClick={() => chain().toggleHeading({ level: 3 }).run()}>
				<Heading3 className='w-4 h-4' />
			</ToolButton>
			{sep}
			<ToolButton title='Bold' active={is('bold')} onClick={() => chain().toggleBold().run()}>
				<Bold className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Italic' active={is('italic')} onClick={() => chain().toggleItalic().run()}>
				<Italic className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Underline' active={is('underline')} onClick={() => chain().toggleUnderline().run()}>
				<UnderlineIcon className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Strikethrough' active={is('strike')} onClick={() => chain().toggleStrike().run()}>
				<Strikethrough className='w-4 h-4' />
			</ToolButton>
			{sep}
			<ToolButton title='Bulleted list' active={is('bulletList')} onClick={() => chain().toggleBulletList().run()}>
				<List className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Numbered list' active={is('orderedList')} onClick={() => chain().toggleOrderedList().run()}>
				<ListOrdered className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Quote' active={is('blockquote')} onClick={() => chain().toggleBlockquote().run()}>
				<Quote className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Divider line' onClick={() => chain().setHorizontalRule().run()}>
				<Minus className='w-4 h-4' />
			</ToolButton>
			{sep}
			<ToolButton
				title={is('link') ? 'Change link' : 'Add link'}
				active={is('link')}
				onClick={() => onPrompt({ kind: 'link', value: editor.getAttributes('link').href || '' })}
			>
				<LinkIcon className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Remove link' disabled={!is('link')} onClick={() => chain().extendMarkRange('link').unsetLink().run()}>
				<Unlink className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Add a YouTube video' onClick={() => onPrompt({ kind: 'video', value: '' })}>
				<Video className='w-4 h-4' />
			</ToolButton>
			<ToolButton
				title='Add a table'
				active={is('table')}
				disabled={is('table')}
				onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
			>
				<TableIcon className='w-4 h-4' />
			</ToolButton>
			{sep}
			<ToolButton title='Undo' disabled={!editor.can().undo()} onClick={() => chain().undo().run()}>
				<Undo2 className='w-4 h-4' />
			</ToolButton>
			<ToolButton title='Redo' disabled={!editor.can().redo()} onClick={() => chain().redo().run()}>
				<Redo2 className='w-4 h-4' />
			</ToolButton>
			{/* Table tools, while the cursor is in a table */}
			{is('table') && (
				<div className='w-full flex flex-wrap items-center gap-1 pt-1.5 mt-1 border-t border-gray-200 text-xs'>
					<span className='text-gray-500 mr-1'>Table:</span>
					{[
						['Row above', () => chain().addRowBefore().run()],
						['Row below', () => chain().addRowAfter().run()],
						['Column left', () => chain().addColumnBefore().run()],
						['Column right', () => chain().addColumnAfter().run()],
						['Delete row', () => chain().deleteRow().run()],
						['Delete column', () => chain().deleteColumn().run()],
						['Header row on/off', () => chain().toggleHeaderRow().run()],
						['Merge / split cells', () => chain().mergeOrSplit().run()],
					].map(([text, run]) => (
						<button
							key={text as string}
							type='button'
							onMouseDown={(e) => e.preventDefault()}
							onClick={run as () => void}
							className='px-2 py-0.5 rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
						>
							{text as string}
						</button>
					))}
					<button
						type='button'
						onMouseDown={(e) => e.preventDefault()}
						onClick={() => chain().deleteTable().run()}
						className='px-2 py-0.5 rounded border border-red-200 bg-white text-red-700 hover:bg-red-50'
					>
						Delete table
					</button>
				</div>
			)}
		</div>
	);
};

/** Web addresses typed without a scheme get https:// */
const normalizeUrl = (raw: string) => {
	const url = raw.trim();
	if (!url) return '';
	if (/^(https?:|mailto:|tel:|\/|#)/i.test(url)) return url;
	if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(url)) return `mailto:${url}`;
	return `https://${url}`;
};

/**
 * The site's text editor: headings, bold/italic/underline, lists, quotes,
 * dividers, links and YouTube videos, with an HTML tab for anything else.
 * Produces HTML.
 */
const RichTextEditor: React.FC<RichTextEditorProps> = ({
	value,
	onChange,
	placeholder = 'Start writing…',
	allowHtml = true,
	label = 'Text',
	stickyTop = 0,
}) => {
	const designed = isDesignedHtml(value);
	const [mode, setMode] = useState<'editor' | 'html'>(designed ? 'html' : 'editor');
	const [prompt, setPrompt] = useState<Prompt>(null);
	const [promptError, setPromptError] = useState('');
	const lastEmitted = useRef(value);
	const promptInput = useRef<HTMLInputElement>(null);

	const editor = useEditor({
		extensions: [
			StarterKit.configure({
				heading: { levels: [2, 3, 4] },
				link: {
					openOnClick: false,
					autolink: true,
					defaultProtocol: 'https',
					HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
				},
			}),
			Youtube.configure({ nocookie: true, controls: true, width: 640, height: 360 }),
			// Tables (typed or pasted from Word / Google Docs); fixed layout, no column dragging
			TableKit.configure({ table: { resizable: false } }),
			Placeholder.configure({ placeholder }),
		],
		content: designed ? '' : toEditorHtml(value),
		editorProps: {
			attributes: {
				class: 'article-content max-w-none',
				'aria-label': label,
				role: 'textbox',
				'aria-multiline': 'true',
			},
		},
		onUpdate: ({ editor: e }) => {
			const html = e.isEmpty ? '' : e.getHTML();
			lastEmitted.current = html;
			onChange(html);
		},
	});

	// Content loaded or replaced from outside (e.g. opening another item)
	useEffect(() => {
		if (!editor || value === lastEmitted.current) return;
		lastEmitted.current = value;
		if (isDesignedHtml(value)) {
			setMode('html');
			return;
		}
		editor.commands.setContent(toEditorHtml(value), { emitUpdate: false });
	}, [editor, value]);

	useEffect(() => {
		if (prompt) promptInput.current?.focus();
	}, [prompt]);

	const switchMode = (next: 'editor' | 'html') => {
		if (next === mode || !editor) return;
		if (next === 'editor') {
			if (isDesignedHtml(value)) return;
			editor.commands.setContent(toEditorHtml(value), { emitUpdate: false });
		}
		setMode(next);
	};

	const applyPrompt = () => {
		if (!editor || !prompt) return;
		const url = normalizeUrl(prompt.value);
		if (prompt.kind === 'link') {
			if (!url) editor.chain().focus().extendMarkRange('link').unsetLink().run();
			else if (editor.state.selection.empty && !editor.isActive('link')) {
				// Nothing selected: insert the address itself as the link text
				editor.chain().focus().insertContent({ type: 'text', text: prompt.value.trim(), marks: [{ type: 'link', attrs: { href: url } }] }).run();
			} else editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
		} else {
			const ok = url && editor.chain().focus().setYoutubeVideo({ src: url }).run();
			if (!ok) {
				setPromptError('That isn’t a YouTube video address.');
				return;
			}
		}
		setPrompt(null);
		setPromptError('');
	};

	const designedNow = isDesignedHtml(value);

	return (
		<div className='rich-text-editor border border-gray-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-red-500 focus-within:border-transparent'>
			{/* Tabs, toolbar and link box stay in view while scrolling a long document */}
			<div className='sticky z-10 bg-white rounded-t-lg' style={{ top: stickyTop }}>
				{allowHtml && (
					<div className='flex items-center justify-end gap-1 px-2 pt-1.5'>
						<button
							type='button'
							onClick={() => switchMode('editor')}
							disabled={designedNow}
							title={designedNow ? 'This is a designed HTML page; edit it as HTML' : undefined}
							className={`px-2.5 py-1 rounded text-xs font-medium disabled:opacity-40 ${
								mode === 'editor' ? 'bg-gray-800 text-white' : 'text-gray-600 hover:bg-gray-100'
							}`}
						>
							Editor
						</button>
						<button
							type='button'
							onClick={() => switchMode('html')}
							className={`px-2.5 py-1 rounded text-xs font-medium flex items-center gap-1 ${
								mode === 'html' ? 'bg-gray-800 text-white' : 'text-gray-600 hover:bg-gray-100'
							}`}
						>
							<Code className='w-3 h-3' /> HTML
						</button>
					</div>
				)}

				{mode === 'editor' && editor && (
					<>
						<Toolbar
							editor={editor}
							onPrompt={(p) => {
								setPromptError('');
								setPrompt(p);
							}}
						/>
						{prompt && (
							<div className='flex flex-wrap items-center gap-2 px-3 py-2 border-b border-gray-200 bg-blue-50'>
								<label className='text-xs font-medium text-gray-700' htmlFor='rte-prompt'>
									{prompt.kind === 'link' ? 'Link to' : 'YouTube address'}
								</label>
								<input
									id='rte-prompt'
									ref={promptInput}
									type='text'
									value={prompt.value}
									onChange={(e) => setPrompt({ ...prompt, value: e.target.value })}
									onKeyDown={(e) => {
										if (e.key === 'Enter') {
											e.preventDefault();
											applyPrompt();
										} else if (e.key === 'Escape') setPrompt(null);
									}}
									placeholder={prompt.kind === 'link' ? 'https://… or an email address' : 'https://www.youtube.com/watch?v=…'}
									className='flex-1 min-w-[200px] px-2 py-1 text-sm border border-gray-300 rounded'
								/>
								<button type='button' onClick={applyPrompt} className='px-2.5 py-1 text-xs rounded bg-gray-800 text-white'>
									{prompt.kind === 'link' ? 'Apply' : 'Add video'}
								</button>
								<button type='button' onClick={() => setPrompt(null)} className='px-2.5 py-1 text-xs rounded text-gray-600 hover:bg-gray-200'>
									Cancel
								</button>
								{promptError && <p className='w-full text-xs text-red-600'>{promptError}</p>}
							</div>
						)}
					</>
				)}
			</div>

			{mode === 'editor' && editor ? (
				<EditorContent editor={editor} />
			) : (
				<div className='p-2'>
					{designedNow && (
						<p className='text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1.5 mb-2'>
							This is a designed HTML page (it has its own styles), so it can only be edited as HTML.
							The editor would remove its design. To use the editor instead, clear this box and start again.
						</p>
					)}
					<textarea
						value={value}
						onChange={(e) => {
							lastEmitted.current = e.target.value;
							onChange(e.target.value);
						}}
						aria-label={`${label} (HTML)`}
						rows={14}
						className='w-full px-3 py-2 border border-gray-200 rounded font-mono text-xs focus:outline-none'
						placeholder='<p>…</p>'
					/>
				</div>
			)}
		</div>
	);
};

export default RichTextEditor;
