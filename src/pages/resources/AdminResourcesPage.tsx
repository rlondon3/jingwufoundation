import React, { useState, useEffect } from 'react';
import { useToast } from '../../contexts/ToastContext';
import { 
  Plus, 
  Pencil, 
  MessageSquareQuote,
  Trash2, 
  FileText, 
  Video, 
  Music, 
  BookOpen,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Eye
} from 'lucide-react';
import ResourceEditor, { type ResourceExtras } from '../../components/resources/ResourceEditor';
import { ReaderFeedbackModal } from '../../components/admin/ReaderFeedbackModal';
import publicationFeedbackService, { apiError } from '../../services/publicationFeedbackService';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Alert from '../../components/ui/Alert';
import resourceService, { Resource } from '../../services/resourceService';

const AdminResourcesPage = () => {
	const { showToast } = useToast();
	const [resources, setResources] = useState<Resource[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [showEditor, setShowEditor] = useState(false);
	const [editingResource, setEditingResource] = useState<Resource | null>(null);
	// Reader feedback window for one ebook (invite readers, choose answers)
	const [feedbackFor, setFeedbackFor] = useState<Resource | null>(null);
	
	// Pagination
	const [currentPage, setCurrentPage] = useState(1);
	const [resourcesPerPage] = useState(10);
	
	// Search and filtering
	const [searchTerm, setSearchTerm] = useState('');
	const [typeFilter, setTypeFilter] = useState<string>('all');
	const [statusFilter, setStatusFilter] = useState<string>('all');
	
	// View modal
	const [showViewModal, setShowViewModal] = useState(false);
	const [viewingResource, setViewingResource] = useState<Resource | null>(null);
	const [deleteDialog, setDeleteDialog] = useState<{
		isOpen: boolean;
		resourceId: number | null;
		resourceTitle: string;
	}>({
		isOpen: false,
		resourceId: null,
		resourceTitle: '',
	});
	const [alert, setAlert] = useState<{
		isOpen: boolean;
		type: 'success' | 'error' | 'warning' | 'info';
		title: string;
		message: string;
	}>({
		isOpen: false,
		type: 'info',
		title: '',
		message: '',
	});

	useEffect(() => {
		fetchResources();
	}, []);

	const fetchResources = async () => {
		try {
			setLoading(true);
			setError(null); // Clear any previous errors
			const data = await resourceService.getAdminResources();
			// Ensure data is an array before setting it
			setResources(Array.isArray(data) ? data : []);
		} catch (err) {
			console.error('Failed to fetch resources:', err);
			setError('Failed to load resources. Please try again later.');
			setResources([]); // Ensure resources stays as an empty array on error
		} finally {
			setLoading(false);
		}
	};

	// Ebook questions are saved after the ebook itself (they need its id)
	const saveExtras = async (resourceId: number, extras?: ResourceExtras) => {
		if (!extras?.feedbackQuestions) return;
		try {
			await publicationFeedbackService.syncQuestions(
				resourceId,
				extras.feedbackQuestions.before,
				extras.feedbackQuestions.after
			);
		} catch (err) {
			showToast(apiError(err, 'The ebook was saved, but its reader feedback questions were not'), 'error');
		}
	};

	const handleSave = async (resource: Partial<Resource>, extras?: ResourceExtras) => {
		try {
			if (editingResource) {
				const updated = await resourceService.updateResource(
					editingResource.id,
					resource
				);
				setResources((prevResources) => 
					Array.isArray(prevResources) 
						? prevResources.map((r) => (r.id === updated.id ? updated : r))
						: [updated]
				);
				await saveExtras(updated.id, extras);
				showToast(`Resource "${updated.title}" updated successfully!`, 'success');
			} else {
				const created = await resourceService.createResource(
					resource as Omit<Resource, 'id' | 'created_at' | 'updated_at'>
				);
				setResources((prevResources) => 
					Array.isArray(prevResources) 
						? [...prevResources, created]
						: [created]
				);
				await saveExtras(created.id, extras);
				showToast(`Resource "${created.title}" created successfully!`, 'success');
			}
			setShowEditor(false);
			setEditingResource(null);
			setError(null); // Clear any previous errors
		} catch (err) {
			console.error('Failed to save resource:', err);
			setError('Failed to save resource. Please try again.');
			showToast('Failed to save resource. Please try again.', 'error');
		}
	};

	const handleDelete = (resource: Resource) => {
		setDeleteDialog({
			isOpen: true,
			resourceId: resource.id,
			resourceTitle: resource.title,
		});
	};

	const confirmDelete = async () => {
		if (!deleteDialog.resourceId) return;

		try {
			await resourceService.deleteResource(deleteDialog.resourceId);
			setResources((prevResources) => 
				Array.isArray(prevResources) 
					? prevResources.filter((r) => r.id !== deleteDialog.resourceId)
					: []
			);
			setDeleteDialog({ isOpen: false, resourceId: null, resourceTitle: '' });

			// Show success alert
			setAlert({
				isOpen: true,
				type: 'success',
				title: 'Resource Deleted',
				message: `"${deleteDialog.resourceTitle}" has been successfully deleted.`,
			});

			// Auto-close success alert after 3 seconds
			setTimeout(() => {
				setAlert((prev) => ({ ...prev, isOpen: false }));
			}, 3000);
		} catch (err) {
			console.error('Failed to delete resource:', err);
			setDeleteDialog({ isOpen: false, resourceId: null, resourceTitle: '' });

			// Show error alert
			setAlert({
				isOpen: true,
				type: 'error',
				title: 'Delete Failed',
				message: 'Failed to delete resource. Please try again.',
			});
		}
	};

	const cancelDelete = () => {
		setDeleteDialog({ isOpen: false, resourceId: null, resourceTitle: '' });
	};

	// Filter resources based on search and filters
	const filteredResources = resources.filter(resource => {
		const matchesSearch = resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
			resource.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
			resource.description?.toLowerCase().includes(searchTerm.toLowerCase());
		
		const matchesType = typeFilter === 'all' || resource.type === typeFilter;
		
		const matchesStatus = statusFilter === 'all' || 
			(statusFilter === 'published' && resource.is_published) ||
			(statusFilter === 'draft' && !resource.is_published) ||
			(statusFilter === 'addon' && resource.is_add_on);
		
		return matchesSearch && matchesType && matchesStatus;
	}).sort((a, b) => {
		// Sort priority: add-ons first, then by creation date (newest first), PDFs last
		if (a.is_add_on && !b.is_add_on) return -1;
		if (!a.is_add_on && b.is_add_on) return 1;
		
		// If both are add-ons or both are not add-ons, sort by type (PDFs last)
		if (a.type === 'pdf' && b.type !== 'pdf') return 1;
		if (a.type !== 'pdf' && b.type === 'pdf') return -1;
		
		// Finally sort by creation date (newest first)
		return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
	});

	// Pagination
	const indexOfLastResource = currentPage * resourcesPerPage;
	const indexOfFirstResource = indexOfLastResource - resourcesPerPage;
	const currentResources = filteredResources.slice(indexOfFirstResource, indexOfLastResource);
	const totalPages = Math.ceil(filteredResources.length / resourcesPerPage);

	const handlePageChange = (pageNumber: number) => {
		setCurrentPage(pageNumber);
	};

	const handleView = (resource: Resource) => {
		setViewingResource(resource);
		setShowViewModal(true);
	};

	const getResourceIcon = (type: string) => {
		switch (type) {
			case 'blog':
				return <FileText className='w-4 h-4 text-blue-600' />;
			case 'manual':
				return <BookOpen className='w-4 h-4 text-amber-600' />;
			case 'video':
				return <Video className='w-4 h-4 text-red-600' />;
			case 'audio':
				return <Music className='w-4 h-4 text-purple-600' />;
			case 'pdf':
				return <FileText className='w-4 h-4 text-gray-600' />;
			default:
				return <FileText className='w-4 h-4 text-gray-400' />;
		}
	};

	const getTypeBadge = (type: string) => {
		const colors = {
			blog: 'bg-blue-100 text-blue-800',
			video: 'bg-red-100 text-red-800',
			audio: 'bg-purple-100 text-purple-800',
			manual: 'bg-amber-100 text-amber-800',
			pdf: 'bg-gray-100 text-gray-800'
		};

		const labels = {
			blog: 'Article',
			video: 'Video',
			audio: 'Audio',
			manual: 'Manual',
			pdf: 'PDF (AI)'
		};

		return (
			<span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[type as keyof typeof colors] || colors.blog}`}>
				{labels[type as keyof typeof labels] || type}
			</span>
		);
	};

	if (loading) {
		return (
			<div className='p-6'>
				<div className='max-w-6xl mx-auto'>
					<div className='flex items-center justify-center h-64'>
						<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600'></div>
					</div>
				</div>
			</div>
		);
	}

	if (error) {
		return (
			<div className='p-6'>
				<div className='max-w-6xl mx-auto'>
					<div className='text-center py-12'>
						<div className='text-red-600 mb-4'>{error}</div>
						<button
							onClick={() => fetchResources()}
							className='px-4 py-2 btn-primary rounded-lg'
						>
							Retry
						</button>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className='p-6'>
			<div className='max-w-7xl mx-auto'>
				{/* Header */}
				<div className='flex items-center justify-between mb-6'>
					<div>
						<h1 className='text-2xl font-bold text-gray-900'>Resources Management</h1>
						<p className='text-gray-600 mt-1'>
							Manage student learning resources and AI Sifu knowledge base
						</p>
					</div>
					<button
						onClick={() => {
							setEditingResource(null);
							setShowEditor(true);
						}}
						className='flex items-center gap-2 bg-primary-800 text-white px-4 py-2 rounded-lg hover:bg-primary-400 transition-colors'
					>
						<Plus className='w-4 h-4' />
						Add Resource
					</button>
				</div>

				{/* Search and Filters */}
				<div className='bg-white rounded-lg border border-gray-200 p-4 mb-6'>
					<div className='flex flex-col lg:flex-row gap-4'>
						{/* Search */}
						<div className='flex-1'>
							<div className='relative'>
								<Search className='absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4' />
								<input
									type='text'
									placeholder='Search resources...'
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
									className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
								/>
							</div>
						</div>

						{/* Type Filter */}
						<div className='lg:w-48'>
							<select
								value={typeFilter}
								onChange={(e) => setTypeFilter(e.target.value)}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
							>
								<option value='all'>All Types</option>
								<option value='blog'>Articles</option>
								<option value='video'>Videos</option>
								<option value='audio'>Audio</option>
								<option value='manual'>Manuals</option>
								<option value='pdf'>PDF (AI Sifu)</option>
							</select>
						</div>

						{/* Status Filter */}
						<div className='lg:w-48'>
							<select
								value={statusFilter}
								onChange={(e) => setStatusFilter(e.target.value)}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
							>
								<option value='all'>All Status</option>
								<option value='published'>Published</option>
								<option value='draft'>Draft</option>
								<option value='addon'>Add-ons</option>
							</select>
						</div>
					</div>
				</div>

				{/* Results Summary */}
				<div className='flex items-center justify-between mb-4'>
					<p className='text-sm text-gray-600'>
						Showing {indexOfFirstResource + 1} to {Math.min(indexOfLastResource, filteredResources.length)} of {filteredResources.length} resources
					</p>
					<div className='text-sm text-gray-500'>
						Total: {resources.length} resources
					</div>
				</div>

				{/* Resources Table */}
				<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
					<div className='overflow-x-auto'>
						<table className='w-full'>
							<thead className='bg-gray-50'>
								<tr>
									<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
										Resource
									</th>
									<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
										Type
									</th>
									<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
										Author
									</th>
									<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
										Status
									</th>
									<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
										Created
									</th>
									<th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
										Actions
									</th>
								</tr>
							</thead>
							<tbody className='bg-white divide-y divide-gray-200'>
								{currentResources.map((resource) => (
									<tr
										key={resource.id}
										className='hover:bg-gray-50'
									>
										<td className='px-6 py-4'>
											<div className='flex items-start'>
												<div className='flex-shrink-0 mr-3'>
													{getResourceIcon(resource.type)}
												</div>
												<div>
													<div className='text-sm font-medium text-gray-900'>
														{resource.title}
													</div>
													{resource.description && (
														<div className='text-sm text-gray-500 mt-1 max-w-xs truncate'>
															{resource.description}
														</div>
													)}
												</div>
											</div>
										</td>
										<td className='px-6 py-4'>
											{getTypeBadge(resource.type)}
										</td>
										<td className='px-6 py-4 text-sm text-gray-900'>
											{resource.author}
										</td>
										<td className='px-6 py-4'>
											<div className='flex flex-col gap-1'>
												<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
													resource.is_published 
														? 'bg-green-100 text-green-800' 
														: 'bg-yellow-100 text-yellow-800'
												}`}>
													{resource.is_published ? 'Published' : 'Draft'}
												</span>
												{resource.is_add_on && (
													<span className='inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800'>
														Add-on ${resource.price}
													</span>
												)}
											</div>
										</td>
										<td className='px-6 py-4 text-sm text-gray-500'>
											{new Date(resource.created_at).toLocaleDateString()}
										</td>
										<td className='px-6 py-4'>
											<div className='flex items-center gap-2'>
												<button
													onClick={() => handleView(resource)}
													className='p-1 text-gray-400 hover:text-primary-600 transition-colors'
													title='View'
												>
													<Eye className='w-4 h-4' />
												</button>
												<button
													onClick={() => {
														setEditingResource(resource);
														setShowEditor(true);
													}}
													className='p-1 text-gray-400 hover:text-secondary-500 transition-colors'
													title='Edit'
												>
													<Pencil className='w-4 h-4' />
												</button>
												{resource.type === 'manual' && (
													<button
														onClick={() => setFeedbackFor(resource)}
														className='p-1 text-gray-400 hover:text-secondary-600 transition-colors'
														title='Reader feedback'
													>
														<MessageSquareQuote className='w-4 h-4' />
													</button>
												)}
												<button
													onClick={() => handleDelete(resource)}
													className='p-1 text-gray-400 hover:text-red-600 transition-colors'
													title='Delete'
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

					{/* Empty State */}
					{currentResources.length === 0 && (
						<div className='text-center py-12'>
							<div className='text-gray-500 mb-4'>
								{filteredResources.length === 0 ? 'No resources found' : 'No resources on this page'}
							</div>
							{searchTerm || typeFilter !== 'all' || statusFilter !== 'all' ? (
								<button
									onClick={() => {
										setSearchTerm('');
										setTypeFilter('all');
										setStatusFilter('all');
										setCurrentPage(1);
									}}
									className='text-primary-600 hover:text-primary-700 text-sm'
								>
									Clear filters
								</button>
							) : (
								<button
									onClick={() => {
										setEditingResource(null);
										setShowEditor(true);
									}}
									className='inline-flex items-center gap-2 bg-primary-800 text-white px-4 py-2 rounded-lg hover:bg-primary-400 transition-colors'
								>
									<Plus className='w-4 h-4' />
									Add Resource
								</button>
							)}
						</div>
					)}
				</div>

				{/* Pagination */}
				{totalPages > 1 && (
					<div className='flex items-center justify-between mt-6'>
						<div className='text-sm text-gray-600'>
							Page {currentPage} of {totalPages}
						</div>
						
						<div className='flex items-center gap-2'>
							<button
								onClick={() => handlePageChange(currentPage - 1)}
								disabled={currentPage === 1}
								className='flex items-center gap-1 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed'
							>
								<ChevronLeft className='w-4 h-4' />
								Previous
							</button>

							{/* Page Numbers */}
							<div className='flex items-center gap-1'>
								{Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
									let pageNum;
									if (totalPages <= 5) {
										pageNum = i + 1;
									} else if (currentPage <= 3) {
										pageNum = i + 1;
									} else if (currentPage >= totalPages - 2) {
										pageNum = totalPages - 4 + i;
									} else {
										pageNum = currentPage - 2 + i;
									}

									return (
										<button
											key={pageNum}
											onClick={() => handlePageChange(pageNum)}
											className={`px-3 py-2 text-sm rounded-lg ${
												pageNum === currentPage
													? 'bg-primary-600 text-white'
													: 'border border-gray-300 hover:bg-gray-50'
											}`}
										>
											{pageNum}
										</button>
									);
								})}
							</div>

							<button
								onClick={() => handlePageChange(currentPage + 1)}
								disabled={currentPage === totalPages}
								className='flex items-center gap-1 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed'
							>
								Next
								<ChevronRight className='w-4 h-4' />
							</button>
						</div>
					</div>
				)}
			</div>

			{/* Modals and Dialogs */}
			{feedbackFor && (
				<ReaderFeedbackModal
					resourceId={feedbackFor.id}
					onClose={() => setFeedbackFor(null)}
					onEditQuestions={() => {
						setEditingResource(feedbackFor);
						setFeedbackFor(null);
						setShowEditor(true);
					}}
				/>
			)}
			{showEditor && (
				<ResourceEditor
					resource={editingResource}
					onSave={handleSave}
					onClose={() => {
						setShowEditor(false);
						setEditingResource(null);
					}}
				/>
			)}

			{/* Resource Delete Dialog */}
			<ConfirmDialog
				isOpen={deleteDialog.isOpen}
				title='Delete Resource'
				message={`Are you sure you want to delete "${deleteDialog.resourceTitle}"? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDelete}
				onCancel={cancelDelete}
			/>

			{/* View Modal */}
			{showViewModal && viewingResource && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto'>
						<div className='flex items-center justify-between mb-4'>
							<h2 className='text-xl font-bold'>View Resource</h2>
							<button
								onClick={() => setShowViewModal(false)}
								className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
							>
								×
							</button>
						</div>
						<div className='space-y-4'>
							<div>
								<label className='block text-sm font-medium text-gray-700'>Title</label>
								<p className='text-gray-900'>{viewingResource.title}</p>
							</div>
							<div>
								<label className='block text-sm font-medium text-gray-700'>Type</label>
								<div className='mt-1'>{getTypeBadge(viewingResource.type)}</div>
							</div>
							<div>
								<label className='block text-sm font-medium text-gray-700'>Author</label>
								<p className='text-gray-900'>{viewingResource.author}</p>
							</div>
							{viewingResource.description && (
								<div>
									<label className='block text-sm font-medium text-gray-700'>Description</label>
									<p className='text-gray-900'>{viewingResource.description}</p>
								</div>
							)}
							<div>
								<label className='block text-sm font-medium text-gray-700'>Status</label>
								<div className='flex gap-2 mt-1'>
									<span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
										viewingResource.is_published 
											? 'bg-green-100 text-green-800' 
											: 'bg-yellow-100 text-yellow-800'
									}`}>
										{viewingResource.is_published ? 'Published' : 'Draft'}
									</span>
									{viewingResource.is_add_on && (
										<span className='inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800'>
											Add-on ${viewingResource.price}
										</span>
									)}
								</div>
							</div>
							<div>
								<label className='block text-sm font-medium text-gray-700'>Created</label>
								<p className='text-gray-900'>{new Date(viewingResource.created_at).toLocaleDateString()}</p>
							</div>
							{viewingResource.updated_at && (
								<div>
									<label className='block text-sm font-medium text-gray-700'>Last Updated</label>
									<p className='text-gray-900'>{new Date(viewingResource.updated_at).toLocaleDateString()}</p>
								</div>
							)}
						</div>
					</div>
				</div>
			)}

			{/* Alert */}
			{alert.isOpen && (
				<div className='fixed top-4 right-4 z-50 max-w-md'>
					<Alert
						type={alert.type}
						title={alert.title}
						message={alert.message}
						onClose={() => setAlert({ ...alert, isOpen: false })}
					/>
				</div>
			)}
		</div>
	);
};

export default AdminResourcesPage;
