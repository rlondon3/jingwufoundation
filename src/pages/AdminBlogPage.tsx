import React, { useState, useEffect } from 'react';
import { formatScheduled } from '../utils/schedule';
import {
	Plus,
	Search,
	Filter,
	Edit,
	Trash2,
	Eye,
	Calendar,
	User,
	Tag as TagIcon,
	ExternalLink,
	EyeOff,
	Send,
	Lock,
	Copy,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { blogService, BlogPost, BlogTag, articlePath, VISIBILITY_LABELS } from '../services/blogService';
import BlogEditor from '../components/blog/BlogEditor';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { useToast } from '../contexts/ToastContext';
import {
	deleteCloudinaryImage,
	deleteMultipleCloudinaryImages,
} from '../utils/cloudinaryUtils';

const AdminBlogPage = () => {
	const { showToast } = useToast();
	const [posts, setPosts] = useState<BlogPost[]>([]);
	const [tags, setTags] = useState<BlogTag[]>([]);
	const [loading, setLoading] = useState(true);
	const [searchQuery, setSearchQuery] = useState('');
	const [statusFilter, setStatusFilter] = useState<
		'all' | 'draft' | 'published'
	>('all');
	const [selectedTags, setSelectedTags] = useState<string[]>([]);
	const [showEditor, setShowEditor] = useState(false);
	const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
	const [showFilters, setShowFilters] = useState(false);
	const [deleteDialog, setDeleteDialog] = useState({
		isOpen: false,
		postId: 0,
		postTitle: '',
	});

	useEffect(() => {
		fetchData();
	}, []);

	const fetchData = async () => {
		try {
			setLoading(true);
			const [postsData, tagsData] = await Promise.all([
				blogService.getAllPosts(),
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

	const handleSearch = async () => {
		try {
			setLoading(true);
			const filters = {
				search: searchQuery.trim() || undefined,
				status: statusFilter !== 'all' ? statusFilter : undefined,
				tags: selectedTags.length > 0 ? selectedTags : undefined,
			};
			const filteredPosts = await blogService.getAllPosts(filters);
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
		setStatusFilter('all');
		setSelectedTags([]);
		await fetchData();
	};

	const handleCreatePost = () => {
		setEditingPost(null);
		setShowEditor(true);
	};

	const handleEditPost = (post: BlogPost) => {
		setEditingPost(post);
		setShowEditor(true);
	};

	const [statusChanging, setStatusChanging] = useState<number | null>(null);

	/** A private article's e-learning address, to paste into a playlist video or message */
	const copyLink = async (post: BlogPost) => {
		try {
			await navigator.clipboard.writeText(window.location.origin + articlePath(post));
			showToast(
				post.status === 'published'
					? 'Link copied'
					: 'Link copied. It works once the article is published.',
				'success'
			);
		} catch {
			showToast('Could not copy the link.', 'error');
		}
	};

	/** Take a post off the site (it stays as a draft) or put it back */
	const togglePublished = async (post: BlogPost) => {
		const next = post.status === 'published' ? 'draft' : 'published';
		try {
			setStatusChanging(post.id);
			await blogService.setStatus(post.id, next);
			showToast(
				next === 'draft'
					? `"${post.title}" unpublished. It is saved as a draft.`
					: `"${post.title}" published.`,
				'success'
			);
			await fetchData();
		} catch (error) {
			console.error('Error changing post status:', error);
			showToast('Could not change the article status. Please try again.', 'error');
		} finally {
			setStatusChanging(null);
		}
	};

	const handleDeletePost = (post: BlogPost) => {
		setDeleteDialog({
			isOpen: true,
			postId: post.id,
			postTitle: post.title,
		});
	};

	const confirmDelete = async () => {
		try {
			const postToDelete = posts.find((p) => p.id === deleteDialog.postId);

			// Delete the post from backend
			await blogService.deletePost(deleteDialog.postId);

			// Clean up Cloudinary images
			const imagesToCleanup: string[] = [];

			if (postToDelete?.banner_image) {
				imagesToCleanup.push(postToDelete.banner_image);
			}

			if (postToDelete?.media_urls && postToDelete.media_urls.length > 0) {
				imagesToCleanup.push(...postToDelete.media_urls);
			}

			// Clean up images in background (don't block UI)
			if (imagesToCleanup.length > 0) {
				deleteMultipleCloudinaryImages(imagesToCleanup).catch((error) => {
					console.warn('Failed to cleanup some Cloudinary images:', error);
				});
			}

			setDeleteDialog({ isOpen: false, postId: 0, postTitle: '' });
			showToast('Article deleted successfully', 'success');
			await fetchData();
		} catch (error) {
			console.error('Error deleting post:', error);
			showToast('Failed to delete article. Please try again.', 'error');
		}
	};

	const cancelDelete = () => {
		setDeleteDialog({ isOpen: false, postId: 0, postTitle: '' });
	};

	const handleSavePost = (savedPost: BlogPost) => {
		setShowEditor(false);
		setEditingPost(null);
		showToast(
			`Article ${editingPost ? 'updated' : 'created'} successfully!`,
			'success'
		);
		fetchData();
	};

	const handleCancelEdit = () => {
		setShowEditor(false);
		setEditingPost(null);
	};

	const getStatusColor = (status: string) => {
		return status === 'published'
			? 'bg-green-100 text-green-800'
			: 'bg-yellow-100 text-yellow-800';
	};

	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
		});
	};

	if (showEditor) {
		return (
			<BlogEditor
				post={editingPost}
				onSave={handleSavePost}
				onCancel={handleCancelEdit}
				mode={editingPost ? 'edit' : 'create'}
			/>
		);
	}

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='text-center'>
					<div className='animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600 mx-auto'></div>
					<p className='mt-4 text-gray-600'>Loading articles...</p>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen bg-gray-50'>
			<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
				{/* Header */}
				<div className='bg-white rounded-lg shadow-sm p-4 sm:p-6 mb-6'>
					<div className='flex flex-wrap items-center justify-between gap-3 mb-4'>
						<div>
							<h1 className='text-2xl font-bold text-gray-900'>
								Articles
							</h1>
							<p className='text-gray-600'>Create and manage articles</p>
						</div>
						<div className='flex flex-wrap gap-2 sm:gap-3'>
							<Link
								to='/articles'
								target='_blank'
								rel='noopener noreferrer'
								className='flex items-center gap-2 px-4 py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-colors'
							>
								<ExternalLink className='w-4 h-4' />
								View Public Articles
							</Link>
							<Link
								to='/app/articles'
								className='flex items-center gap-2 px-4 py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-colors'
							>
								View Series Articles
							</Link>
							<button
								onClick={handleCreatePost}
								className='flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
							>
								<Plus className='w-4 h-4' />
								Create Article
							</button>
						</div>
					</div>

					{/* Stats */}
					<div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
						<div className='bg-gray-50 rounded-lg p-4'>
							<div className='text-sm text-gray-600'>Total Articles</div>
							<div className='text-2xl font-bold text-gray-900'>
								{posts.length}
							</div>
						</div>
						<div className='bg-gray-50 rounded-lg p-4'>
							<div className='text-sm text-gray-600'>Published</div>
							<div className='text-2xl font-bold text-green-600'>
								{posts.filter((p) => p.status === 'published').length}
							</div>
						</div>
						<div className='bg-gray-50 rounded-lg p-4'>
							<div className='text-sm text-gray-600'>Drafts</div>
							<div className='text-2xl font-bold text-yellow-600'>
								{posts.filter((p) => p.status === 'draft').length}
							</div>
						</div>
						<div className='bg-gray-50 rounded-lg p-4'>
							<div className='text-sm text-gray-600'>Categories</div>
							<div className='text-2xl font-bold text-primary-600'>
								{tags.length}
							</div>
						</div>
					</div>
				</div>

				{/* Search and Filters */}
				<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
					<div className='flex flex-col lg:flex-row gap-4'>
						{/* Search Bar */}
						<div className='flex-1'>
							<div className='relative'>
								<Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5' />
								<input
									type='text'
									placeholder='Search articles...'
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
									className='w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
								/>
							</div>
						</div>

						{/* Status Filter */}
						<select
							value={statusFilter}
							onChange={(e) =>
								setStatusFilter(e.target.value as 'all' | 'draft' | 'published')
							}
							className='px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
						>
							<option value='all'>All Status</option>
							<option value='published'>Published</option>
							<option value='draft'>Drafts</option>
						</select>

						{/* Filter Button */}
						<button
							onClick={() => setShowFilters(!showFilters)}
							className='flex items-center gap-2 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors'
						>
							<Filter className='w-5 h-5' />
							Tags
						</button>

						{/* Search Button */}
						<button
							onClick={handleSearch}
							className='px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
						>
							Search
						</button>
					</div>

					{/* Tag Filter Panel */}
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

							{(searchQuery ||
								statusFilter !== 'all' ||
								selectedTags.length > 0) && (
								<button
									onClick={clearFilters}
									className='text-sm text-primary-600 hover:text-primary-700'
								>
									Clear all filters
								</button>
							)}
						</motion.div>
					)}
				</div>

				{/* Posts Table */}
				<div className='bg-white rounded-lg shadow-sm overflow-hidden'>
					{posts.length === 0 ? (
						<div className='text-center py-12'>
							<h3 className='text-xl font-medium text-gray-900 mb-2'>
								No articles found
							</h3>
							<p className='text-gray-600 mb-6'>
								Create your first article to get started.
							</p>
							<button
								onClick={handleCreatePost}
								className='inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors'
							>
								<Plus className='w-4 h-4' />
								Create First Post
							</button>
						</div>
					) : (
						<div className='overflow-x-auto'>
							<table className='min-w-full divide-y divide-gray-200'>
								<thead className='bg-gray-50'>
									<tr>
										<th className='px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
											Title
										</th>
										<th className='px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
											Status
										</th>
										<th className='px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
											Author
										</th>
										<th className='px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
											Date
										</th>
										<th className='px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
											Tags
										</th>
										{/* Pinned to the right edge: the buttons stay in view however wide the table gets */}
										<th className='sticky right-0 z-10 bg-gray-50 px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]'>
											Actions
										</th>
									</tr>
								</thead>
								<tbody className='bg-white divide-y divide-gray-200'>
									{posts.map((post) => (
										<tr
											key={post.id}
											className='group hover:bg-gray-50'
										>
											<td className='px-3 py-4'>
												<div>
													<div className='text-sm font-medium text-gray-900 max-w-xs truncate'>
														{post.title}
													</div>
													<div className='text-sm text-gray-500 max-w-xs truncate'>
														{post.excerpt}
													</div>
													{post.visibility && post.visibility !== 'public' && (
														<div className='mt-1.5 flex items-center gap-2 max-w-xs'>
															<code
																className='min-w-0 truncate text-xs text-gray-700 bg-gray-100 rounded px-1.5 py-0.5'
																title={window.location.origin + articlePath(post)}
															>
																{articlePath(post)}
															</code>
															<button
																type='button'
																onClick={() => copyLink(post)}
																className='shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded border border-gray-300 text-xs text-gray-700 hover:bg-gray-50'
																aria-label={`Copy the e-learning link for ${post.title}`}
															>
																<Copy className='w-3 h-3' />
																Copy link
															</button>
														</div>
													)}
												</div>
											</td>
											<td className='px-3 py-4'>
												<span
													className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
														post.status
													)}`}
												>
													{post.status}
												</span>
												{post.status === 'draft' && post.scheduled_at && (
													<span className='ml-1 mt-1 inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-800 whitespace-nowrap'>
														Publishes {formatScheduled(post.scheduled_at)}
													</span>
												)}
												{post.visibility && post.visibility !== 'public' && (
													<span
														className='ml-1 mt-1 inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 whitespace-nowrap'
														title={VISIBILITY_LABELS[post.visibility]}
													>
														<Lock className='w-3 h-3' />
														{post.visibility === 'series_pass' ? 'Series Pass' : 'Signed in'}
													</span>
												)}
											</td>
											<td className='px-3 py-4 whitespace-nowrap'>
												<div className='flex items-center'>
													<User className='w-4 h-4 text-gray-400 mr-2' />
													<span className='text-sm text-gray-900'>
														{post.author}
													</span>
												</div>
											</td>
											<td className='px-3 py-4 whitespace-nowrap'>
												<div className='flex items-center text-sm text-gray-500'>
													<Calendar className='w-4 h-4 mr-2' />
													{formatDate(post.published_at || post.created_at)}
												</div>
											</td>
											<td className='px-3 py-4'>
												<div className='flex flex-wrap gap-1'>
													{post.tags?.slice(0, 2).map((tag) => (
														<span
															key={tag}
															className='inline-flex items-center px-2 py-1 rounded-full text-xs bg-primary-100 text-primary-800'
														>
															<TagIcon className='w-3 h-3 mr-1' />
															{tag}
														</span>
													))}
													{post.tags && post.tags.length > 2 && (
														<span className='text-xs text-gray-500'>
															+{post.tags.length - 2}
														</span>
													)}
												</div>
											</td>
											<td className='sticky right-0 bg-white group-hover:bg-gray-50 px-3 py-4 whitespace-nowrap text-right text-sm font-medium shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]'>
												<div className='flex justify-end gap-2'>
													{post.status === 'published' && (
														<Link
															to={articlePath(post)}
															target='_blank'
															rel='noopener noreferrer'
															className='text-gray-500 hover:text-blue-500'
															title={
																post.visibility && post.visibility !== 'public'
																	? 'View in the e-learning'
																	: 'View public post'
															}
														>
															<Eye className='w-4 h-4' />
														</Link>
													)}
													<button
														onClick={() => togglePublished(post)}
														disabled={statusChanging === post.id}
														className='text-gray-500 hover:text-amber-600 disabled:opacity-40'
														title={
															post.status === 'published'
																? 'Unpublish (keeps it as a draft)'
																: 'Publish'
														}
														aria-label={
															post.status === 'published'
																? `Unpublish ${post.title}`
																: `Publish ${post.title}`
														}
													>
														{post.status === 'published' ? (
															<EyeOff className='w-4 h-4' />
														) : (
															<Send className='w-4 h-4' />
														)}
													</button>
													<button
														onClick={() => handleEditPost(post)}
														className='text-gray-500 hover:text-secondary-500'
														title='Edit post'
													>
														<Edit className='w-4 h-4' />
													</button>
													<button
														onClick={() => handleDeletePost(post)}
														className='text-gray-500 hover:text-red-500'
														title='Delete post'
													>
														<Trash2 className='w-4 h-4' />
													</button>
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</div>
			</div>

			{/* Confirm Dialog */}
			<ConfirmDialog
				isOpen={deleteDialog.isOpen}
				title='Delete Article'
				message={`Are you sure you want to delete "${deleteDialog.postTitle}"? This action cannot be undone and will also remove all associated images.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDelete}
				onCancel={cancelDelete}
			/>
		</div>
	);
};

export default AdminBlogPage;
