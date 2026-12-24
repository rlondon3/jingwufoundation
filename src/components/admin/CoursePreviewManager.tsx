import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X } from 'lucide-react';
import coursePreviewService, { CoursePreview } from '../../services/coursePreviewService';
import courseService from '../../services/courseService';
import { useToast } from '../../contexts/ToastContext';
import type { Course } from '../../types';
import RichTextEditor from '../common/LazyRichTextEditor';
import RichContent from '../common/RichContent';
import { toRichHtml, isEmptyRichHtml } from '../../utils/richText';

interface CoursePreviewManagerProps {
	selectedCourseId?: string;
}

const CoursePreviewManager: React.FC<CoursePreviewManagerProps> = ({ selectedCourseId }) => {
	const [previews, setPreviews] = useState<CoursePreview[]>([]);
	const [courses, setCourses] = useState<Course[]>([]);
	const [loading, setLoading] = useState(true);
	const [showEditor, setShowEditor] = useState(false);
	const [editingPreview, setEditingPreview] = useState<CoursePreview | null>(null);
	const { showToast } = useToast();

	// Form state
	const [formData, setFormData] = useState({
		course_id: '',
		name: '',
		description: '',
		cta: '',
		coupon: '',
		url: '',
		is_active: true
	});

	useEffect(() => {
		fetchData();
	}, []);

	const fetchData = async () => {
		try {
			setLoading(true);
			const [previewsData, coursesData] = await Promise.all([
				coursePreviewService.getAllPreviews(),
				courseService.getAllCourses()
			]);
			setPreviews(previewsData);
			setCourses(coursesData);
		} catch (error) {
			console.error('Error fetching data:', error);
			showToast('Failed to load data', 'error');
		} finally {
			setLoading(false);
		}
	};

	const handleEdit = (preview: CoursePreview) => {
		setEditingPreview(preview);
		setFormData({
			course_id: preview.course_id.toString(),
			name: preview.name,
			description: toRichHtml(preview.description),
			cta: preview.cta,
			coupon: preview.coupon || '',
			url: preview.url,
			is_active: preview.is_active
		});
		setShowEditor(true);
	};

	const handleNew = () => {
		setEditingPreview(null);
		setFormData({
			course_id: selectedCourseId || '',
			name: '',
			description: '',
			cta: 'Watch Preview',
			coupon: '',
			url: '',
			is_active: true
		});
		setShowEditor(true);
	};

	// A course that isn't published can't be bought yet: its preview is only an ad, with no button
	const chosenCourse = courses.find((c) => String(c.id) === String(formData.course_id));
	const adOnly = !!chosenCourse && chosenCourse.isPublished === false;

	const handleSave = async () => {
		try {
			if (!formData.course_id || !formData.name || (!adOnly && !formData.cta.trim()) || !formData.url) {
				showToast('Please fill in all required fields', 'error');
				return;
			}

			const previewData = {
				...formData,
				cta: adOnly ? '' : formData.cta.trim(),
				description: isEmptyRichHtml(formData.description) ? '' : formData.description,
				course_id: parseInt(formData.course_id)
			};

			if (editingPreview) {
				await coursePreviewService.updatePreview(editingPreview.id, previewData);
				showToast('Course preview updated successfully', 'success');
			} else {
				await coursePreviewService.createPreview(previewData);
				showToast('Course preview created successfully', 'success');
			}

			setShowEditor(false);
			fetchData();
		} catch (error) {
			console.error('Error saving preview:', error);
			showToast('Failed to save course preview', 'error');
		}
	};

	const handleDelete = async (id: number) => {
		if (!confirm('Are you sure you want to delete this course preview?')) {
			return;
		}

		try {
			await coursePreviewService.deletePreview(id);
			showToast('Course preview deleted successfully', 'success');
			fetchData();
		} catch (error) {
			console.error('Error deleting preview:', error);
			showToast('Failed to delete course preview', 'error');
		}
	};

	const handleCancel = () => {
		setShowEditor(false);
		setEditingPreview(null);
	};

	// Filter previews by selected course if provided
	const filteredPreviews = selectedCourseId 
		? previews.filter(preview => preview.course_id.toString() === selectedCourseId)
		: previews;

	// Get selected course info for display
	const selectedCourse = selectedCourseId 
		? courses.find(course => course.id.toString() === selectedCourseId)
		: null;

	// Check for existing active previews from other courses
	const activePreviewsFromOtherCourses = selectedCourseId 
		? previews.filter(preview => 
			preview.is_active && 
			preview.course_id.toString() !== selectedCourseId
		)
		: previews.filter(preview => preview.is_active);

	// Check if current course has active previews
	const currentCourseHasActivePreviews = selectedCourseId 
		? filteredPreviews.some(preview => preview.is_active)
		: false;

	// Determine if we can add new previews
	// Allow if: no other active previews OR current course already has active previews (for editing/deleting)
	const canAddPreview = activePreviewsFromOtherCourses.length === 0 || currentCourseHasActivePreviews;

	if (loading) {
		return (
			<div className='p-6'>
				<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto'></div>
			</div>
		);
	}

	return (
		<div className='p-6'>
			<div className='flex items-center justify-between mb-6'>
				<div>
					<h2 className='text-2xl font-bold text-gray-900'>Course Previews</h2>
					{selectedCourse ? (
						<p className='text-gray-600'>Managing previews for: <span className='font-semibold'>{selectedCourse.title}</span></p>
					) : (
						<p className='text-gray-600'>Manage course preview videos shown to non-enrolled students</p>
					)}
					{!canAddPreview && activePreviewsFromOtherCourses.length > 0 && (
						<p className='text-amber-600 text-sm mt-2 font-medium'>
							⚠️ Another course already has an active preview. Only one preview can be active at a time.
						</p>
					)}
				</div>
				<button
					onClick={handleNew}
					disabled={!canAddPreview}
					className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
						canAddPreview 
							? 'bg-primary-600 text-white hover:bg-primary-700'
							: 'bg-gray-300 text-gray-500 cursor-not-allowed'
					}`}
					title={!canAddPreview ? 'Another course already has an active preview' : 'Add new preview'}
				>
					<Plus className='w-4 h-4' />
					Add Preview
				</button>
			</div>

			{/* Editor Modal */}
			{showEditor && (
				<div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
					<div className='bg-white rounded-lg p-6 max-w-md w-full mx-4'>
						<div className='flex items-center justify-between mb-4'>
							<h3 className='text-lg font-semibold'>
								{editingPreview ? 'Edit' : 'Add'} Course Preview
							</h3>
							<button onClick={handleCancel}>
								<X className='w-5 h-5' />
							</button>
						</div>

						<div className='space-y-4'>
							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Course *
								</label>
								<select
									value={formData.course_id}
									onChange={(e) => setFormData({ ...formData, course_id: e.target.value })}
									disabled={!!selectedCourseId}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed'
								>
									<option value=''>Select a course</option>
									{courses.map((course) => (
										<option key={course.id} value={course.id}>
											{course.title}
										</option>
									))}
								</select>
							</div>

							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Preview Name *
								</label>
								<input
									type='text'
									value={formData.name}
									onChange={(e) => setFormData({ ...formData, name: e.target.value })}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
									placeholder='e.g., Course Preview Video'
								/>
							</div>

							<div>
								<RichTextEditor
									value={formData.description}
									onChange={(description) => setFormData((f) => ({ ...f, description }))}
									label='Description'
									placeholder='Brief description of the preview'
								/>
							</div>

							{adOnly ? (
								<p className='text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2'>
									This course isn't published, so the preview shows as an ad with no button. Once the course is
									published, edit the preview to add a button.
								</p>
							) : (
							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Call to Action *
								</label>
								<input
									type='text'
									value={formData.cta}
									onChange={(e) => setFormData({ ...formData, cta: e.target.value })}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
									placeholder='e.g., Watch Preview, Enroll Now'
								/>
							</div>
							)}

							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									Coupon Code
								</label>
								<input
									type='text'
									value={formData.coupon}
									onChange={(e) => setFormData({ ...formData, coupon: e.target.value })}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
									placeholder='Optional discount code'
								/>
							</div>

							<div>
								<label className='block text-sm font-medium text-gray-700 mb-1'>
									URL *
								</label>
								<input
									type='url'
									value={formData.url}
									onChange={(e) => setFormData({ ...formData, url: e.target.value })}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
									placeholder='https://example.com/preview'
								/>
							</div>

							<div className='flex items-center'>
								<input
									type='checkbox'
									id='is_active'
									checked={formData.is_active}
									onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
									className='w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500'
								/>
								<label htmlFor='is_active' className='ml-2 text-sm text-gray-700'>
									Active
								</label>
							</div>
						</div>

						<div className='flex items-center gap-3 mt-6'>
							<button
								onClick={handleSave}
								className='flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700'
							>
								<Save className='w-4 h-4' />
								Save
							</button>
							<button
								onClick={handleCancel}
								className='px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50'
							>
								Cancel
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Active Preview Warning */}
			{!canAddPreview && activePreviewsFromOtherCourses.length > 0 && (
				<div className='bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6'>
					<h3 className='font-medium text-amber-800 mb-2'>Active Preview Restriction</h3>
					<p className='text-amber-700 text-sm mb-3'>
						The following course currently has an active preview. Only one preview can be active at a time.
					</p>
					<div className='bg-white rounded border p-3'>
						{activePreviewsFromOtherCourses.map(preview => (
							<div key={preview.id} className='flex items-center justify-between'>
								<div>
									<span className='font-medium'>{preview.course_title || `Course ID: ${preview.course_id}`}</span>
									<p className='text-sm text-gray-600'>{preview.name}</p>
								</div>
								<span className='px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full'>Active</span>
							</div>
						))}
					</div>
					<p className='text-amber-600 text-xs mt-2'>
						To create a preview for this course, first deactivate the preview above.
					</p>
				</div>
			)}

			{/* Previews List */}
			<div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
				{filteredPreviews.length === 0 ? (
					<div className='p-6 text-center text-gray-500'>
						{selectedCourse 
							? `No course previews found for "${selectedCourse.title}". ${canAddPreview ? 'Click "Add Preview" to create one.' : 'Deactivate other active previews first.'}`
							: `No course previews found. ${canAddPreview ? 'Click "Add Preview" to create one.' : 'Deactivate other active previews first.'}`
						}
					</div>
				) : (
					<div className='divide-y divide-gray-200'>
						{filteredPreviews.map((preview) => (
							<div key={preview.id} className='p-4 hover:bg-gray-50'>
								<div className='flex items-start justify-between'>
									<div className='flex-1'>
										<div className='flex items-center gap-2 mb-1'>
											<h3 className='font-medium text-gray-900'>{preview.name}</h3>
											{!preview.is_active && (
												<span className='px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full'>
													Inactive
												</span>
											)}
										</div>
										<p className='text-sm text-gray-600 mb-2'>
											Course: {preview.course_title}
										</p>
										{preview.description && (
											<RichContent html={preview.description} className='text-sm text-gray-500 mb-2' />
										)}
										<div className='flex items-center gap-4 text-xs text-gray-500'>
											<span>{preview.course_published === false ? 'Ad only: course not published' : `CTA: ${preview.cta || 'View the course'}`}</span>
											{preview.coupon && <span>Coupon: {preview.coupon}</span>}
										</div>
									</div>
									<div className='flex items-center gap-2 ml-4'>
										<button
											onClick={() => handleEdit(preview)}
											className='p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg'
										>
											<Edit className='w-4 h-4' />
										</button>
										<button
											onClick={() => handleDelete(preview.id)}
											className='p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg'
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
		</div>
	);
};

export default CoursePreviewManager;