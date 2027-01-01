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
	/** Who can read it once published: the public site, or only inside the e-learning */
	visibility?: ArticleVisibility;
	/** Optional: the playlist or Series the article belongs to (one at most) */
	linked_playlist_id?: number | null;
	linked_course_id?: number | null;
	/** Its place in the playlist: after this video (null: at the start) */
	playlist_after_video_id?: number | null;
	/** Members' route: what it's linked to, to link back */
	linked?: ArticleLink | null;
	/** Members' route: the course it was shared from (made from one of its lessons) */
	from_course?: { id: number; title: string } | null;
	source_lesson_id?: number | null;
	tags?: string[];
	media_urls?: string[];
	media_types?: string[];
	published_at?: string;
	/** A draft set to publish at this time */
	scheduled_at?: string | null;
	created_at: string;
	updated_at: string;
}

/**
 * public: the public website. signed_in: anyone signed in to the e-learning.
 * series_pass: Series Pass members only. Private articles open at /app/articles/<slug>.
 */
export type ArticleVisibility = 'public' | 'signed_in' | 'series_pass';

export const VISIBILITY_LABELS: Record<ArticleVisibility, string> = {
	public: 'Everyone (public website)',
	signed_in: 'Signed-in students (e-learning only)',
	series_pass: 'Series Pass members (e-learning only)',
};

/** The address to share for an article: private ones live inside the e-learning */
export const articlePath = (post: Pick<BlogPost, 'slug' | 'visibility'>) =>
	!post.visibility || post.visibility === 'public' ? `/articles/${post.slug}` : `/app/articles/${post.slug}`;

/** What an article belongs to: a playlist or a Series */
export interface ArticleLink {
	kind: 'playlist' | 'series';
	id: number;
	title: string;
}

/** Where to go back to from an article */
export const linkPath = (l: ArticleLink) => (l.kind === 'playlist' ? `/app/playlist/${l.id}` : `/app/course/${l.id}`);

/** A playlist or Series the editor can link an article to */
export interface LinkOption {
	id: number;
	title: string;
	published: boolean;
	/** A playlist's videos, in order: to choose the article's place among them */
	videos?: { id: number; title: string }[];
	/** A playlist's first N videos are free; an article after them is Series Pass only */
	free_count?: number;
}

/** An article listed under its playlist or Series */
export interface LinkedArticle {
	id: number;
	title: string;
	slug: string;
	excerpt: string;
	visibility: ArticleVisibility;
	locked: boolean;
	published_at?: string | null;
	/** Placed in the Series' playlist */
	linked_playlist_id?: number | null;
	/** Comes after this lesson (null: at the start of the playlist, or not placed) */
	after_lesson_id?: number | null;
}

/** An article in the e-learning's Articles list */
export interface MembersArticle {
	id: number;
	title: string;
	slug: string;
	excerpt: string;
	banner_image: string | null;
	banner_focus: string | null;
	visibility: 'public' | 'signed_in' | 'series_pass';
	published_at: string | null;
	created_at: string;
	/** In the full library: a Series Pass article this member can't open yet */
	locked?: boolean;
}

/** What the members' route answers when the reader can't open the article */
export interface MembersArticleRefusal {
	needs: 'series_pass';
	title: string;
	excerpt: string;
	banner_image?: string;
	banner_focus?: string;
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
	visibility?: ArticleVisibility;
	linked_playlist_id?: number | null;
	linked_course_id?: number | null;
	playlist_after_video_id?: number | null;
	/** Made from this course article lesson (its text comes from the lesson); null: not */
	source_lesson_id?: number | null;
	tags?: string[];
	media?: MediaItem[];
}

/** A course's article lesson an article can be made from (at most `per_course` per course, drafts count) */
export interface LessonOption {
	id: number;
	title: string;
	course_id: number;
	course_title: string;
	course_published: boolean;
	/** The article already made from it, if any */
	shared_post_id: number | null;
	shared_post_title: string | null;
	/** Articles made from this lesson's course so far */
	shared_in_course: number;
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

	/** The e-learning's own articles: members' ones, and Series Pass ones for Pass holders */
	getMembersArticles: async (): Promise<{ articles: MembersArticle[]; has_pass: boolean }> =>
		(await api.get('/members/articles')).data,

	/** The in-app Articles library: every published article, Series Pass ones marked locked without the Pass */
	getArticleLibrary: async (): Promise<{ articles: MembersArticle[]; has_pass: boolean }> =>
		(await api.get('/members/articles', { params: { all: 1 } })).data,

	/** An article inside the e-learning (signed in). { moved } when the slug changed. */
	getMembersPost: async (slug: string): Promise<BlogPost | { moved: string }> =>
		(await api.get(`/members/articles/${encodeURIComponent(slug)}`)).data,

	/** Admin: the playlists and Series an article can be linked to */
	getLinkOptions: async (): Promise<{ playlists: LinkOption[]; series: LinkOption[] }> =>
		(await api.get('/admin/blog/link-options')).data,

	/** Course article lessons an article can be made from */
	getLessonOptions: async (): Promise<{ per_course: number; lessons: LessonOption[] }> =>
		(await api.get('/admin/blog/lesson-options')).data,

	/** One lesson's text, as the article will show it */
	getLessonText: async (
		id: number
	): Promise<{ id: number; title: string; course_id: number; course_title: string; content: string }> =>
		(await api.get(`/admin/blog/lesson-options/${id}`)).data,

	/** The articles linked to a playlist or a Series */
	getLinkedArticles: async (to: { playlist: number } | { series: number }): Promise<LinkedArticle[]> =>
		(await api.get('/members/articles/linked', { params: to })).data.articles,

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

	/** Publish a draft at a set time */
	schedule: async (id: number, at: string): Promise<{ scheduled_at: string }> => {
		const response = await api.put(`/admin/blog/post/${id}/schedule`, { at });
		return response.data;
	},

	unschedule: async (id: number): Promise<void> => {
		await api.delete(`/admin/blog/post/${id}/schedule`);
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
			return await blogService.getPublishedPosts(filters.limit);
		}
	}
};