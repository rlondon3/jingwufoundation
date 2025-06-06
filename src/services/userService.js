import api from './api';

export const userService = {
	// Authentication
	login: async (username, password) => {
		const response = await api.post('/user/authenticate', {
			username,
			password,
		});
		if (response.data.token) {
			localStorage.setItem('authToken', response.data.token);
		}
		return response.data;
	},

	register: async (userData) => {
		const response = await api.post('/create/user', userData);
		if (response.data.token) {
			localStorage.setItem('authToken', response.data.token);
		}
		return response.data;
	},

	logout: () => {
		localStorage.removeItem('authToken');
	},

	// User management
	getAllUsers: async () => {
		const response = await api.post('/verify/users');
		return response.data;
	},

	getUser: async (id) => {
		const response = await api.post(`/verify/user/${id}`);
		return response.data;
	},

	getUserProfile: async (id) => {
		const response = await api.get(`/user/${id}/profile`);
		return response.data;
	},

	updateUser: async (id, userData) => {
		const response = await api.put(`/user/${id}`, userData);
		return response.data;
	},

	deleteUser: async (id) => {
		const response = await api.delete(`/user/${id}`);
		return response.data;
	},

	// Course management
	getUserCourses: async (id) => {
		const response = await api.get(`/user/${id}/courses`);
		return response.data;
	},

	updateCourseProgress: async (userId, courseId, progress) => {
		const response = await api.put(
			`/user/${userId}/course/${courseId}/progress`,
			{ progress }
		);
		return response.data;
	},
};
