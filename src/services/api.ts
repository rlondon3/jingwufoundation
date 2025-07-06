/* eslint-disable @typescript-eslint/no-explicit-any */
import axios, {
	AxiosInstance,
	InternalAxiosRequestConfig,
	AxiosResponse,
	AxiosError,
} from 'axios';

// Type definitions for API responses
export interface ApiResponse<T = any> {
	data: T;
	message?: string;
	success?: boolean;
}

export interface ApiError {
	message: string;
	status?: number;
	code?: string;
}

// Custom axios instance type
export type ApiInstance = AxiosInstance;

// Create axios instance with base configuration
const api: AxiosInstance = axios.create({
	baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002',
	headers: {
		'Content-Type': 'application/json',
	},
});


// Define public endpoints that should not include auth headers
const publicEndpoints = [
	'/user/auth-temp',
	'/user/authenticate', 
	'/create/user',
	'/user/request-reset',
	'/user/security-questions'
];

// Add request interceptor to include auth token
api.interceptors.request.use(
	(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
		const token = localStorage.getItem('authToken');
		const isPublicEndpoint = publicEndpoints.some(endpoint => 
			config.url?.includes(endpoint)
		);
		
		if (token && !isPublicEndpoint) {
			config.headers.Authorization = `Bearer ${token}`;
		}
		return config;
	},
	(error: AxiosError): Promise<AxiosError> => {
		return Promise.reject(error);
	}
);

// Create a custom event for auth errors
export const AUTH_ERROR_EVENT = 'auth_error';

// Create a custom event dispatcher
export const dispatchAuthError = (): void => {
	const event = new CustomEvent(AUTH_ERROR_EVENT);
	window.dispatchEvent(event);
};

// Add response interceptor for error handling
api.interceptors.response.use(
	(response: AxiosResponse): AxiosResponse => {
		return response;
	},
	(error: AxiosError): Promise<AxiosError> => {

		if (
			error.response?.status === 401 ||
			error.code === 'ECONNABORTED' ||
			error.message === 'Request aborted'
		) {
			// Handle unauthorized errors and connection issues
			dispatchAuthError();
			// Clear auth data
			localStorage.removeItem('authToken');
			localStorage.removeItem('userId');
		}
		return Promise.reject(error);
	}
);

export default api;
