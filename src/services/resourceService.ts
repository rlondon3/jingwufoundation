import api from './api';

export interface Resource {
	id: number;
	title: string;
	type: 'blog' | 'video' | 'audio' | 'manual' | 'pdf';
	content?: string;
	description?: string;
	author: string;
	thumbnail?: string;
	/** CSS object-position, "X% Y%": the part of the thumbnail kept in view */
	thumbnail_focus?: string;
	video_url?: string;
	audio_url?: string;
	duration?: string;
	is_published: boolean;
	is_add_on: boolean;
	price?: number;
	stripe_price_id?: string;
	created_at: string;
	updated_at: string;
	related_courses?: number[];
	user_has_access?: boolean; // Added by backend when user is logged in
	
	// PDF-specific fields for AI Sifu management
	file_path?: string; // Path/URL to PDF file (local or Cloudinary)
	ai_category?: string; // e.g., 'martial-arts', 'philosophy', 'meditation', 'forms'
	term_normalizers?: string; // JSON string of term mappings for AI processing
	content_tags?: string[]; // Tags for AI content categorization
	ai_summary?: string; // Summary for AI context
	difficulty_level?: 'beginner' | 'intermediate' | 'advanced';
	is_public?: boolean; // For AI Sifu, determines if content is accessible to students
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
	 * Get all published resources (public) - includes purchase status if user is logged in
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
	async getResourcesByType(type: 'blog' | 'video' | 'audio' | 'manual'): Promise<Resource[]> {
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
	// ADD-ON PURCHASE METHODS
	// ========================

	/**
	 * Purchase add-on resource
	 */
	async purchaseAddOn(resourceId: number): Promise<{ sessionId: string; url: string; orderId: number }> {
		try {
			const response = await api.post(`/resources/${resourceId}/purchase`);
			return response.data;
		} catch (error) {
			console.error('Error purchasing add-on:', error);
			throw error;
		}
	}

	/**
	 * Check if user has purchased specific add-on
	 */
	async hasUserPurchasedAddOn(resourceId: number): Promise<boolean> {
		try {
			const response = await api.get(`/resources/${resourceId}/purchased`);
			return response.data.has_purchased;
		} catch (error) {
			console.error('Error checking add-on purchase:', error);
			throw error;
		}
	}

	/**
	 * Get user's purchased add-ons
	 */
	async getUserPurchasedAddOns(): Promise<Resource[]> {
		try {
			const response = await api.get('/user/add-ons');
			return response.data;
		} catch (error) {
			console.error('Error fetching user add-ons:', error);
			throw error;
		}
	}

	/**
	 * Get available add-ons
	 */
	async getAddOns(): Promise<Resource[]> {
		try {
			const response = await api.get('/resources/add-ons');
			return response.data;
		} catch (error) {
			console.error('Error fetching add-ons:', error);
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