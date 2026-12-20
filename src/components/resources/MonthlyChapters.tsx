import { useEffect, useState } from 'react';
import { Crown, Eye } from 'lucide-react';
import api from '../../services/api';
import EbookReader, { EbookRead } from './EbookReader';

/**
 * Ebook editor: how many chapters Monthly Series Pass members may read, with
 * the chapters the server finds in the book and a look at the preview itself.
 */
const MonthlyChapters = ({
	content,
	title,
	value,
	onChange,
}: {
	content: string;
	title: string;
	value: number;
	onChange: (n: number) => void;
}) => {
	const [chapters, setChapters] = useState<string[] | null>(null);
	const [preview, setPreview] = useState<EbookRead | null>(null);

	useEffect(() => {
		if (!content.trim()) return setChapters([]);
		const t = setTimeout(() => {
			api
				.post('/admin/ebooks/preview', { content, free_chapters: 0 })
				.then((r) => setChapters(r.data.chapters))
				.catch(() => setChapters(null));
		}, 500);
		return () => clearTimeout(t);
	}, [content]);

	const open = async () => {
		const r = await api.post('/admin/ebooks/preview', { content, free_chapters: value });
		setPreview({ title, access: 'preview', html: r.data.html, chapters: r.data.chapters, chapters_shown: r.data.chapters_shown, watermark: 'member@example.com' });
	};

	return (
		<div className='rounded-lg border border-primary-200 bg-primary-50/50 p-3'>
			<label className='flex items-center gap-2 text-sm font-medium text-gray-800'>
				<Crown className='h-4 w-4 text-secondary-600' />
				Chapters free with the Monthly Pass
				<input
					type='number'
					min={0}
					max={chapters?.length || 100}
					value={value}
					onChange={(e) => onChange(Math.max(0, parseInt(e.target.value || '0', 10)))}
					className='w-20 rounded-lg border border-gray-300 px-2 py-1'
				/>
			</label>
			<p className='m-0 mt-1 text-xs text-gray-600'>Yearly members read the whole book; monthly members read these, then see a Buy button.</p>
			{chapters && chapters.length > 0 && (
				<ol className='m-0 mt-2 space-y-0.5 pl-5 text-sm'>
					{chapters.map((c, i) => (
						<li key={i} className={i < value ? 'text-gray-900' : 'text-gray-400'}>
							{c || `Chapter ${i + 1}`} {i < value && <span className='text-xs text-green-700'>· free</span>}
						</li>
					))}
				</ol>
			)}
			{chapters && chapters.length === 0 && content.trim() && (
				<p className='m-0 mt-2 text-xs text-amber-700'>
					No chapters found. Mark each chapter with class="chapter" (or start each with an &lt;h1&gt;) so the preview can stop after them.
				</p>
			)}
			<button
				type='button'
				onClick={open}
				disabled={!content.trim()}
				className='mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline disabled:opacity-50'
			>
				<Eye className='h-4 w-4' /> See what monthly members read
			</button>
			{preview && <EbookReader data={preview} onClose={() => setPreview(null)} />}
		</div>
	);
};

export default MonthlyChapters;
