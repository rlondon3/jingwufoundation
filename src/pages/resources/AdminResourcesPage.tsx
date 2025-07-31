import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, FileText, Video, Music, BookOpen } from 'lucide-react';
import ResourceEditor from '../../components/resources/ResourceEditor';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Alert from '../../components/ui/Alert';
import resourceService, { Resource } from '../../services/resourceService';

const AdminResourcesPage = () => {
	const [resources, setResources] = useState<Resource[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [showEditor, setShowEditor] = useState(false);
	const [editingResource, setEditingResource] = useState<Resource | null>(null);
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

	const handleSave = async (resource: Partial<Resource>) => {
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
			} else {
				const created = await resourceService.createResource(
					resource as Omit<Resource, 'id' | 'created_at' | 'updated_at'>
				);
				setResources((prevResources) => 
					Array.isArray(prevResources) 
						? [...prevResources, created]
						: [created]
				);
			}
			setShowEditor(false);
			setEditingResource(null);
			setError(null); // Clear any previous errors
		} catch (err) {
			console.error('Failed to save resource:', err);
			setError('Failed to save resource. Please try again.');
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

	const getResourceIcon = (type: string) => {
		switch (type) {
			case 'blog':
				return <FileText className='w-5 h-5 text-blue-500' />;
			case 'manual':
				return <BookOpen className='w-5 h-5 text-amber-500' />;
			case 'video':
				return <Video className='w-5 h-5 text-red-500' />;
			case 'audio':
				return <Music className='w-5 h-5 text-purple-500' />;
			default:
				return null;
		}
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
			<div className='max-w-6xl mx-auto'>
				<div className='flex items-center justify-between mb-8'>
					<h1 className='text-2xl font-bold'>Resources Management</h1>
					<button
						onClick={() => {
							setEditingResource(null);
							setShowEditor(true);
						}}
						className='flex items-center gap-2 bg-primary-800 text-white px-4 py-2 rounded-lg hover:bg-secondary-500 transition-colors'
					>
						<Plus className='w-5 h-5' />
						Add Resource
					</button>
				</div>

				<div className='grid grid-cols-1 gap-4'>
					{Array.isArray(resources) && resources.length > 0 ? (
						resources.map((resource) => (
							<div
								key={resource.id}
								className='bg-white rounded-lg border border-gray-200 p-4 flex items-center justify-between'
							>
								<div className='flex items-center gap-4'>
									{getResourceIcon(resource.type)}
									<div>
										<h3 className='font-medium'>{resource.title}</h3>
										<p className='text-sm text-gray-500'>
											Added by {resource.author} on{' '}
											{new Date(resource.created_at).toLocaleDateString()}
										</p>
										{resource.is_add_on && (
											<span className='inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 mt-1'>
												💎 Premium - ${resource.price}
											</span>
										)}
									</div>
								</div>

								<div className='flex items-center gap-2'>
									<button
										onClick={() => {
											setEditingResource(resource);
											setShowEditor(true);
										}}
										className='p-2 text-gray-400 hover:text-secondary-500 transition-colors'
									>
										<Pencil className='w-5 h-5' />
									</button>
									<button
										onClick={() => handleDelete(resource)}
										className='p-2 text-gray-400 hover:text-red-500 transition-colors'
									>
										<Trash2 className='w-5 h-5' />
									</button>
								</div>
							</div>
						))
					) : (
						<div className='text-center py-12 bg-white rounded-lg border border-gray-200'>
							<FileText className='w-12 h-12 text-gray-400 mx-auto mb-4' />
							<h3 className='text-lg font-medium text-gray-900 mb-2'>No resources yet</h3>
							<p className='text-gray-500 mb-4'>Get started by creating your first resource.</p>
							<button
								onClick={() => {
									setEditingResource(null);
									setShowEditor(true);
								}}
								className='inline-flex items-center gap-2 bg-primary-800 text-white px-4 py-2 rounded-lg hover:bg-secondary-500 transition-colors'
							>
								<Plus className='w-5 h-5' />
								Add Resource
							</button>
						</div>
					)}
				</div>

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
		</div>
	);
};

export default AdminResourcesPage;
