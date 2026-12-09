/* eslint-disable @typescript-eslint/no-explicit-any */
import api from './api';

// Type definitions
export interface BlogPost {
	id: number;
	title: string;
	content: string;
	excerpt: string;
	author: string;
	banner_image?: string;
	/** CSS object-position, "X% Y%": the part of the banner kept in view */
	banner_focus?: string;
	slug: string;
	meta_description?: string;
	status: 'draft' | 'published';
	tags?: string[];
	media_urls?: string[];
	media_types?: string[];
	published_at?: string;
	created_at: string;
	updated_at: string;
}

export interface BlogTag {
	tag_name: string;
	post_count: number;
}

export interface CreateBlogPost {
	title: string;
	content: string;
	excerpt: string;
	author?: string;
	banner_image?: string;
	/** CSS object-position, "X% Y%": the part of the banner kept in view */
	banner_focus?: string;
	meta_description?: string;
	status?: 'draft' | 'published';
	tags?: string[];
	media?: MediaItem[];
}

export interface MediaItem {
	url: string;
	type: 'image' | 'video';
	caption?: string;
}

export interface BlogSearchFilters {
	status?: 'draft' | 'published';
	tags?: string[];
	search?: string;
	limit?: number;
}

export interface SearchResponse {
	query: string;
	results: number;
	posts: BlogPost[];
}

export interface TagResponse {
	tag: string;
	posts: BlogPost[];
}

export const blogService = {
	// Public endpoints
	getPublishedPosts: async (limit?: number): Promise<BlogPost[]> => {
		const params = limit ? `?limit=${limit}` : '';
		const response = await api.get(`/blog/posts${params}`);
		return response.data;
	},

	getPostBySlug: async (slug: string): Promise<BlogPost> => {
		const response = await api.get(`/blog/post/${slug}`);
		return response.data;
	},

	getAllTags: async (): Promise<BlogTag[]> => {
		const response = await api.get('/blog/tags');
		return response.data;
	},

	getPostsByTag: async (tagName: string, limit?: number): Promise<TagResponse> => {
		const params = limit ? `?limit=${limit}` : '';
		const response = await api.get(`/blog/tag/${tagName}${params}`);
		return response.data;
	},

	searchPosts: async (query: string, limit?: number): Promise<SearchResponse> => {
		const params = new URLSearchParams({ q: query });
		if (limit) params.append('limit', limit.toString());
		const response = await api.get(`/blog/search?${params}`);
		return response.data;
	},

	getRecentPosts: async (limit?: number): Promise<BlogPost[]> => {
		const params = limit ? `?limit=${limit}` : '';
		const response = await api.get(`/blog/recent${params}`);
		return response.data;
	},

	// Admin endpoints
	getAllPosts: async (filters?: BlogSearchFilters): Promise<BlogPost[]> => {
		let params = '';
		if (filters) {
			const searchParams = new URLSearchParams();
			if (filters.status) searchParams.append('status', filters.status);
			if (filters.tags && filters.tags.length > 0) searchParams.append('tags', filters.tags.join(','));
			if (filters.search) searchParams.append('search', filters.search);
			if (filters.limit) searchParams.append('limit', filters.limit.toString());
			params = searchParams.toString() ? `?${searchParams}` : '';
		}
		const response = await api.get(`/admin/blog/posts${params}`);
		return response.data;
	},

	getPostById: async (id: number): Promise<BlogPost> => {
		const response = await api.get(`/admin/blog/post/${id}`);
		return response.data;
	},

	createPost: async (post: CreateBlogPost): Promise<any> => {
		const response = await api.post('/admin/blog/post', post);
		return response.data;
	},

	updatePost: async (id: number, post: CreateBlogPost): Promise<any> => {
		const response = await api.put(`/admin/blog/post/${id}`, post);
		return response.data;
	},

	/** Publish, or unpublish back to a draft (content and date are kept) */
	setStatus: async (id: number, status: 'draft' | 'published'): Promise<any> => {
		const response = await api.put(`/admin/blog/post/${id}/status`, { status });
		return response.data;
	},

	deletePost: async (id: number): Promise<any> => {
		const response = await api.delete(`/admin/blog/post/${id}`);
		return response.data;
	},

	checkSlug: async (title: string, excludeId?: number): Promise<any> => {
		const response = await api.post('/admin/blog/check-slug', { title, excludeId });
		return response.data;
	},

	// Advanced search with filters for public blog page
	searchPostsAdvanced: async (filters: {
		search?: string;
		tags?: string[];
		limit?: number;
	}): Promise<BlogPost[]> => {
		const searchParams = new URLSearchParams();
		
		if (filters.search) {
			// Use search endpoint if search query exists
			searchParams.append('q', filters.search);
			if (filters.limit) searchParams.append('limit', filters.limit.toString());
			const response = await api.get(`/blog/search?${searchParams}`);
			return response.data.posts;
		} else if (filters.tags && filters.tags.length > 0) {
			// If only tags, get posts by first tag (we can enhance this later)
			const params = filters.limit ? `?limit=${filters.limit}` : '';
			const response = await api.get(`/blog/tag/${filters.tags[0]}${params}`);
			return response.data.posts;
		} else {
			// Default to getting all published posts
			const params = filters.limit ? `?limit=${filters.limit}` : '';
			return await blogService.getPublishedPosts(filters.limit);
		}
	}
};