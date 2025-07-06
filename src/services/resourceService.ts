import api from './api';

export interface Resource {
	id: number;
	title: string;
	type: 'blog' | 'video' | 'audio';
	content?: string;
	description?: string;
	author: string;
	thumbnail?: string;
	video_url?: string;
	audio_url?: string;
	duration?: string;
	is_published: boolean;
	created_at: string;
	updated_at: string;
	related_courses?: number[];
}

export interface ResourceStats {
	total_resources: number;
	published_resources: number;
	draft_resources: number;
	total_by_type: {
		blog: number;
		video: number;
		audio: number;
	};
}

class ResourceService {
	/**
	 * Get all published resources (public)
	 */
	async getResources(): Promise<Resource[]> {
		try {
			const response = await api.get('/resources');
			return response.data;
		} catch (error) {
			console.error('Error fetching resources:', error);
			throw error;
		}
	}

	/**
	 * Get single resource by ID
	 */
	async getResource(id: number): Promise<Resource> {
		try {
			const response = await api.get(`/resources/${id}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching resource:', error);
			throw error;
		}
	}

	/**
	 * Get resources by type
	 */
	async getResourcesByType(type: 'blog' | 'video' | 'audio'): Promise<Resource[]> {
		try {
			const response = await api.get(`/resources/type/${type}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching resources by type:', error);
			throw error;
		}
	}

	/**
	 * Get resources by author
	 */
	async getResourcesByAuthor(author: string): Promise<Resource[]> {
		try {
			const response = await api.get(`/resources/author/${encodeURIComponent(author)}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching resources by author:', error);
			throw error;
		}
	}

	/**
	 * Search resources
	 */
	async searchResources(searchTerm: string): Promise<Resource[]> {
		try {
			const response = await api.get(`/resources/search?q=${encodeURIComponent(searchTerm)}`);
			return response.data;
		} catch (error) {
			console.error('Error searching resources:', error);
			throw error;
		}
	}

	/**
	 * Get resources by course
	 */
	async getResourcesByCourse(courseId: number): Promise<Resource[]> {
		try {
			const response = await api.get(`/resources/course/${courseId}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching resources by course:', error);
			throw error;
		}
	}

	/**
	 * Get all authors
	 */
	async getAuthors(): Promise<string[]> {
		try {
			const response = await api.get('/resources/authors');
			return response.data;
		} catch (error) {
			console.error('Error fetching authors:', error);
			throw error;
		}
	}

	// ========================
	// ADMIN METHODS
	// ========================

	/**
	 * Get all resources (admin view - includes drafts)
	 */
	async getAdminResources(): Promise<Resource[]> {
		try {
			const response = await api.get('/admin/resources');
			return response.data;
		} catch (error) {
			console.error('Error fetching admin resources:', error);
			throw error;
		}
	}

	/**
	 * Create new resource
	 */
	async createResource(resource: Omit<Resource, 'id' | 'created_at' | 'updated_at'>): Promise<Resource> {
		try {
			const response = await api.post('/admin/resources', resource);
			return response.data;
		} catch (error) {
			console.error('Error creating resource:', error);
			throw error;
		}
	}

	/**
	 * Update existing resource
	 */
	async updateResource(id: number, resource: Partial<Resource>): Promise<Resource> {
		try {
			const response = await api.put(`/admin/resources/${id}`, resource);
			return response.data;
		} catch (error) {
			console.error('Error updating resource:', error);
			throw error;
		}
	}

	/**
	 * Delete resource
	 */
	async deleteResource(id: number): Promise<void> {
		try {
			await api.delete(`/admin/resources/${id}`);
		} catch (error) {
			console.error('Error deleting resource:', error);
			throw error;
		}
	}

	/**
	 * Get resource statistics
	 */
	async getResourceStats(): Promise<ResourceStats> {
		try {
			const response = await api.get('/admin/resources/stats');
			return response.data;
		} catch (error) {
			console.error('Error fetching resource stats:', error);
			throw error;
		}
	}

	/**
	 * Upload audio file
	 */
	async uploadAudio(file: File): Promise<{ audio_url: string; duration?: string }> {
		try {
			const formData = new FormData();
			formData.append('audio', file);

			const response = await api.post('/admin/resources/upload-audio', formData, {
				headers: {
					'Content-Type': 'multipart/form-data',
				},
			});
			return response.data;
		} catch (error) {
			console.error('Error uploading audio:', error);
			throw error;
		}
	}

	/**
	 * Upload video file
	 */
	async uploadVideo(file: File): Promise<{ video_url: string; duration?: string }> {
		try {
			const formData = new FormData();
			formData.append('video', file);

			const response = await api.post('/admin/resources/upload-video', formData, {
				headers: {
					'Content-Type': 'multipart/form-data',
				},
			});
			return response.data;
		} catch (error) {
			console.error('Error uploading video:', error);
			throw error;
		}
	}

	/**
	 * Upload image/thumbnail
	 */
	async uploadImage(file: File): Promise<{ thumbnail_url: string }> {
		try {
			const formData = new FormData();
			formData.append('image', file);

			const response = await api.post('/admin/resources/upload-image', formData, {
				headers: {
					'Content-Type': 'multipart/form-data',
				},
			});
			return response.data;
		} catch (error) {
			console.error('Error uploading image:', error);
			throw error;
		}
	}
}

const resourceService = new ResourceService();
export default resourceService;