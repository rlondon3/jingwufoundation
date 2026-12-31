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
	'/user/forgot-password',
	'/user/reset-password',
	'/user/security-questions',
	'/user/verify-email',
	'/invites/'
];

// The expired token we've already sent the user to sign in for
let expiredTokenReported: string | null = null;

// Add request interceptor to include auth token
api.interceptors.request.use(
	(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
		const token = localStorage.getItem('authToken');
		const isPublicEndpoint = publicEndpoints.some(endpoint => 
			config.url?.includes(endpoint)
		);
		
		if (token && !isPublicEndpoint) {
			if (isTokenExpired(token)) {
				// Public pages work without a login: send the request anonymously
				if (!window.location.pathname.startsWith('/app')) return config;
				// In the app every request would be refused. Send the user to
				// sign in (once; many requests start together) instead.
				if (expiredTokenReported !== token) {
					expiredTokenReported = token;
					dispatchAuthError();
				}
				return Promise.reject(
					Object.assign(new Error('Your login has expired'), {
						loginExpired: true,
						response: { status: 401, data: { error: 'Your login has expired' } },
					}),
				) as never;
			}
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

/**
 * Whether a login token has expired (or will within `skewSeconds`), read
 * from its own exp claim. Logins last 24 hours, so a saved one is often
 * stale when someone comes back the next day. Unreadable tokens count as
 * expired.
 */
export const isTokenExpired = (token: string | null, skewSeconds = 30): boolean => {
	if (!token) return true;
	try {
		const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
		const { exp } = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')));
		return typeof exp === 'number' && exp * 1000 <= Date.now() + skewSeconds * 1000;
	} catch {
		return true;
	}
};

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

		// Only a refused login ends the session; a timed-out or interrupted
		// request (e.g. clicking away while a page loads) must not log out
		// (Requests stopped above for an expired login were already handled)
		// (A refused sign-in, e.g. a wrong password, isn't a session ending)
		const isPublicEndpoint = publicEndpoints.some((endpoint) =>
			error.config?.url?.includes(endpoint),
		);
		if (
			error.response?.status === 401 &&
			!isPublicEndpoint &&
			!(error as AxiosError & { loginExpired?: boolean }).loginExpired
		) {
			dispatchAuthError();
			// Clear auth data
			localStorage.removeItem('authToken');
			localStorage.removeItem('userId');
		}
		return Promise.reject(error);
	}
);

export default api;
