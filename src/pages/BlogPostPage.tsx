import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Calendar, Tag, Share2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { blogService, BlogPost } from '../services/blogService';
import { useToast } from '../contexts/ToastContext';
import { trackEvent } from '../utils/analytics';
const logo =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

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
				setError('Blog post not found');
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
		// Use the backend API URL for meta tag injection
		const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';
		return `${apiBaseUrl}/api/meta/blog/${post.slug}`;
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
			showToast('Blog link copied to clipboard!', 'success');
			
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
		// Basic HTML content rendering - you might want to use a proper markdown/HTML parser
		return { __html: content };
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
					<p className='mt-4 text-gray-600'>Loading blog post...</p>
				</div>
			</div>
		);
	}

	if (error || !post) {
		return (
			<div className='min-h-screen bg-gray-50'>
				<div className='flex items-center justify-center pt-32'>
					<div className='text-center'>
						<h1 className='text-2xl font-bold text-gray-900 mb-4'>
							Post Not Found
						</h1>
						<p className='text-gray-600 mb-8'>
							The blog post you're looking for doesn't exist.
						</p>
						<Link
							to='/blog'
							className='px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
						>
							Back to Blog
						</Link>
					</div>
				</div>
			</div>
		);
	}

	return (
		<>
			<Helmet>
				<title>{post.title} - Jing Wu Foundation Blog</title>
				<meta name="description" content={post.excerpt || `Read "${post.title}" on the Jing Wu Foundation blog`} />
				
				{/* Open Graph tags */}
				<meta property="og:title" content={post.title} />
				<meta property="og:description" content={post.excerpt || `Read "${post.title}" on the Jing Wu Foundation blog`} />
				<meta property="og:type" content="article" />
				<meta property="og:url" content={window.location.href} />
				{post.banner_image && (
					<meta property="og:image" content={post.banner_image} />
				)}
				<meta property="og:site_name" content="Jing Wu Foundation" />
				<meta property="article:author" content={post.author} />
				<meta property="article:published_time" content={post.published_at || post.created_at} />
				
				{/* Twitter Card tags */}
				<meta name="twitter:card" content="summary_large_image" />
				<meta name="twitter:title" content={post.title} />
				<meta name="twitter:description" content={post.excerpt || `Read "${post.title}" on the Jing Wu Foundation blog`} />
				{post.banner_image && (
					<meta name="twitter:image" content={post.banner_image} />
				)}
			</Helmet>
			
			<div className='min-h-screen bg-gray-50'>
				{/* Article */}
				<article className='max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12' ref={contentRef}>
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
									<img
										src={post.banner_image}
										alt={post.title}
										className='w-full h-full object-cover'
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
			</div>
		</>
	);
};

export default BlogPostPage;
