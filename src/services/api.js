import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
	baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3051',
	headers: {
		'Content-Type': 'application/json',
	},
});

// Add request interceptor to include auth token
api.interceptors.request.use(
	(config) => {
		const token = localStorage.getItem('authToken');
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}
		return config;
	},
	(error) => {
		return Promise.reject(error);
	}
);

// Add response interceptor for error handling
api.interceptors.response.use(
	(response) => response,
	(error) => {
		if (error.response?.status === 401) {
			// Token expired or invalid
			localStorage.removeItem('authToken');
			window.location.href = '/app/login';
		}
		return Promise.reject(error);
	}
);

export default api;
