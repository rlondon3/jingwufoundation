/* eslint-disable @typescript-eslint/no-explicit-any */
import api from './api';

// Type definitions
export interface User {
	id: number;
	name: string;
	email: string;
	username: string;
	is_admin: boolean;
}

export interface LoginResponse {
	user: User;
	token: string;
}

export interface RegisterResponse {
	user: User;
	token: string;
}

export interface UserProfileResponse {
	user: User;
}

export interface RegisterData {
	name: string;
	email: string;
	username: string;
	password: string;
	city: string;
	country: string;
	martial_art: string;
	experience?: number;
	is_admin?: boolean;
	current_courses?: any[];
	privacy?: {
		profile: string;
		progress: string;
		courses: string;
	};
}

export const userService = {
	// Authentication
	login: async (username: string, password: string): Promise<LoginResponse> => {
		const response = await api.post('/user/authenticate', {
			username,
			password,
		});
		console.log('Login API response:', JSON.stringify(response.data, null, 2));

		if (response.data.token) {
			localStorage.setItem('authToken', response.data.token);
			if (response.data.user && response.data.user.id) {
				localStorage.setItem('userId', response.data.user.id);
			}
		}
		return response.data;
	},

	register: async (userData: RegisterData): Promise<RegisterResponse> => {
		const response = await api.post('/create/user', userData);
		if (response.data.token) {
			localStorage.setItem('authToken', response.data.token);
			if (response.data.user && response.data.user.id) {
				localStorage.setItem('userId', response.data.user.id);
			}
		}
		return response.data;
	},

	logout: (): void => {
		localStorage.removeItem('authToken');
		localStorage.removeItem('userId');
	},

	// User management
	getAllUsers: async (): Promise<any> => {
		const response = await api.post('/verify/users');
		return response.data;
	},

	getUser: async (id: string): Promise<any> => {
		const response = await api.post(`/verify/user/${id}`);
		return response.data;
	},

	getUserProfile: async (id: string): Promise<UserProfileResponse> => {
		const response = await api.get(`/user/${id}/profile`);
		console.log(
			'getUserProfile API response:',
			JSON.stringify(response.data, null, 2)
		);
		return response.data;
	},

	updateUser: async (id: string, userData: any): Promise<any> => {
		const response = await api.put(`/user/${id}`, userData);
		return response.data;
	},

	deleteUser: async (id: string): Promise<any> => {
		const response = await api.delete(`/user/${id}`);
		return response.data;
	},

	// Course management
	getUserCourses: async (id: string): Promise<any> => {
		const response = await api.get(`/user/${id}/courses`);
		return response.data;
	},

	updateCourseProgress: async (
		userId: string,
		courseId: string,
		progress: number
	): Promise<any> => {
		const response = await api.put(
			`/user/${userId}/course/${courseId}/progress`,
			{ progress }
		);
		return response.data;
	},
};
