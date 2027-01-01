import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Crown, Lock } from 'lucide-react';
import FocusImage from '../common/FocusImage';
import ArticleMedia from './ArticleMedia';
import { blogService, BlogPost, MembersArticleRefusal } from '../../services/blogService';
import { safeHtml } from '../../utils/safeHtml';
import { stripDocumentHead } from '../../seo/content';
import { trackEvent } from '../../utils/analytics';

/**
 * A members' article read in place (inside a Series' learning portal), so the
 * member never leaves it. A Series Pass article shows its description and
 * the Series Pass offer to those without the Pass, as the article page does.
 */
const ArticleReader = ({ slug, onBack }: { slug: string; onBack: () => void }) => {
	const [post, setPost] = useState<BlogPost | null>(null);
	const [refusal, setRefusal] = useState<MembersArticleRefusal | null>(null);
	const [failed, setFailed] = useState(false);
	const [current, setCurrent] = useState(slug);

	useEffect(() => {
		let live = true;
		setPost(null);
		setRefusal(null);
		setFailed(false);
		blogService
			.getMembersPost(current)
			.then((data) => {
				if (!live) return;
				if ('moved' in data) return setCurrent(data.moved);
				setPost(data);
				trackEvent('article_view', {
					article_title: data.title,
					article_slug: data.slug,
					author: data.author,
				});
			})
			.catch((err) => {
				if (!live) return;
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
				const data = (err as any)?.response?.data;
				if (data?.needs === 'series_pass') setRefusal(data);
				else setFailed(true);
			});
		return () => {
			live = false;
		};
	}, [current]);

	const shown = post || refusal;
	return (
		<article>
			<button
				type='button'
				onClick={onBack}
				className='mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-secondary-700 hover:text-secondary-800'
			>
				<ArrowLeft className='w-4 h-4' /> Back
			</button>
			{failed ? (
				<p className='text-gray-600'>This article isn't available.</p>
			) : !shown ? (
				<div className='flex justify-center py-10'>
					<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600' />
				</div>
			) : (
				<>
					{shown.banner_image && (
						<div className='aspect-video md:aspect-[2/1] overflow-hidden rounded-lg mb-6'>
							<FocusImage
								src={shown.banner_image}
								alt={shown.title}
								className='w-full h-full object-cover'
								focus={shown.banner_focus}
							/>
						</div>
					)}
					<h2 className='m-0 mb-3 text-2xl md:text-3xl font-bold text-gray-900'>{shown.title}</h2>
					{refusal ? (
						<>
							{refusal.excerpt && <p className='text-lg text-gray-700 mb-6'>{refusal.excerpt}</p>}
							<div className='rounded-lg border border-primary-200 bg-primary-50 p-6'>
								<p className='m-0 font-semibold text-primary-900 flex items-center gap-2'>
									<Lock className='w-5 h-5' /> This article is for Series Pass members
								</p>
								<p className='mt-2 mb-4 text-gray-700'>
									The Series Pass opens a full Series of your choice and the members' articles that go with them.
								</p>
								<Link
									to='/app/series'
									className='inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium no-underline'
								>
									<Crown className='w-4 h-4' /> Get the Series Pass <ArrowRight className='w-4 h-4' />
								</Link>
							</div>
						</>
					) : (
						post && (
							<>
								{post.excerpt && (
									<p className='text-lg text-gray-700 font-medium leading-relaxed mb-6 p-5 bg-gray-100 rounded-lg border-l-4 border-primary-600'>
										{post.excerpt}
									</p>
								)}
								<div
									className='prose prose-lg'
									style={{ maxWidth: 'none' }}
									dangerouslySetInnerHTML={{
										__html: safeHtml(stripDocumentHead(post.content)),
									}}
								/>
								<ArticleMedia post={post} />
							</>
						)
					)}
				</>
			)}
		</article>
	);
};

export default ArticleReader;
