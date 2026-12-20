import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, FileText, Users } from 'lucide-react';
import FocusImage from '../common/FocusImage';
import { blogService, MembersArticle } from '../../services/blogService';

const dateOf = (a: MembersArticle) =>
	new Date(a.published_at || a.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * Resources: the articles written for the e-learning. Members' articles for
 * everyone signed in; Series Pass articles only for Pass holders (the server
 * leaves them out for everyone else). Hidden when there are none.
 */
const MembersArticles = () => {
	const [articles, setArticles] = useState<MembersArticle[] | null>(null);

	useEffect(() => {
		blogService
			.getMembersArticles()
			.then((d) => setArticles(d.articles))
			.catch(() => setArticles([]));
	}, []);

	if (!articles?.length) return null;

	return (
		<section aria-labelledby='members-articles-heading' className='mt-12'>
			<h2 id='members-articles-heading' className='text-xl font-bold mb-4'>
				Articles
			</h2>
			<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
				{articles.map((a) => (
					<Link
						key={a.id}
						to={`/app/articles/${a.slug}`}
						className='group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow no-underline'
					>
						{a.banner_image ? (
							<FocusImage
								src={a.banner_image}
								focus={a.banner_focus}
								alt=''
								className='h-40 w-full object-cover'
								loading='lazy'
							/>
						) : (
							<div className='flex h-40 items-center justify-center bg-gray-100 text-gray-400'>
								<FileText className='h-10 w-10' />
							</div>
						)}
						<div className='flex flex-1 flex-col p-4'>
							<div className='mb-2 flex items-center justify-between gap-2 text-xs'>
								{a.visibility === 'series_pass' ? (
									<span className='inline-flex items-center gap-1 rounded-full bg-secondary-100 px-2 py-0.5 font-medium text-secondary-800'>
										<Crown className='h-3 w-3' />
										Series Pass
									</span>
								) : (
									<span className='inline-flex items-center gap-1 rounded-full bg-primary-100 px-2 py-0.5 font-medium text-primary-800'>
										<Users className='h-3 w-3' />
										Members
									</span>
								)}
								<span className='text-gray-500'>{dateOf(a)}</span>
							</div>
							<h3 className='m-0 text-lg font-semibold text-gray-900 group-hover:text-primary-700 line-clamp-2'>{a.title}</h3>
							{a.excerpt && <p className='m-0 mt-1 text-sm text-gray-600 line-clamp-3'>{a.excerpt}</p>}
						</div>
					</Link>
				))}
			</div>
		</section>
	);
};

export default MembersArticles;
