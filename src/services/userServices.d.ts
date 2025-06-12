/* eslint-disable @typescript-eslint/no-explicit-any */
// services/userService.d.ts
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

export const userService: {
	login: (username: string, password: string) => Promise<LoginResponse>;
	register: (userData: RegisterData) => Promise<RegisterResponse>;
	logout: () => void;
	getUserProfile: (userId: string) => Promise<UserProfileResponse>;
	// Add other methods as needed
	getAllUsers: () => Promise<any>;
	getUser: (id: string) => Promise<any>;
	updateUser: (id: string, userData: any) => Promise<any>;
	deleteUser: (id: string) => Promise<any>;
	getUserCourses: (id: string) => Promise<any>;
	updateCourseProgress: (
		userId: string,
		courseId: string,
		progress: number
	) => Promise<any>;
};
