import React, { useState, useEffect } from 'react';
import NewsBody from '../components/news/NewsBody';
import { useParams } from 'react-router-dom';
import { Clock, User, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import newsService, { NewsItem } from '../services/newsService';
import { motion } from 'framer-motion';
import { safeHref } from '../utils/safeHtml';

const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const NewsPage = () => {
	const { id } = useParams<{ id: string }>();
	const [newsItem, setNewsItem] = useState<NewsItem | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const fetchNewsItem = async () => {
			if (!id) {
				setError('News article ID not found');
				setLoading(false);
				return;
			}

			try {
				setLoading(true);
				const news = await newsService.getNews(parseInt(id));
				setNewsItem(news);
				setError(null);
			} catch (err) {
				console.error('Error fetching news item:', err);
				setError('Failed to load news article. Please try again later.');
			} finally {
				setLoading(false);
			}
		};

		fetchNewsItem();
	}, [id]);

	if (loading) {
		return (
			<div className="p-6">
				<div className="max-w-4xl mx-auto">
					<div className="flex justify-center items-center h-64">
						<div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
					</div>
				</div>
			</div>
		);
	}

	if (error || !newsItem) {
		return (
			<div className="p-6">
				<div className="max-w-4xl mx-auto">
					<div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6">
						<span className="block sm:inline">{error || 'News article not found'}</span>
					</div>
					<Link
						to="/app"
						className="inline-flex items-center gap-2 text-primary-600 hover:text-primary-800 transition-colors"
					>
						<ArrowLeft className="w-4 h-4" />
						Back to Dashboard
					</Link>
				</div>
			</div>
		);
	}

	return (
		<div className="p-6">
			<div className="max-w-4xl mx-auto">
				{/* Back navigation */}
				<Link
					to="/app"
					className="inline-flex items-center gap-2 text-primary-600 hover:text-primary-800 transition-colors mb-6"
				>
					<ArrowLeft className="w-4 h-4" />
					Back to Dashboard
				</Link>

				{/* News article */}
				<motion.article
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.5 }}
					className="bg-white rounded-lg shadow-lg overflow-hidden"
				>
					{/* Thumbnail */}
					<div className="w-full h-64 md:h-80 overflow-hidden">
						<img
							src={newsItem.thumbnail_url || logo}
							alt={newsItem.title}
							className="w-full h-full object-cover"
						/>
					</div>

					{/* Content */}
					<div className="p-6 md:p-8">
						{/* Important badge */}
						{newsItem.is_important && (
							<div className="mb-4">
								<span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
									Important
								</span>
							</div>
						)}

						{/* Title */}
						<h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
							{newsItem.title}
						</h1>

						{/* Meta information */}
						<div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-6 pb-6 border-b border-gray-200">
							<div className="flex items-center gap-1">
								<User className="w-4 h-4" />
								<span>{newsItem.author_name}</span>
							</div>
							<div className="flex items-center gap-1">
								<Clock className="w-4 h-4" />
								<span>{new Date(newsItem.created_at).toLocaleDateString()}</span>
							</div>
							{newsItem.view_count && (
								<span>{newsItem.view_count} views</span>
							)}
						</div>

						{/* Description */}
						{newsItem.description && (
							<div className="text-lg text-gray-700 mb-6 font-medium">
								{newsItem.description}
							</div>
						)}

						{/* Main content */}
						<NewsBody
							body={newsItem.body}
							className="max-w-none"
							plain={(body) => (
								<div className="prose prose-lg max-w-none">
									{body.split('\n').map((paragraph, index) => (
										<p key={index} className="mb-4 text-gray-800 leading-relaxed">
											{paragraph}
										</p>
									))}
								</div>
							)}
						/>

						{newsItem.button_text && newsItem.button_url && (
							<div className="mt-6">
								<a
									href={safeHref(newsItem.button_url)}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-block px-6 py-3 bg-primary-700 text-white font-semibold rounded-lg hover:bg-primary-800 transition-colors"
								>
									{newsItem.button_text}
								</a>
							</div>
						)}

						{/* Tags */}
						{newsItem.tags && newsItem.tags.length > 0 && (
							<div className="mt-8 pt-6 border-t border-gray-200">
								<h3 className="text-sm font-medium text-gray-900 mb-3">Tags:</h3>
								<div className="flex flex-wrap gap-2">
									{newsItem.tags.map((tag, index) => (
										<span
											key={index}
											className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-gray-100 text-gray-800"
										>
											{tag}
										</span>
									))}
								</div>
							</div>
						)}
					</div>
				</motion.article>
			</div>
		</div>
	);
};

export default NewsPage;