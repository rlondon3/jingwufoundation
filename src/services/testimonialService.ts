import api from './api';

export interface Testimonial {
	id: number;
	student_name: string;
	student_email?: string;
	student_location?: string;
	instructor_context: string;
	testimonial_text: string;
	photo_url?: string;
	video_url?: string;
	is_approved: boolean;
	is_featured: boolean;
	is_public: boolean;
	submitted_at: string;
	approved_at?: string;
	approved_by?: string;
	created_at: string;
	updated_at: string;
}

export interface CreateTestimonialData {
	student_name: string;
	student_email?: string;
	student_location?: string;
	instructor_context: string;
	testimonial_text: string;
	photo_url?: string;
	video_url?: string;
}

export interface UpdateTestimonialData {
	student_name: string;
	student_email?: string;
	student_location?: string;
	instructor_context: string;
	testimonial_text: string;
	photo_url?: string;
	video_url?: string;
}

export interface TestimonialStats {
	total_testimonials: number;
	approved_testimonials: number;
	pending_testimonials: number;
	featured_testimonials: number;
	public_testimonials: number;
}

class TestimonialService {
	// Public endpoints
	async getPublicTestimonials(limit?: number, featuredOnly?: boolean): Promise<Testimonial[]> {
		const params = new URLSearchParams();
		if (limit) params.append('limit', limit.toString());
		if (featuredOnly) params.append('featured', 'true');
		
		const response = await api.get(`/testimonials?${params.toString()}`);
		return response.data;
	}

	async getFeaturedTestimonials(limit = 5): Promise<Testimonial[]> {
		const response = await api.get(`/testimonials/featured?limit=${limit}`);
		return response.data;
	}

	async submitTestimonial(data: CreateTestimonialData): Promise<Testimonial> {
		const response = await api.post('/testimonials', data);
		return response.data;
	}

	// Admin endpoints
	async getAllTestimonials(status?: 'pending' | 'approved' | 'featured'): Promise<Testimonial[]> {
		const params = new URLSearchParams();
		if (status) params.append('status', status);
		
		const response = await api.get(`/admin/testimonials?${params.toString()}`);
		return response.data;
	}

	async approveTestimonial(id: number): Promise<Testimonial> {
		const response = await api.put(`/admin/testimonials/${id}/approve`);
		return response.data.testimonial;
	}

	async rejectTestimonial(id: number): Promise<Testimonial> {
		const response = await api.put(`/admin/testimonials/${id}/reject`);
		return response.data.testimonial;
	}

	async toggleFeatured(id: number): Promise<Testimonial> {
		const response = await api.put(`/admin/testimonials/${id}/featured`);
		return response.data.testimonial;
	}

	async updateTestimonial(id: number, data: UpdateTestimonialData): Promise<Testimonial> {
		const response = await api.put(`/admin/testimonials/${id}`, data);
		return response.data.testimonial;
	}

	async deleteTestimonial(id: number): Promise<void> {
		await api.delete(`/admin/testimonials/${id}`);
	}

	async getTestimonialStats(): Promise<TestimonialStats> {
		const response = await api.get('/admin/testimonials/stats');
		return response.data;
	}
}

const testimonialService = new TestimonialService();
export default testimonialService;