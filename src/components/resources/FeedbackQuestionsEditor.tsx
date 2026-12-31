import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { DraftQuestion } from '../../services/publicationFeedbackService';

/**
 * The ebook editor's "Reader feedback questions": a draft list, saved with
 * the ebook (Save / Create); Cancel discards changes. Readers are asked
 * these from Reader feedback (Resources row, or Ask for feedback).
 */
const FeedbackQuestionsEditor = ({
	value,
	onChange,
	loading = false,
}: {
	value: DraftQuestion[];
	onChange: (next: DraftQuestion[]) => void;
	loading?: boolean;
}) => {
	const [text, setText] = useState('');
	const [type, setType] = useState<'text' | 'yes_no'>('text');
	const [required, setRequired] = useState(false);

	const update = (i: number, changes: Partial<DraftQuestion>) =>
		onChange(value.map((q, j) => (j === i ? { ...q, ...changes } : q)));
	const move = (i: number, delta: -1 | 1) => {
		const next = [...value];
		[next[i], next[i + delta]] = [next[i + delta], next[i]];
		onChange(next);
	};
	const add = () => {
		if (text.trim().length < 3) return;
		onChange([...value, { question_text: text.trim(), question_type: type, is_required: required }]);
		setText('');
		setRequired(false);
	};

	return (
		<div className='border border-gray-200 rounded-lg p-4'>
			<h3 className='text-sm font-medium text-gray-900'>Reader feedback questions</h3>
			<p className='text-xs text-gray-500 mb-3'>
				Asked when you invite readers of this ebook (Reader feedback on the Publications page, or Ask for feedback on
				the dashboard). Answering earns them a one-time discount code. Saved with the ebook.
			</p>

			{loading ? (
				<p className='text-sm text-gray-500 mb-3'>Loading questions…</p>
			) : (
				<ol className='space-y-2 mb-3'>
					{value.map((q, i) => (
						<li key={q.id ?? `new-${i}`} className='flex flex-wrap items-center gap-2'>
							<span className='text-gray-400 text-sm w-5'>{i + 1}.</span>
							<input
								value={q.question_text}
								onChange={(e) => update(i, { question_text: e.target.value })}
								className='flex-1 min-w-[12rem] px-3 py-1.5 border border-gray-300 rounded-lg text-sm'
								aria-label={`Question ${i + 1}`}
							/>
							<select
								value={q.question_type}
								onChange={(e) => update(i, { question_type: e.target.value as 'text' | 'yes_no' })}
								className='px-2 py-1.5 border border-gray-300 rounded-lg text-sm'
							>
								<option value='text'>Written</option>
								<option value='yes_no'>Yes / No</option>
							</select>
							<label className='flex items-center gap-1 text-xs text-gray-600'>
								<input
									type='checkbox'
									checked={q.is_required}
									onChange={(e) => update(i, { is_required: e.target.checked })}
								/>
								Required
							</label>
							<button
								type='button'
								onClick={() => move(i, -1)}
								disabled={i === 0}
								className='px-1 text-gray-500 disabled:opacity-30'
								aria-label='Move up'
							>
								↑
							</button>
							<button
								type='button'
								onClick={() => move(i, 1)}
								disabled={i === value.length - 1}
								className='px-1 text-gray-500 disabled:opacity-30'
								aria-label='Move down'
							>
								↓
							</button>
							<button
								type='button'
								onClick={() => onChange(value.filter((_, j) => j !== i))}
								className='px-1 text-red-500 hover:text-red-700'
								aria-label='Remove question'
							>
								<Trash2 className='w-4 h-4' />
							</button>
						</li>
					))}
					{!value.length && <li className='text-sm text-gray-500'>No questions yet.</li>}
				</ol>
			)}

			<div className='flex flex-wrap items-center gap-2'>
				<input
					value={text}
					onChange={(e) => setText(e.target.value)}
					onKeyDown={(e) => {
						// Enter adds the question instead of submitting the ebook form
						if (e.key === 'Enter') {
							e.preventDefault();
							add();
						}
					}}
					placeholder='e.g. What did you take from this book into your practice?'
					className='flex-1 min-w-[12rem] px-3 py-1.5 border border-gray-300 rounded-lg text-sm'
				/>
				<select
					value={type}
					onChange={(e) => setType(e.target.value as 'text' | 'yes_no')}
					className='px-2 py-1.5 border border-gray-300 rounded-lg text-sm'
				>
					<option value='text'>Written</option>
					<option value='yes_no'>Yes / No</option>
				</select>
				<label className='flex items-center gap-1 text-xs text-gray-600'>
					<input type='checkbox' checked={required} onChange={(e) => setRequired(e.target.checked)} />
					Required
				</label>
				<button
					type='button'
					onClick={add}
					disabled={text.trim().length < 3}
					className='inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-600 text-white text-sm font-medium disabled:opacity-50'
				>
					<Plus className='w-4 h-4' /> Add
				</button>
			</div>
			<p className='text-xs text-gray-500 mt-2'>
				Only written answers can be shown on the book's page. A removed question that already has answers is
				hidden, and its answers are kept.
			</p>
		</div>
	);
};

export default FeedbackQuestionsEditor;
