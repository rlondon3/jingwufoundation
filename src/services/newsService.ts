import api from './api';

export interface NewsItem {
  id: number;
  title: string;
  description: string;
  body: string;
  author_name: string;
  status: 'draft' | 'published';
  is_important: boolean;
  tags: string[];
  thumbnail_url?: string;
  body_images?: string[];
  publish_at?: string;
  expires_at?: string;
  view_count?: number;
  newsletter_sent_at?: string | null;
  button_text?: string | null;
  button_url?: string | null;
  newsletter_recipient_count?: number | null;
  /** Set to publish (and email, if scheduled_email) at this time */
  scheduled_at?: string | null;
  scheduled_email?: boolean;
  created_at: string;
  updated_at: string;
  // Backwards compatibility aliases
  content?: string;
  author?: string;
  priority?: 'low' | 'normal' | 'high';
  important?: boolean;
  date?: string;
}

export const newsService = {
  // Get all published news for public display
  getAllNews: async (): Promise<NewsItem[]> => {
    try {
      const response = await api.get('/news');
      return response.data;
    } catch (error) {
      console.error('Error fetching news:', error);
      throw error;
    }
  },

  // Get all news for admin (includes drafts)
  getAllAdminNews: async (): Promise<NewsItem[]> => {
    try {
      const response = await api.get('/admin/news');
      return response.data;
    } catch (error) {
      console.error('Error fetching admin news:', error);
      throw error;
    }
  },

  // Get single news article
  getNews: async (id: number): Promise<NewsItem> => {
    try {
      const response = await api.get(`/news/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching news article:', error);
      throw error;
    }
  },

  // Create new news article (admin only)
  createNews: async (newsData: Partial<NewsItem>): Promise<NewsItem> => {
    try {
      const response = await api.post('/admin/news', newsData);
      return response.data;
    } catch (error) {
      console.error('Error creating news article:', error);
      throw error;
    }
  },

  // Update news article (admin only)
  updateNews: async (id: number, newsData: Partial<NewsItem>): Promise<NewsItem> => {
    try {
      const response = await api.put(`/admin/news/${id}`, newsData);
      return response.data;
    } catch (error) {
      console.error('Error updating news article:', error);
      throw error;
    }
  },

  // Delete news article (admin only)
  deleteNews: async (id: number): Promise<void> => {
    try {
      await api.delete(`/admin/news/${id}`);
    } catch (error) {
      console.error('Error deleting news article:', error);
      throw error;
    }
  },

  // Update news status (admin only)
  updateNewsStatus: async (id: number, status: 'draft' | 'published'): Promise<NewsItem> => {
    try {
      const response = await api.put(`/admin/news/${id}/status`, { status });
      return response.data;
    } catch (error) {
      console.error('Error updating news status:', error);
      throw error;
    }
  },

  // Search news
  searchNews: async (query: string): Promise<NewsItem[]> => {
    try {
      const response = await api.get(`/news/search?q=${encodeURIComponent(query)}`);
      return response.data;
    } catch (error) {
      console.error('Error searching news:', error);
      throw error;
    }
  },

  // Get news by tag
  getNewsByTag: async (tag: string): Promise<NewsItem[]> => {
    try {
      const response = await api.get(`/news/tag/${tag}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching news by tag:', error);
      throw error;
    }
  },

  // Get all tags
  getAllTags: async (): Promise<string[]> => {
    try {
      const response = await api.get('/news/tags');
      return response.data;
    } catch (error) {
      console.error('Error fetching news tags:', error);
      throw error;
    }
  },

  // Newsletter (admin only)
  getNewsletterAudience: async (): Promise<{
    count: number;
    members: number;
    buyers: number;
    email_configured: boolean;
  }> => {
    const response = await api.get('/admin/newsletter/audience');
    return response.data;
  },

  getNewsletterPreview: async (id: number): Promise<string> => {
    const response = await api.get(`/admin/news/${id}/newsletter/preview`, {
      responseType: 'text',
    });
    return response.data;
  },

  sendNewsletterTest: async (id: number, email: string): Promise<{ message: string }> => {
    const response = await api.post(`/admin/news/${id}/newsletter/test`, { email });
    return response.data;
  },

  sendNewsletter: async (id: number): Promise<{ message: string; recipient_count: number }> => {
    const response = await api.post(`/admin/news/${id}/newsletter/send`);
    return response.data;
  },

  /** Publish at a set time, and email it as a newsletter then if `email` */
  schedule: async (id: number, at: string, email: boolean): Promise<{ scheduled_at: string; scheduled_email: boolean }> => {
    const response = await api.put(`/admin/news/${id}/schedule`, { at, email });
    return response.data;
  },

  unschedule: async (id: number): Promise<void> => {
    await api.delete(`/admin/news/${id}/schedule`);
  },
};

export default newsService;