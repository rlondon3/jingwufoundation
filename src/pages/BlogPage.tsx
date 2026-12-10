import React, { useState, useEffect } from 'react';
import FocusImage from '../components/common/FocusImage';
import {
	Search,
	Filter,
	Calendar,
	Tag,
	ArrowRight,
	ChevronLeft,
	ChevronRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { blogService, BlogPost, BlogTag } from '../services/blogService';
import Seo from '../components/seo/Seo';
const xingyi2 = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240654/Xingyi2_vvsdp6.jpg';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const BlogPage = () => {
	const [posts, setPosts] = useState<BlogPost[]>([]);
	const [tags, setTags] = useState<BlogTag[]>([]);
	const [loading, setLoading] = useState(true);
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedTags, setSelectedTags] = useState<string[]>([]);
	const [showFilters, setShowFilters] = useState(false);
	const [currentPage, setCurrentPage] = useState(1);
	const postsPerPage = 4;

	useEffect(() => {
		const fetchData = async () => {
			try {
				setLoading(true);
				const [postsData, tagsData] = await Promise.all([
					blogService.getPublishedPosts(),
					blogService.getAllTags(),
				]);
				setPosts(postsData);
				setTags(tagsData);
			} catch (error) {
				console.error('Error fetching blog data:', error);
			} finally {
				setLoading(false);
			}
		};

		fetchData();
	}, []);

	const handleSearch = async () => {
		if (!searchQuery.trim() && selectedTags.length === 0) {
			const postsData = await blogService.getPublishedPosts();
			setPosts(postsData);
			return;
		}

		try {
			setLoading(true);
			const filteredPosts = await blogService.searchPostsAdvanced({
				search: searchQuery.trim() || undefined,
				tags: selectedTags.length > 0 ? selectedTags : undefined,
			});
			setPosts(filteredPosts);
		} catch (error) {
			console.error('Error searching posts:', error);
		} finally {
			setLoading(false);
		}
	};

	const handleTagSelect = (tagName: string) => {
		setSelectedTags((prev) =>
			prev.includes(tagName)
				? prev.filter((tag) => tag !== tagName)
				: [...prev, tagName]
		);
	};

	const clearFilters = async () => {
		setSearchQuery('');
		setSelectedTags([]);
		try {
			const postsData = await blogService.getPublishedPosts();
			setPosts(postsData);
		} catch (error) {
			console.error('Error clearing filters:', error);
		}
	};

	const truncateText = (text: string, maxLength: number) => {
		return text.length > maxLength
			? text.substring(0, maxLength) + '...'
			: text;
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric',
		});
	};

	// Pagination logic
	const totalPages = Math.ceil(posts.length / postsPerPage);
	const startIndex = (currentPage - 1) * postsPerPage;
	const endIndex = startIndex + postsPerPage;
	const currentPosts = posts.slice(startIndex, endIndex);

	const handlePageChange = (page: number) => {
		setCurrentPage(page);
		window.scrollTo({ top: 0, behavior: 'smooth' });
	};

	// Reset to page 1 when posts change (e.g., after search)
	useEffect(() => {
		setCurrentPage(1);
	}, [posts]);

	// Shown straight away, so the page opens on its dark header photo
	// (not a blank light screen) while the content below loads
	const hero = (
		<div className='relative h-96 overflow-hidden'>
			<div
				className='absolute inset-0 bg-cover bg-center bg-no-repeat'
				style={{
					backgroundImage: `url(${xingyi2})`,
					backgroundPosition: 'center 30%',
				}}
			/>
			<div className='absolute inset-0 bg-black/75' />

			<div className='relative h-full flex items-center justify-center'>
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.8 }}
					className='text-center text-white'
				>
					<h1 className='text-4xl md:text-5xl font-bold mb-4'>Articles</h1>
					<p className='text-xl text-white/90 max-w-2xl mx-auto'>
						Research, essays and technical writing on the internal arts
					</p>
				</motion.div>
			</div>
		</div>
	);

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50'>
				<Seo route='/articles' />
				{hero}
				<div className='flex flex-col items-center justify-center py-24'>
					<div className='animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600'></div>
					<p className='mt-4 text-gray-600'>Loading articles...</p>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route='/articles' />
			{hero}

			{/* Main Content */}
			<div className='max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12'>
				<div className='max-w-6xl mx-auto'>
					{/* Blog Content Section */}
					<div>
						{/* Search and Filters */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.6, delay: 0.1 }}
							className='bg-white rounded-lg shadow-sm p-6 mb-8'
						>
							<div className='flex flex-col lg:flex-row gap-4'>
								{/* Search Bar */}
								<div className='flex-1'>
									<div className='relative'>
										<Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5' />
										<input
											type='text'
											placeholder='Search articles by title or keywords...'
											value={searchQuery}
											onChange={(e) => setSearchQuery(e.target.value)}
											onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
											className='w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
										/>
									</div>
								</div>

								{/* Filter Button */}
								<button
									onClick={() => setShowFilters(!showFilters)}
									className='flex items-center gap-2 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors'
								>
									<Filter className='w-5 h-5' />
									Filters
								</button>

								{/* Search Button */}
								<button
									onClick={handleSearch}
									className='px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
								>
									Search
								</button>
							</div>

							{/* Filter Panel */}
							{showFilters && (
								<motion.div
									initial={{ opacity: 0, height: 0 }}
									animate={{ opacity: 1, height: 'auto' }}
									exit={{ opacity: 0, height: 0 }}
									className='mt-6 pt-6 border-t border-gray-200'
								>
									<div className='mb-4'>
										<h3 className='text-sm font-medium text-gray-700 mb-3'>
											Filter by Tags
										</h3>
										<div className='flex flex-wrap gap-2'>
											{tags.map((tag) => (
												<button
													key={tag.tag_name}
													onClick={() => handleTagSelect(tag.tag_name)}
													className={`px-3 py-1 rounded-full text-sm transition-colors ${
														selectedTags.includes(tag.tag_name)
															? 'bg-primary-600 text-white'
															: 'bg-gray-100 text-gray-700 hover:bg-gray-200'
													}`}
												>
													{tag.tag_name} ({tag.post_count})
												</button>
											))}
										</div>
									</div>

									{(searchQuery || selectedTags.length > 0) && (
										<button
											onClick={clearFilters}
											className='text-sm text-primary-600 hover:text-primary-700'
										>
											Clear all filters
										</button>
									)}
								</motion.div>
							)}
						</motion.div>

						{/* Blog Posts Grid */}
						{posts.length === 0 ? (
							<motion.div
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								className='text-center py-12'
							>
								<h3 className='text-xl font-medium text-gray-900 mb-2'>
									No articles found
								</h3>
								<p className='text-gray-600'>
									Try adjusting your search criteria or check back later for new
									content.
								</p>
							</motion.div>
						) : (
							<div className='grid grid-cols-1 md:grid-cols-2 gap-8'>
								{currentPosts.map((post, index) => (
									<motion.article
										key={post.id}
										initial={{ opacity: 0, y: 20 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{ duration: 0.6, delay: index * 0.1 }}
										className='bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow group flex flex-col'
									>
										{/* Featured Image */}
										{(
											<div className='aspect-video overflow-hidden'>
												<FocusImage
													src={post.banner_image || logo}
													alt={post.title}
													className='w-full h-full object-cover group-hover:scale-105 transition-transform duration-300'
													focus={post.banner_focus}
												/>
											</div>
										)}

										{/* Content */}
										<div className='p-6 flex flex-col flex-1'>
											{/* Tags */}
											{post.tags && post.tags.length > 0 && (
												<div className='flex flex-wrap gap-2 mb-3'>
													{post.tags.slice(0, 3).map((tag) => (
														<span
															key={tag}
															className='inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800'
														>
															<Tag className='w-3 h-3' />
															{tag}
														</span>
													))}
													{post.tags.length > 3 && (
														<span className='text-xs text-gray-500'>
															+{post.tags.length - 3} more
														</span>
													)}
												</div>
											)}

											{/* Title */}
											<h2 className='text-xl font-bold text-gray-900 mb-3 group-hover:text-primary-600 transition-colors line-clamp-2 min-h-[3.5rem]'>
												{truncateText(post.title, 60)}
											</h2>

											{/* Excerpt */}
											<p className='text-gray-600 mb-4 leading-relaxed'>
												{truncateText(post.excerpt, 120)}
											</p>

											{/* Meta */}
											<div className='mt-auto flex items-center justify-between text-sm text-gray-500 mb-4'>
												<div className='flex items-center gap-4'>
													<div className='flex items-center gap-0.5'>
														<img 
															src={logo} 
															alt="Author avatar" 
															className='w-8 h-8 rounded-full object-contain'
														/>
														{post.author}
													</div>
													<div className='flex items-center gap-1'>
														<Calendar className='w-4 h-4' />
														{formatDate(post.published_at || post.created_at)}
													</div>
												</div>
											</div>

											{/* Read More Link */}
											<Link
												to={`/articles/${post.slug}`}
												className='inline-flex items-center gap-2 text-primary-600 hover:text-primary-700 font-medium transition-colors'
											>
												Read More
												<ArrowRight className='w-4 h-4' />
											</Link>
										</div>
									</motion.article>
								))}
							</div>
						)}

						{/* Pagination Controls */}
						{posts.length > 0 && totalPages > 1 && (
							<motion.div
								className='flex justify-center items-center gap-2 mt-12'
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.6, delay: 0.3 }}
							>
								{/* Previous Button */}
								<button
									onClick={() => handlePageChange(currentPage - 1)}
									disabled={currentPage === 1}
									className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
										currentPage === 1
											? 'border-gray-300 text-gray-400 cursor-not-allowed'
											: 'border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400'
									}`}
								>
									<ChevronLeft className='w-4 h-4' />
									Previous
								</button>

								{/* Page Numbers */}
								<div className='flex gap-1'>
									{Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
										<button
											key={page}
											onClick={() => handlePageChange(page)}
											className={`px-3 py-2 rounded-lg border transition-colors ${
												currentPage === page
													? 'border-primary-500 bg-primary-500 text-white'
													: 'border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400'
											}`}
										>
											{page}
										</button>
									))}
								</div>

								{/* Next Button */}
								<button
									onClick={() => handlePageChange(currentPage + 1)}
									disabled={currentPage === totalPages}
									className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
										currentPage === totalPages
											? 'border-gray-300 text-gray-400 cursor-not-allowed'
											: 'border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400'
									}`}
								>
									Next
									<ChevronRight className='w-4 h-4' />
								</button>
							</motion.div>
						)}
					</div>
				</div>
			</div>
		</div>
	);
};

export default BlogPage;
