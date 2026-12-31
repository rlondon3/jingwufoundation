/* eslint-disable @typescript-eslint/no-explicit-any */
import {
	createContext,
	useState,
	useEffect,
	useContext,
	ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { userService } from '../services/userService';
import { AUTH_ERROR_EVENT, dispatchAuthError, isTokenExpired } from '../services/api';
import passwordResetService from '../services/passwordResetService';
import { termsOfServiceService } from '../services/termsOfServiceService';
import feedbackLicenseService from '../services/feedbackLicenseService';

// Define types for our context api
export interface User {
	id: number;
	name: string;
	email: string;
	username: string;
	isAdmin: boolean;
	role: 'admin' | 'student';
	city?: string;
	country?: string;
	martial_art?: string; // Note the snake_case from backend
	martialArt?: string; // For frontend consistency
	experience?: number;
	/** "What would you like to learn?" (sign-up / the sign-in pop-up) */
	learningInterest?: string | null;
	avatar?: string;
	current_courses?: any[]; // Array of course IDs user is enrolled in
	currentCourse?: any;
	completedCourses?: any[];
	progress?: number;
	privacy?: {
		profile: string;
		progress: string;
		courses: string;
	};
	requiresPasswordChange?: boolean;
	requiresTermsAcceptance?: boolean;
	/** Feedback license: first and last name (the public name is "First L.") */
	firstName?: string | null;
	lastName?: string | null;
	/** Must confirm name, art, years and the feedback consent before going on */
	requiresFeedbackProfile?: boolean;
}

interface AuthContextType {
	isAuthenticated: boolean;
	user: User | null;
	loading: boolean;
	error: string | null;
	login: (username: string, password: string) => Promise<void>;
	loginWithTempPassword: (
		username: string,
		tempPassword: string
	) => Promise<void>;
	register: (userData: any) => Promise<void>;
	logout: () => void;
	validateToken: () => Promise<boolean>;
	updateUserData: (updates: Partial<User>) => void; // Add method to update user data
	refreshUserData: () => Promise<void>; // Add method to refresh user data from API
}

// Create the context with default values
const AuthContext = createContext<AuthContextType>({
	isAuthenticated: false,
	user: null,
	loading: false,
	error: null,
	login: async () => {},
	loginWithTempPassword: async () => {},
	register: async () => {},
	logout: () => {},
	validateToken: async () => false,
	updateUserData: () => {}, // Add default implementation
	refreshUserData: async () => {}, // Add default implementation
});

interface AuthProviderProps {
	children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
	// Initialize user from localStorage if available
	const [user, setUser] = useState<User | null>(() => {
		const token = localStorage.getItem('authToken');
		const userId = localStorage.getItem('userId');
		const savedUser = localStorage.getItem('userData');

		// An expired login: drop it now, before any page fires requests that
		// would all be refused (and show error pop-ups) on the way to sign-in
		if (token && isTokenExpired(token)) {
			localStorage.removeItem('authToken');
			localStorage.removeItem('userId');
			return null;
		}

		// If we have both token and saved user data, restore the user
		if (token && userId && savedUser) {
			try {
				return JSON.parse(savedUser);
			} catch (e) {
				console.error('Failed to parse saved user data', e);
				return null;
			}
		}
		return null;
	});
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | null>(null);
	const location = useLocation();
	const navigate = useNavigate();

	// Check if the user is in the app routes
	const isAppRoute = location.pathname.startsWith('/app');

	// On mount and route change, validate token if in app routes
	useEffect(() => {
		const initialize = async () => {
			if (isAppRoute) {
				// Only block the screen when we don't know who this is yet. A
				// signed-in user coming from a public page goes straight in while
				// the login is re-checked in the background (a refused login
				// still signs them out).
				if (!user) setLoading(true);
				await validateToken();
				setLoading(false);
			} else {
				// Not in app routes, don't need to validate
				setLoading(false);
			}
		};

		initialize();
	}, [isAppRoute]);

	// Listen for auth errors from the API service
	useEffect(() => {
		const handleAuthError = () => {
			// Clear user state
			setUser(null);

			// Only redirect if we're in app routes; after signing in again the
			// login page returns here
			if (isAppRoute && !window.location.pathname.startsWith('/app/login')) {
				navigate('/app/login', {
					replace: true,
					state: { from: window.location.pathname + window.location.search },
				});
			}
		};

		// Add event listener
		window.addEventListener(AUTH_ERROR_EVENT, handleAuthError);

		// Remove event listener on cleanup
		return () => {
			window.removeEventListener(AUTH_ERROR_EVENT, handleAuthError);
		};
	}, [navigate, isAppRoute]);

	// Check terms of service acceptance
	const checkTermsOfService = async (userId: number): Promise<boolean> => {
		try {
			const termsStatus = await termsOfServiceService.getStatus(
				userId.toString()
			);
			return termsStatus.requiresAcceptance;
		} catch (error) {
			console.error('Error checking terms of service:', error);
			// If we can't check terms, assume they don't need acceptance to avoid blocking users
			return false;
		}
	};

	// Feedback license: does this member still have to confirm their details?
	const checkFeedbackProfile = async (userId: number): Promise<boolean> => {
		try {
			return (await feedbackLicenseService.profile(userId)).required;
		} catch (error) {
			console.error('Error checking feedback profile:', error);
			// Don't block anyone if the check fails
			return false;
		}
	};

	// Transform API user data to frontend user format and save to localStorage
	const transformUserData = async (apiUser: any): Promise<User> => {
		// Check if user needs to accept terms, and to confirm their details
		const [requiresTermsAcceptance, requiresFeedbackProfile] = await Promise.all([
			checkTermsOfService(apiUser.id),
			checkFeedbackProfile(apiUser.id),
		]);

		// Convert snake_case to camelCase for consistency in frontend
		const userForFrontend = {
			id: apiUser.id,
			name: apiUser.name,
			email: apiUser.email,
			username: apiUser.username,
			isAdmin: apiUser.is_admin,
			role: apiUser.is_admin ? ('admin' as const) : ('student' as const),

			// Additional profile fields
			city: apiUser.city,
			country: apiUser.country,
			martial_art: apiUser.martial_art, // Preserve original snake_case
			martialArt: apiUser.martial_art, // Add camelCase for frontend consistency
			experience: apiUser.experience,
			learningInterest: apiUser.learning_interest ?? null,
			avatar: apiUser.avatar,

			// Privacy settings
			privacy: apiUser.privacy,

			// Course information - FIXED: Add current_courses array
			current_courses: apiUser.current_courses || [], // This was missing!
			currentCourse: apiUser.current_course || null,
			completedCourses: apiUser.completed_courses || [],
			progress: apiUser.progress || 0,

			// Password change requirement (for temp password users)
			requiresPasswordChange: apiUser.requiresPasswordChange || false,
			requiresTermsAcceptance,
			requiresFeedbackProfile,
			firstName: apiUser.first_name ?? null,
			lastName: apiUser.last_name ?? null,
		};

		// Persist user data in localStorage
		localStorage.setItem('userData', JSON.stringify(userForFrontend));

		return userForFrontend;
	};

	const login = async (username: string, password: string): Promise<void> => {
		try {
			setLoading(true);
			setError(null);

			// Use the existing userService login method
			const response = await userService.login(username, password);

			// Get the userId from the response
			const userId = response.user.id;

			// Store userId in localStorage so we can use it later
			localStorage.setItem('userId', userId.toString());

			// Immediately fetch the complete user profile after login
			try {
				// Get complete user profile after login to ensure we have all fields
				const profileResponse = await userService.getUserProfile(
					userId.toString()
				);

				// Use the complete profile data instead of the limited login response
				const userForFrontend = await transformUserData(profileResponse);
				setUser(userForFrontend);
			} catch (profileErr) {
				console.error(
					'Error fetching complete profile after login:',
					profileErr
				);

				// Fall back to basic user data from login if profile fetch fails
				const userForFrontend = await transformUserData(response.user);
				setUser(userForFrontend);
			}
		} catch (err: any) {
			console.error('Login error:', err);
			setError(err.response?.data?.error || 'Login failed. Please try again.');
			throw err;
		} finally {
			setLoading(false);
		}
	};

	const loginWithTempPassword = async (
		username: string,
		tempPassword: string
	): Promise<void> => {
		try {
			setLoading(true);
			setError(null);

			// Use the temp password authentication endpoint
			const response = await passwordResetService.authenticateWithTempPassword(
				username,
				tempPassword
			);

			// Store temp password temporarily for settings page pre-fill
			sessionStorage.setItem('tempPassword', tempPassword);

			// The temp auth response includes the token and user data
			// Store the token directly since the service handles it
			localStorage.setItem('userId', response.user.id.toString());

			// Transform the user data (temp auth returns similar structure)
			const userForFrontend = await transformUserData(response.user);
			setUser(userForFrontend);

			// Note: User will need to change password, this is handled by requiresPasswordChange flag
		} catch (err: any) {
			console.error('Temp login error:', err);
			setError(
				err.response?.data?.error ||
					'Authentication failed. Please check your temporary password.'
			);
			throw err;
		} finally {
			setLoading(false);
		}
	};

	const register = async (userData: any): Promise<void> => {
		try {
			setLoading(true);
			setError(null);

			// Use the existing userService register method
			const response = await userService.register(userData);

			// Get the userId from the response
			const userId = response.user.id;

			// Store userId in localStorage so we can use it later
			localStorage.setItem('userId', userId.toString());

			// Immediately fetch the complete user profile after registration
			try {
				// Get complete user profile after registration to ensure we have all fields
				const profileResponse = await userService.getUserProfile(
					userId.toString()
				);

				// Use the complete profile data instead of the limited registration response
				const userForFrontend = await transformUserData(profileResponse);
				setUser(userForFrontend);
			} catch (profileErr) {
				console.error(
					'Error fetching complete profile after registration:',
					profileErr
				);

				// Fall back to basic user data from registration if profile fetch fails
				const userForFrontend = await transformUserData(response.user);
				setUser(userForFrontend);
			}
		} catch (err: any) {
			console.error('Registration error:', err);
			setError(
				err.response?.data?.error || 'Registration failed. Please try again.'
			);
			throw err;
		} finally {
			setLoading(false);
		}
	};

	const logout = (): void => {
		// Use the existing userService logout method to clear token
		userService.logout();

		// Also clear the user data
		localStorage.removeItem('userData');

		// Clear user state
		setUser(null);

		// Redirect to landing page
		navigate('/');
	};

	// The login is shared by every tab. If it ends elsewhere (signed out, or
	// another tab dropped it as expired) or expires while this tab sits idle,
	// end this tab's session too, before its pages send requests without one.
	useEffect(() => {
		if (!user) return;
		const loginGone = () => {
			const token = localStorage.getItem('authToken');
			return !token || isTokenExpired(token);
		};
		const onStorage = (e: StorageEvent) => {
			if ((e.key === 'authToken' || e.key === null) && loginGone()) dispatchAuthError();
		};
		const onReturn = () => {
			if (document.visibilityState === 'visible' && loginGone()) dispatchAuthError();
		};
		window.addEventListener('storage', onStorage);
		document.addEventListener('visibilitychange', onReturn);
		window.addEventListener('focus', onReturn);
		return () => {
			window.removeEventListener('storage', onStorage);
			document.removeEventListener('visibilitychange', onReturn);
			window.removeEventListener('focus', onReturn);
		};
	}, [user]);

	const validateToken = async (): Promise<boolean> => {
		// Check if we have a token in localStorage
		const token = localStorage.getItem('authToken');

		if (!token) {
			setUser(null);
			return false;
		}

		try {
			// Get the current user profile with the token
			const currentUserId = localStorage.getItem('userId');

			// If userId is missing but we have a token, we should still try to validate
			// We'll use a different endpoint or try to decode the token
			if (!currentUserId) {
				// We could call a "me" endpoint here if your API has one
				// For now, we'll just maintain the user session to avoid logout on refresh
				console.warn(
					'User ID not found, but token exists. Maintaining session.'
				);
				// We return true to keep the user logged in
				return true;
			}

			const response = await userService.getUserProfile(currentUserId);

			if (response) {
				// The getUserProfile endpoint returns the user data directly, not nested in a user object
				// This is different from the login response structure
				const userForFrontend = await transformUserData(response);
				setUser(userForFrontend);
				return true;
			} else {
				// Invalid response but we don't logout immediately
				console.warn('Invalid user data received. Maintaining session.');
				return true;
			}
		} catch (err) {
			// Check if it's a 401 error - only then we should logout
			if ((err as { response?: { status?: number } } | null)?.response?.status === 401) {
				console.error('Token expired or invalid:', err);
				userService.logout(); // Clear the invalid token
				setUser(null);
				return false;
			}

			// For other errors (network issues, server problems, etc.),
			// we maintain the session to avoid breaking the UX
			console.error('Error validating token, but maintaining session:', err);
			// Return true to keep the user logged in
			return true;
		}
	};

	// Function to update user data in context and localStorage
	const updateUserData = (updates: Partial<User>) => {
		if (!user) return;

		// Update the user state with the new data
		const updatedUser = {
			...user,
			...updates,
		};
		setUser(updatedUser);

		// Update localStorage
		localStorage.setItem('userData', JSON.stringify(updatedUser));
	};

	// Function to refresh user data from API
	const refreshUserData = async () => {
		if (!user?.id) return;

		try {
			const profileData = await userService.getUserProfile(user.id.toString());
			if (profileData.user) {
				const freshUserData = {
					...profileData.user,
					isAdmin: profileData.user.is_admin,
					role: profileData.user.is_admin
						? ('admin' as const)
						: ('student' as const),
				};
				setUser(freshUserData);
				localStorage.setItem('userData', JSON.stringify(freshUserData));
			}
		} catch (error) {
			console.error('Failed to refresh user data:', error);
		}
	};

	return (
		<AuthContext.Provider
			value={{
				isAuthenticated: !!user,
				user,
				loading,
				error,
				login,
				loginWithTempPassword,
				register,
				logout,
				validateToken,
				updateUserData,
				refreshUserData,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
};

// Custom hook to use the auth context
export const useAuth = (): AuthContextType => {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error('useAuth must be used within an AuthProvider');
	}
	return context;
};

export default AuthContext;
