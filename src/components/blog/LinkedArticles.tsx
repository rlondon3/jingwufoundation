import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Lock } from 'lucide-react';
import { blogService, LinkedArticle } from '../../services/blogService';
import ArticleReader from './ArticleReader';

/**
 * The articles linked to a playlist or a Series, listed with it. Series Pass
 * articles show a lock for those without the pass (opening one offers it).
 * Nothing shows when none are linked. inPlace: an article opens right here
 * (a Series' learning portal), instead of on its own page.
 */
const LinkedArticles = ({
	to,
	className = '',
	inPlace = false,
}: {
	to: { playlist: number } | { series: number };
	className?: string;
	inPlace?: boolean;
}) => {
	const [articles, setArticles] = useState<LinkedArticle[]>([]);
	const [reading, setReading] = useState<string | null>(null);
	const top = useRef<HTMLElement>(null);
	const read = (slug: string | null) => {
		setReading(slug);
		requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
	};
	const key = 'playlist' in to ? `p${to.playlist}` : `s${to.series}`;
	useEffect(() => {
		let live = true;
		blogService
			.getLinkedArticles(to)
			.then((a) => live && setArticles(a))
			.catch(() => live && setArticles([]));
		return () => {
			live = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for `to`
	}, [key]);

	if (!articles.length) return null;
	if (reading) {
		return (
			<section ref={top} className={`scroll-mt-20 ${className}`}>
				<ArticleReader slug={reading} onBack={() => read(null)} />
			</section>
		);
	}
	const itemClass =
		'flex w-full text-left items-start gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 no-underline hover:border-secondary-400 hover:shadow-sm';
	return (
		<section ref={top} className={`scroll-mt-20 ${className}`} aria-labelledby={`linked-${key}`}>
			<h3 id={`linked-${key}`} className='m-0 mb-2 text-sm font-semibold uppercase tracking-wider text-secondary-600'>
				{articles.length === 1 ? 'Article' : 'Articles'}
			</h3>
			<ul className='m-0 p-0 list-none space-y-2'>
				{articles.map((a) => (
					<li key={a.id}>
						{(() => {
							const inner = (
								<>
									{a.locked ? (
										<Lock className='w-4 h-4 mt-0.5 shrink-0 text-amber-600' aria-label='Series Pass members' />
									) : (
										<FileText className='w-4 h-4 mt-0.5 shrink-0 text-secondary-600' />
									)}
									<span className='min-w-0'>
										<span className='block font-medium text-gray-900'>{a.title}</span>
										{a.excerpt && <span className='block text-sm text-gray-600 line-clamp-2'>{a.excerpt}</span>}
									</span>
								</>
							);
							return inPlace ? (
								<button type='button' onClick={() => read(a.slug)} className={itemClass}>
									{inner}
								</button>
							) : (
								<Link to={`/app/articles/${a.slug}`} className={itemClass}>
									{inner}
								</Link>
							);
						})()}
					</li>
				))}
			</ul>
		</section>
	);
};

export default LinkedArticles;
