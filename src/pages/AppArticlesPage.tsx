import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, Lock, Search } from 'lucide-react';
import FocusImage from '../components/common/FocusImage';
import { blogService, MembersArticle } from '../services/blogService';

const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';
const PER_PAGE = 10;

type Filter = 'all' | 'signed_in' | 'series_pass';
const FILTERS: { value: Filter; label: string }[] = [
	{ value: 'all', label: 'All articles' },
	{ value: 'signed_in', label: 'Platform' },
	{ value: 'series_pass', label: 'Series Pass' },
];

const formatDate = (d: string) =>
	new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
const truncate = (t: string, n: number) => (t && t.length > n ? `${t.slice(0, n).trimEnd()}…` : t || '');

/**
 * Articles inside the platform: the public ones and the members' ones (all
 * free once signed in), and the Series Pass ones, which open for Pass
 * holders and are marked for everyone else. Laid out like /articles.
 */
const AppArticlesPage: React.FC = () => {
	const [articles, setArticles] = useState<MembersArticle[]>([]);
	const [hasPass, setHasPass] = useState(false);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [filter, setFilter] = useState<Filter>('all');
	const [query, setQuery] = useState('');
	const [page, setPage] = useState(1);

	useEffect(() => {
		blogService
			.getArticleLibrary()
			.then((d) => {
				setArticles(d.articles);
				setHasPass(d.has_pass);
			})
			.catch(() => setError('Could not load the articles. Please try again.'))
			.finally(() => setLoading(false));
	}, []);

	const shown = useMemo(() => {
		const q = query.trim().toLowerCase();
		return articles.filter(
			(a) =>
				// All: every article, public ones included; Platform: members only (any account); Series Pass: Pass members
				(filter === 'all' || a.visibility === filter) &&
				(!q || a.title.toLowerCase().includes(q) || (a.excerpt || '').toLowerCase().includes(q))
		);
	}, [articles, filter, query]);
	useEffect(() => setPage(1), [filter, query]);
	const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
	const current = shown.slice((page - 1) * PER_PAGE, page * PER_PAGE);

	return (
		<div className='min-h-screen bg-gray-50'>
			<div className='max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10'>
				<h1 className='text-3xl font-bold text-gray-900'>Articles</h1>
				<p className='mt-2 text-gray-600'>
					Research and teaching from Jing Wu Pai. Many practice questions are already answered here.
				</p>

				<div className='bg-white rounded-lg shadow-sm p-6 my-8'>
					<div className='relative'>
						<Search className='absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5' />
						<input
							type='text'
							placeholder='Search articles by title or keywords...'
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							className='w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
						/>
					</div>
					<div className='mt-4 flex flex-wrap gap-2'>
						{FILTERS.map((f) => {
							// Without a Pass the Series Pass filter shows, locked and greyed out
							const off = f.value === 'series_pass' && !hasPass;
							return (
								<button
									key={f.value}
									onClick={() => setFilter(f.value)}
									disabled={off}
									title={off ? 'Included with the Series Pass' : undefined}
									className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm transition-colors ${
										off
											? 'bg-gray-100 text-gray-400 cursor-not-allowed'
											: filter === f.value
											? 'bg-primary-600 text-white'
											: 'bg-gray-100 text-gray-700 hover:bg-gray-200'
									}`}
								>
									{off && <Lock className='w-3 h-3' />}
									{f.label}
								</button>
							);
						})}
					</div>
				</div>

				{loading ? (
					<div className='flex justify-center py-24'>
						<div className='animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600' />
					</div>
				) : error ? (
					<p className='text-center text-red-700 py-12'>{error}</p>
				) : current.length === 0 ? (
					<div className='text-center py-12'>
						<h3 className='text-xl font-medium text-gray-900 mb-2'>No articles found</h3>
						<p className='text-gray-600'>Try another search or filter.</p>
					</div>
				) : (
					<div className='grid grid-cols-1 md:grid-cols-2 gap-8'>
						{current.map((a, i) => (
							<motion.article
								key={a.id}
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.4, delay: Math.min(i, 6) * 0.06 }}
								className='bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow group flex flex-col'
							>
								<div className='aspect-video overflow-hidden relative'>
									<FocusImage
										src={a.banner_image || logo}
										alt={a.title}
										className='w-full h-full object-cover group-hover:scale-105 transition-transform duration-300'
										focus={a.banner_focus}
									/>
									{a.visibility === 'series_pass' && (
										<span className='absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-900'>
											{a.locked && <Lock className='w-3 h-3' />}
											Series Pass
										</span>
									)}
									{a.visibility === 'signed_in' && (
										<span className='absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-orange-500 text-white'>
											Members only
										</span>
									)}
								</div>
								<div className='p-6 flex flex-col flex-1'>
									<h2 className='text-xl font-bold text-gray-900 mb-3 group-hover:text-primary-600 transition-colors line-clamp-2'>
										{a.title}
									</h2>
									<p className='text-gray-600 mb-4 leading-relaxed'>{truncate(a.excerpt, 140)}</p>
									<div className='mt-auto flex items-center gap-1 text-sm text-gray-500 mb-4'>
										<Calendar className='w-4 h-4' />
										{formatDate(a.published_at || a.created_at)}
									</div>
									<Link
										to={`/app/articles/${a.slug}`}
										className='inline-flex items-center gap-2 text-primary-600 hover:text-primary-700 font-medium'
									>
										{a.locked ? 'Preview · Series Pass' : 'Read'}
										<ArrowRight className='w-4 h-4' />
									</Link>
								</div>
							</motion.article>
						))}
					</div>
				)}

				{pages > 1 && (
					<div className='flex justify-center gap-1 mt-12'>
						{Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
							<button
								key={p}
								onClick={() => {
									setPage(p);
									window.scrollTo(0, 0);
								}}
								className={`px-3 py-2 rounded-lg border ${
									p === page ? 'border-primary-500 bg-primary-500 text-white' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
								}`}
							>
								{p}
							</button>
						))}
					</div>
				)}
				{!hasPass && articles.some((a) => a.locked) && (
					<p className='mt-10 text-center text-sm text-gray-500'>
						Series Pass articles open with the{' '}
						<Link to='/app/series-pass' className='text-primary-600 hover:underline'>
							Series Pass
						</Link>
						.
					</p>
				)}
			</div>
		</div>
	);
};

export default AppArticlesPage;
