import React, { useState, useEffect, useRef } from 'react';
import NewsletterSignup from '../components/newsletter/NewsletterSignup';
import FocusImage from '../components/common/FocusImage';
import { useParams, Link } from 'react-router-dom';
import { Calendar, Tag, Share2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { blogService, BlogPost } from '../services/blogService';
import { useToast } from '../contexts/ToastContext';
import { trackEvent } from '../utils/analytics';
import Seo from '../components/seo/Seo';
import { blogPostSeo, notFoundSeo } from '../seo/routes';
import { stripDocumentHead } from '../seo/content';
const logo =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

/**
 * Newsletter sign-up card shown with every article. Articles carry their own
 * <style> with bare h2/p rules that apply page-wide, so the card sets its own
 * look explicitly on each element.
 */
const NewsletterCard = ({ source }: { source: string }) => (
	<div className='rounded-lg bg-white border border-gray-200 shadow-sm p-6 font-sans'>
		<p className='m-0 mb-2 p-0 indent-0 text-left text-xs font-semibold uppercase tracking-wider text-secondary-600'>
			Newsletter
		</p>
		<h2 className='m-0 mb-2 p-0 border-0 bg-none bg-transparent text-left text-xl leading-snug font-bold tracking-normal text-gray-900 font-sans before:content-none after:content-none'>
			Get new articles by email
		</h2>
		<NewsletterSignup variant='card' source={source} />
	</div>
);

const BlogPostPage = () => {
	const { slug } = useParams<{ slug: string }>();
	const { showToast } = useToast();
	const [post, setPost] = useState<BlogPost | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [scrollProgress, setScrollProgress] = useState<Set<number>>(new Set());
	const contentRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const fetchPost = async () => {
			if (!slug) return;

			try {
				setLoading(true);
				const postData = await blogService.getPostBySlug(slug);
				setPost(postData);
			} catch (err) {
				console.error('Error fetching blog post:', err);
				setError('Article not found');
			} finally {
				setLoading(false);
			}
		};

		fetchPost();
	}, [slug]);

	// Track article view when post loads
	useEffect(() => {
		if (post && !loading) {
			trackEvent('article_view', {
				article_title: post.title,
				article_slug: post.slug,
				author: post.author
			});
		}
	}, [post, loading]);

	// Scroll progress tracking
	useEffect(() => {
		const handleScroll = () => {
			if (!contentRef.current) return;

			const scrollTop = window.scrollY;
			const docHeight = contentRef.current.offsetHeight;
			const winHeight = window.innerHeight;
			const scrollPercent = Math.round((scrollTop / (docHeight - winHeight)) * 100);

			// Track at 25%, 50%, 75%, and 100% milestones
			const milestones = [25, 50, 75, 100];
			milestones.forEach(milestone => {
				if (scrollPercent >= milestone && !scrollProgress.has(milestone)) {
					setScrollProgress(prev => new Set(prev).add(milestone));
					trackEvent('scroll_progress', {
						percentage: milestone,
						article_title: post?.title,
						article_slug: post?.slug
					});
				}
			});
		};

		if (post && !loading) {
			window.addEventListener('scroll', handleScroll, { passive: true });
			return () => window.removeEventListener('scroll', handleScroll);
		}
	}, [post, loading, scrollProgress]);

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	};

	const getShareUrl = () => {
		if (!post) return window.location.href;
		// The page itself now carries server-rendered Open Graph tags
		return blogPostSeo(post).canonical ?? window.location.href;
	};

	const handleShare = async () => {
		trackEvent('article_share', {
			article_title: post?.title,
			article_slug: post?.slug,
			share_method: 'native_share'
		});

		if (navigator.share && post) {
			try {
				await navigator.share({
					title: post.title,
					text: post.excerpt,
					url: getShareUrl(),
				});
			} catch (error) {
				// Fallback to copying URL if share fails or is cancelled
				if (error.name !== 'AbortError') {
					copyToClipboard();
				}
			}
		} else {
			copyToClipboard();
		}
	};

	const copyToClipboard = async () => {
		try {
			const shareUrl = getShareUrl();
			await navigator.clipboard.writeText(shareUrl);
			showToast('Article link copied to clipboard!', 'success');
			
			trackEvent('article_share', {
				article_title: post?.title,
				article_slug: post?.slug,
				share_method: 'copy_link'
			});
		} catch (error) {
			console.error('Failed to copy to clipboard:', error);
			showToast('Failed to copy link. Please try again.', 'error');
		}
	};

	const renderContent = (content: string) => {
		// Posts saved as whole HTML documents carry their own <title>/<meta>;
		// drop those so the page has one set of metadata, in <head>.
		return { __html: stripDocumentHead(content) };
	};

	const renderMedia = () => {
		if (!post?.media_urls || post.media_urls.length === 0) return null;

		return (
			<div className='my-8'>
				<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
					{post.media_urls.map((url, index) => {
						const mediaType = post.media_types?.[index] || 'image';

						if (mediaType === 'video') {
							// Check if it's a YouTube or Vimeo embed
							if (
								url.includes('youtube.com') ||
								url.includes('youtu.be') ||
								url.includes('vimeo.com')
							) {
								return (
									<div
										key={index}
										className='aspect-video'
									>
										<iframe
											src={url}
											className='w-full h-full rounded-lg'
											allowFullScreen
											title={`Video ${index + 1}`}
										/>
									</div>
								);
							} else {
								return (
									<div
										key={index}
										className='aspect-video'
									>
										<video
											src={url}
											controls
											className='w-full h-full rounded-lg object-cover'
										/>
									</div>
								);
							}
						} else {
							return (
								<div
									key={index}
									className='aspect-video'
								>
									<img
										src={url}
										alt={`Media ${index + 1}`}
										className='w-full h-full rounded-lg object-cover'
									/>
								</div>
							);
						}
					})}
				</div>
			</div>
		);
	};

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='text-center'>
					<div className='animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600 mx-auto'></div>
					<p className='mt-4 text-gray-600'>Loading article...</p>
				</div>
			</div>
		);
	}

	if (error || !post) {
		return (
			<div className='min-h-screen bg-gray-50'>
				<Seo data={notFoundSeo()} />
				<div className='flex items-center justify-center pt-32'>
					<div className='text-center'>
						<h1 className='text-2xl font-bold text-gray-900 mb-4'>
							Article Not Found
						</h1>
						<p className='text-gray-600 mb-8'>
							The article you're looking for doesn't exist.
						</p>
						<Link
							to='/articles'
							className='px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
						>
							Back to Articles
						</Link>
					</div>
				</div>
			</div>
		);
	}

	return (
		<>
			<Seo data={blogPostSeo(post)} />
			
			<div className='min-h-screen bg-gray-50'>
				{/* Article, with the newsletter card in a sticky sidebar on wide screens */}
				<div className='max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-10 xl:gap-12'>
				<article className='min-w-0' ref={contentRef}>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.6 }}
					>
						{/* Header */}
						<header className='mb-8'>
							{/* Tags */}
							{post.tags && post.tags.length > 0 && (
								<div className='flex flex-wrap gap-2 mb-6 mt-6'>
									{post.tags.map((tag) => (
										<span
											key={tag}
											className='inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-800'
										>
											<Tag className='w-3 h-3' />
											{tag}
										</span>
									))}
								</div>
							)}

							{/* Title */}
							<h1 className='text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight'>
								{post.title}
							</h1>

							{/* Meta */}
							<div className='flex flex-wrap items-center gap-6 text-gray-600 mb-6'>
								<div className='flex items-center gap-0.5'>
									<img
										src={logo}
										alt='Author avatar'
										className='w-10 h-10 rounded-full object-contain'
									/>
									<span>{post.author}</span>
								</div>
								<div className='flex items-center gap-2'>
									<Calendar className='w-5 h-5' />
									<span>{formatDate(post.published_at || post.created_at)}</span>
								</div>
								<button
									onClick={handleShare}
									className='flex items-center gap-2 text-primary-600 hover:text-primary-700 transition-colors'
								>
									<Share2 className='w-5 h-5' />
									Share
								</button>
							</div>

							{/* Featured Image */}
							{post.banner_image && (
								<div className='aspect-video md:aspect-[2/1] overflow-hidden rounded-lg mb-8'>
									<FocusImage
										src={post.banner_image}
										alt={post.title}
										className='w-full h-full object-cover'
										focus={post.banner_focus}
									/>
								</div>
							)}

							{/* Excerpt */}
							{post.excerpt && (
								<div className='text-xl text-gray-700 font-medium leading-relaxed mb-8 p-6 bg-gray-100 rounded-lg border-l-4 border-primary-600'>
									{post.excerpt}
								</div>
							)}
						</header>

						{/* Content */}
						<div className='bg-white rounded-lg shadow-sm p-8'>
							<div
								className='prose prose-lg'
								style={{ maxWidth: 'none' }}
								dangerouslySetInnerHTML={renderContent(post.content)}
							/>

							{/* Media */}
							{renderMedia()}
						</div>

						{/* Newsletter card after the article on phones and tablets; on wide
						    screens it sits in the sticky sidebar instead */}
						<div className='lg:hidden mt-10'>
							<NewsletterCard source={`article-${post.id}`} />
						</div>

						{/* Footer */}
						<footer className='mt-12 pt-8 border-t border-gray-200'>
							<div className='flex items-center justify-between'>
								<div>
									<p className='text-sm text-gray-600'>
										Published on{' '}
										{formatDate(post.published_at || post.created_at)}
									</p>
									{post.updated_at !== post.created_at && (
										<p className='text-sm text-gray-500'>
											Last updated on {formatDate(post.updated_at)}
										</p>
									)}
								</div>

								<button
									onClick={handleShare}
									className='flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
								>
									<Share2 className='w-4 h-4' />
									Share Article
								</button>
							</div>
						</footer>
					</motion.div>
				</article>

				<aside aria-label='Newsletter' className='hidden lg:block'>
					<div className='sticky top-24'>
						<NewsletterCard source={`article-${post.id}`} />
					</div>
				</aside>
				</div>
			</div>
		</>
	);
};

export default BlogPostPage;
