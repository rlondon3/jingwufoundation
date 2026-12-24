import api from './api';

export interface CoursePreview {
	id: number;
	course_id: number;
	name: string;
	description?: string;
	cta: string;
	coupon?: string;
	url: string;
	is_active: boolean;
	created_at: string;
	updated_at: string;
	course_title?: string;
	/** Not published: the preview is only an ad, with no button */
	course_published?: boolean;
}

class CoursePreviewService {
	/**
	 * Get all active course previews (public)
	 */
	async getActivePreviews(): Promise<CoursePreview[]> {
		try {
			const response = await api.get('/course-previews/active');
			return response.data;
		} catch (error) {
			console.error('Error fetching active course previews:', error);
			throw error;
		}
	}

	/**
	 * Get all course previews (admin)
	 */
	async getAllPreviews(): Promise<CoursePreview[]> {
		try {
			const response = await api.get('/admin/course-previews');
			return response.data;
		} catch (error) {
			console.error('Error fetching all course previews:', error);
			throw error;
		}
	}

	/**
	 * Get single course preview by ID (admin)
	 */
	async getPreview(id: number): Promise<CoursePreview> {
		try {
			const response = await api.get(`/admin/course-previews/${id}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching course preview:', error);
			throw error;
		}
	}

	/**
	 * Create new course preview (admin)
	 */
	async createPreview(preview: Omit<CoursePreview, 'id' | 'created_at' | 'updated_at' | 'course_title'>): Promise<CoursePreview> {
		try {
			const response = await api.post('/admin/course-previews', preview);
			return response.data;
		} catch (error) {
			console.error('Error creating course preview:', error);
			throw error;
		}
	}

	/**
	 * Update course preview (admin)
	 */
	async updatePreview(id: number, preview: Partial<CoursePreview>): Promise<CoursePreview> {
		try {
			const response = await api.put(`/admin/course-previews/${id}`, preview);
			return response.data;
		} catch (error) {
			console.error('Error updating course preview:', error);
			throw error;
		}
	}

	/**
	 * Delete course preview (admin)
	 */
	async deletePreview(id: number): Promise<void> {
		try {
			await api.delete(`/admin/course-previews/${id}`);
		} catch (error) {
			console.error('Error deleting course preview:', error);
			throw error;
		}
	}
}

const coursePreviewService = new CoursePreviewService();
export default coursePreviewService;