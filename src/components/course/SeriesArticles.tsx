import { FileText, Lock } from 'lucide-react';
import type { LinkedArticle } from '../../services/blogService';

/** "Jan 7, 2027": the date on each row of a Series' content, so its weekly rhythm shows */
export const releasedOn = (iso?: string | null) =>
	iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

/** A lesson's date for the list, unless it is still scheduled (that shows "Opens …" instead) */
export const lessonDate = (l: { releasedAt?: string | null; locked?: boolean; opensAt?: string | null }) =>
	l.locked && l.opensAt ? '' : releasedOn(l.releasedAt);

/**
 * Where a Series' articles sit among its lessons: after the lesson they were
 * placed after in the playlist ("start": before the first lesson; "end":
 * after the last, for articles linked to the Series without a place).
 */
export const placeArticles = (lessonIds: string[], articles: LinkedArticle[]) => {
	const known = new Set(lessonIds);
	const at = new Map<string, LinkedArticle[]>();
	for (const a of articles) {
		const after = a.after_lesson_id != null ? String(a.after_lesson_id) : null;
		const key = after && known.has(after) ? after : a.linked_playlist_id && !after ? 'start' : 'end';
		at.set(key, [...(at.get(key) || []), a]);
	}
	return (key: string) => at.get(key) || [];
};

/** An article row in a Series' content list; a Series Pass one shows its lock (opening it offers the Pass) */
export const SeriesArticleRow = ({
	article,
	current = false,
	onOpen,
	className = '',
}: {
	article: LinkedArticle;
	current?: boolean;
	onOpen: (slug: string) => void;
	className?: string;
}) => (
	<button
		type='button'
		onClick={() => onOpen(article.slug)}
		aria-current={current ? 'step' : undefined}
		className={`w-full flex items-start gap-3 text-left ${article.locked ? 'opacity-60' : ''} ${className}`}
	>
		<span className='mt-0.5 shrink-0'>
			{article.locked ? (
				<Lock className='w-5 h-5 text-gray-400' aria-label='Series Pass members' />
			) : (
				<FileText className='w-5 h-5 text-secondary-600' aria-hidden='true' />
			)}
		</span>
		<span className='min-w-0'>
			<span className={`block text-sm text-gray-900 ${current ? 'font-semibold' : 'font-medium'}`}>{article.title}</span>
			<span className='block text-xs text-gray-500 mt-0.5'>
				{article.published_at ? `${releasedOn(article.published_at)} · ` : ''}Article{article.locked ? ' · Series Pass' : ''}
			</span>
		</span>
	</button>
);

/** The end of a Series still being taught: more is coming, so it doesn't look finished */
export const WeeklyNote = ({ className = '' }: { className?: string }) => (
	<p className={`m-0 text-sm text-gray-600 ${className}`}>New training videos are added every week.</p>
);
