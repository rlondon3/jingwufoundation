import React, { useState } from 'react';
import { CheckCircle, MessageSquare, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import ConfirmDialog from '../ui/ConfirmDialog';
import testimonialService, { type Testimonial } from '../../services/testimonialService';
import { useToast } from '../../contexts/ToastContext';

/** Student testimonials: approve, feature, add, edit and delete them. */
const TestimonialsCard = () => {
	const { showToast } = useToast();
	const [showTestimonialsModal, setShowTestimonialsModal] = useState(false);
	const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
	const [testimonialsView, setTestimonialsView] = useState<
		'list' | 'add' | 'edit'
	>('list');
	const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null);
	const [testimonialsLoading, setTestimonialsLoading] = useState(false);
	const [testimonialDeleteDialog, setTestimonialDeleteDialog] = useState({
		isOpen: false,
		testimonialId: 0,
		testimonialTitle: '',
	});
	const [testimonialFormData, setTestimonialFormData] = useState({
		student_name: '',
		student_email: '',
		student_location: '',
		instructor_context: '',
		testimonial_text: '',
		photo_url: '',
		video_url: '',
	});

	// Testimonials management functions
	const fetchTestimonials = async () => {
		try {
			setTestimonialsLoading(true);
			const data = await testimonialService.getAllTestimonials();
			setTestimonials(data);
		} catch (error) {
			console.error('Error fetching testimonials:', error);
			showToast('Failed to load testimonials', 'error');
		} finally {
			setTestimonialsLoading(false);
		}
	};

	const handleDeleteTestimonial = (
		testimonialId: number,
		testimonialTitle: string
	) => {
		setTestimonialDeleteDialog({
			isOpen: true,
			testimonialId,
			testimonialTitle,
		});
	};

	const confirmDeleteTestimonial = async () => {
		try {
			await testimonialService.deleteTestimonial(
				testimonialDeleteDialog.testimonialId
			);
			await fetchTestimonials();
			showToast('Testimonial deleted successfully', 'success');
		} catch (error) {
			console.error('Error deleting testimonial:', error);
			showToast('Failed to delete testimonial', 'error');
		} finally {
			setTestimonialDeleteDialog({
				isOpen: false,
				testimonialId: 0,
				testimonialTitle: '',
			});
		}
	};

	const handleToggleTestimonialFeatured = async (testimonialId: number) => {
		try {
			await testimonialService.toggleFeatured(testimonialId);
			await fetchTestimonials();
			showToast('Testimonial featured status updated', 'success');
		} catch (error) {
			console.error('Error updating testimonial featured status:', error);
			showToast('Failed to update testimonial', 'error');
		}
	};

	const handleApproveTestimonial = async (testimonialId: number) => {
		try {
			await testimonialService.approveTestimonial(testimonialId);
			await fetchTestimonials();
			showToast('Testimonial approved successfully', 'success');
		} catch (error) {
			console.error('Error approving testimonial:', error);
			showToast('Failed to approve testimonial', 'error');
		}
	};

	const resetTestimonialForm = () => {
		setTestimonialFormData({
			student_name: '',
			student_email: '',
			student_location: '',
			instructor_context: '',
			testimonial_text: '',
			photo_url: '',
			video_url: '',
		});
	};

	const handleEditTestimonial = (testimonial: Testimonial) => {
		setEditingTestimonial(testimonial);
		setTestimonialFormData({
			student_name: testimonial.student_name || '',
			student_email: testimonial.student_email || '',
			student_location: testimonial.student_location || '',
			instructor_context: testimonial.instructor_context || '',
			testimonial_text: testimonial.testimonial_text || '',
			photo_url: testimonial.photo_url || '',
			video_url: testimonial.video_url || '',
		});
		setTestimonialsView('edit');
	};

	const handleSubmitTestimonial = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			setTestimonialsLoading(true);

			if (testimonialsView === 'add') {
				await testimonialService.submitTestimonial(testimonialFormData);
				showToast('Testimonial created successfully', 'success');
			} else if (testimonialsView === 'edit' && editingTestimonial) {
				await testimonialService.updateTestimonial(
					editingTestimonial.id,
					testimonialFormData
				);
				showToast('Testimonial updated successfully', 'success');
			}

			await fetchTestimonials();
			setTestimonialsView('list');
			resetTestimonialForm();
			setEditingTestimonial(null);
		} catch (error) {
			console.error('Error saving testimonial:', error);
			showToast(`Failed to ${testimonialsView} testimonial`, 'error');
		} finally {
			setTestimonialsLoading(false);
		}
	};

	return (
		<>
			<div id='testimonials' className='mb-8 rounded-xl bg-white p-6 shadow-lg'>
				<div className='flex items-center gap-2 mb-1'>
					<MessageSquare className='w-5 h-5 text-primary-600' />
					<h3 className='text-xl font-bold text-gray-900'>Testimonials</h3>
				</div>
				<p className='text-sm text-gray-600 mb-4'>Approve, feature and edit student testimonials.</p>
				<button
					onClick={() => {
						setShowTestimonialsModal(true);
						setTestimonialsView('list');
						fetchTestimonials();
					}}
					className='flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-secondary-600 transition-colors'
				>
					<MessageSquare className='w-5 h-5' />
					Manage testimonials
				</button>
			</div>

			{/* Testimonial Delete Dialog */}
			<ConfirmDialog
				isOpen={testimonialDeleteDialog.isOpen}
				title='Delete Testimonial'
				message={`Are you sure you want to delete this testimonial from "${testimonialDeleteDialog.testimonialTitle}"? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteTestimonial}
				onCancel={() =>
					setTestimonialDeleteDialog({
						isOpen: false,
						testimonialId: 0,
						testimonialTitle: '',
					})
				}
			/>

			{/* Testimonials Management Modal */}
			{showTestimonialsModal && (
				<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
					<div className='bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
						<div className='flex items-center justify-between p-4 border-b border-gray-200'>
							<h2 className='text-lg font-semibold'>
								{testimonialsView === 'list'
									? 'Testimonials Management'
									: testimonialsView === 'add'
									? 'Add New Testimonial'
									: 'Edit Testimonial'}
							</h2>
							<button
								onClick={() => {
									setShowTestimonialsModal(false);
									setTestimonialsView('list');
									setEditingTestimonial(null);
								}}
								className='text-gray-400 hover:text-gray-600'
							>
								<X className='w-5 h-5' />
							</button>
						</div>

						<div className='p-4'>
							{testimonialsView === 'list' ? (
								// List view
								<div className='space-y-4'>
									<div className='flex flex-wrap items-center justify-between gap-3'>
										<p className='text-sm text-gray-600'>
											Manage student testimonials and feedback
										</p>
										<button
											onClick={() => {
												setTestimonialsView('add');
												setEditingTestimonial(null);
												resetTestimonialForm();
											}}
											className='flex items-center gap-2 px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors'
										>
											<Plus className='w-4 h-4' />
											Add Testimonial
										</button>
									</div>

									{testimonialsLoading ? (
										<div className='text-center py-8'>
											<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-secondary-600 mx-auto'></div>
											<p className='text-gray-500 mt-2'>
												Loading testimonials...
											</p>
										</div>
									) : testimonials.length === 0 ? (
										<div className='text-center py-8'>
											<MessageSquare className='h-12 w-12 text-gray-300 mx-auto mb-4' />
											<h3 className='text-lg font-medium text-gray-900 mb-2'>
												No Testimonials Yet
											</h3>
											<p className='text-gray-500'>
												Start by adding your first testimonial.
											</p>
										</div>
									) : (
										<div className='space-y-3 max-h-96 overflow-y-auto'>
											{testimonials.map((testimonial) => (
												<div
													key={testimonial.id}
													className='border border-gray-200 rounded-lg p-4 hover:bg-gray-50'
												>
													<div className='flex flex-col sm:flex-row items-start justify-between gap-2'>
														<div className='flex-1 min-w-0'>
															<div className='flex flex-wrap items-center gap-x-3 gap-y-1 mb-2'>
																<h4 className='font-medium text-gray-900 truncate'>
																	{testimonial.student_name}
																</h4>
																{testimonial.student_location && (
																	<span className='text-sm text-gray-500'>
																		{testimonial.student_location}
																	</span>
																)}
																<div className='flex items-center gap-2'>
																	<span
																		className={`px-2 py-1 text-xs rounded-full ${
																			testimonial.is_approved
																				? 'bg-green-100 text-green-800'
																				: 'bg-yellow-100 text-yellow-800'
																		}`}
																	>
																		{testimonial.is_approved
																			? 'Approved'
																			: 'Pending'}
																	</span>
																	{testimonial.is_featured && (
																		<span className='px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800'>
																			Featured
																		</span>
																	)}
																</div>
															</div>

															<div className='mb-3'>
																<p className='text-sm font-medium text-gray-700 mb-1'>
																	Training Context:
																</p>
																<p className='text-sm text-gray-600 bg-gray-50 p-2 rounded'>
																	{testimonial.instructor_context}
																</p>
															</div>

															<blockquote className='text-sm text-gray-700 mb-3 italic border-l-2 border-gray-300 pl-3'>
																"{testimonial.testimonial_text}"
															</blockquote>

															<div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500'>
																<span>
																	Submitted:{' '}
																	{new Date(
																		testimonial.submitted_at
																	).toLocaleDateString()}
																</span>
																{testimonial.approved_at && (
																	<span>
																		Approved:{' '}
																		{new Date(
																			testimonial.approved_at
																		).toLocaleDateString()}
																	</span>
																)}
																{testimonial.student_email && (
																	<span className='break-all'>
																		Email: {testimonial.student_email}
																	</span>
																)}
															</div>
														</div>

														<div className='flex items-center gap-2 sm:ml-4'>
															{!testimonial.is_approved && (
																<button
																	onClick={() =>
																		handleApproveTestimonial(testimonial.id)
																	}
																	className='p-2 text-green-500 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors'
																	title='Approve testimonial'
																>
																	<CheckCircle className='w-4 h-4' />
																</button>
															)}
															<button
																onClick={() =>
																	handleToggleTestimonialFeatured(
																		testimonial.id
																	)
																}
																className={`p-2 rounded-lg transition-colors ${
																	testimonial.is_featured
																		? 'text-blue-600 hover:text-blue-800 hover:bg-blue-50'
																		: 'text-gray-500 hover:text-blue-600 hover:bg-blue-50'
																}`}
																title={
																	testimonial.is_featured
																		? 'Remove from featured'
																		: 'Mark as featured'
																}
															>
																<Star
																	className={`w-4 h-4 ${
																		testimonial.is_featured
																			? 'fill-current'
																			: ''
																	}`}
																/>
															</button>
															<button
																onClick={() =>
																	handleEditTestimonial(testimonial)
																}
																className='p-2 text-gray-500 hover:text-secondary-500 hover:bg-secondary-50 rounded-lg transition-colors'
																title='Edit testimonial'
															>
																<Pencil className='w-4 h-4' />
															</button>
															<button
																onClick={() =>
																	handleDeleteTestimonial(
																		testimonial.id,
																		testimonial.student_name
																	)
																}
																className='p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors'
																title='Delete testimonial'
															>
																<Trash2 className='w-4 h-4' />
															</button>
														</div>
													</div>
												</div>
											))}
										</div>
									)}
								</div>
							) : (
								// Add/Edit form view
								<form
									onSubmit={handleSubmitTestimonial}
									className='space-y-6'
								>
									<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Student Name *
											</label>
											<input
												type='text'
												value={testimonialFormData.student_name}
												onChange={(e) =>
													setTestimonialFormData((prev) => ({
														...prev,
														student_name: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												placeholder='Enter student full name'
												required
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Student Email
											</label>
											<input
												type='email'
												value={testimonialFormData.student_email}
												onChange={(e) =>
													setTestimonialFormData((prev) => ({
														...prev,
														student_email: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												placeholder='student@example.com'
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Student Location
											</label>
											<input
												type='text'
												value={testimonialFormData.student_location}
												onChange={(e) =>
													setTestimonialFormData((prev) => ({
														...prev,
														student_location: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												placeholder='City, State or Country'
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												Photo URL
											</label>
											<input
												type='url'
												value={testimonialFormData.photo_url}
												onChange={(e) =>
													setTestimonialFormData((prev) => ({
														...prev,
														photo_url: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												placeholder='https://example.com/photo.jpg'
											/>
										</div>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Training Context *
										</label>
										<input
											type='text'
											value={testimonialFormData.instructor_context}
											onChange={(e) =>
												setTestimonialFormData((prev) => ({
													...prev,
													instructor_context: e.target.value,
												}))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
											placeholder='e.g., Private lessons with Sifu John, 6 months of Wing Chun training'
											required
										/>
										<p className='text-xs text-gray-500 mt-1'>
											Describe the training context or relationship with
											instructor
										</p>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Testimonial Text *
										</label>
										<textarea
											value={testimonialFormData.testimonial_text}
											onChange={(e) =>
												setTestimonialFormData((prev) => ({
													...prev,
													testimonial_text: e.target.value,
												}))
											}
											rows={6}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
											placeholder='Write the testimonial text here...'
											required
											minLength={100}
											maxLength={2000}
										/>
										<p className='text-xs text-gray-500 mt-1'>
											{testimonialFormData.testimonial_text.length}/2000
											characters (minimum 100 required)
										</p>
									</div>

									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Video URL (Optional)
										</label>
										<input
											type='url'
											value={testimonialFormData.video_url}
											onChange={(e) =>
												setTestimonialFormData((prev) => ({
													...prev,
													video_url: e.target.value,
												}))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
											placeholder='https://www.youtube.com/watch?v=...'
										/>
										<p className='text-xs text-gray-500 mt-1'>
											Optional video testimonial URL
										</p>
									</div>

									<div className='flex gap-3 pt-4 border-t border-gray-200'>
										<button
											type='button'
											onClick={() => {
												setTestimonialsView('list');
												resetTestimonialForm();
												setEditingTestimonial(null);
											}}
											className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
										>
											Cancel
										</button>
										<button
											type='submit'
											disabled={
												testimonialsLoading ||
												!testimonialFormData.student_name ||
												!testimonialFormData.instructor_context ||
												!testimonialFormData.testimonial_text ||
												testimonialFormData.testimonial_text.length < 100
											}
											className='flex-1 px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 disabled:opacity-50 transition-colors'
										>
											{testimonialsLoading
												? 'Saving...'
												: testimonialsView === 'add'
												? 'Add Testimonial'
												: 'Update Testimonial'}
										</button>
									</div>
								</form>
							)}
						</div>
					</div>
				</div>
			)}
		</>
	);
};

export default TestimonialsCard;
