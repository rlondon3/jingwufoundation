import api from './api';

export interface SecurityQuestions {
	questions: string[];
	hints?: {
		username: string;
		city: string;
		country: string;
	};
}

export interface SecurityAnswers {
	username: string;
	city: string;
	country: string;
}

export interface ResetRequestResult {
	message: string;
	tempPassword: string;
	expiresAt: string;
	user: {
		username: string;
		email: string;
	};
}

export interface TempAuthResult {
	token: string;
	user: {
		id: number;
		name: string;
		email: string;
		username: string;
		is_admin: boolean;
		requiresPasswordChange: boolean;
	};
	message: string;
}

export interface NewPasswordData {
	newPassword: string;
	confirmPassword: string;
}

export interface PasswordChangeResult {
	message: string;
	token: string;
	user: {
		id: number;
		name: string;
		email: string;
		username: string;
		is_admin: boolean;
		requiresPasswordChange: boolean;
	};
}

class PasswordResetService {
	/**
	 * Get security questions for an email
	 */
	async getSecurityQuestions(email: string): Promise<SecurityQuestions> {
		try {
			const response = await api.get(`/user/security-questions/${email}`);
			return response.data;
		} catch (error) {
			throw error;
		}
	}

	/**
	 * Request password reset with security answers
	 */
	async requestPasswordReset(
		email: string,
		securityAnswers: SecurityAnswers
	): Promise<ResetRequestResult> {
		try {
			const response = await api.post('/user/request-reset', {
				email,
				securityAnswers,
			});
			return response.data;
		} catch (error) {
			throw error;
		}
	}

	/**
	 * Authenticate with temporary password
	 */
	async authenticateWithTempPassword(
		username: string,
		tempPassword: string
	): Promise<TempAuthResult> {
		try {
			const response = await api.post('/user/auth-temp', {
				username,
				tempPassword,
			});
			
			// Store the token just like regular login does
			if (response.data.token) {
				localStorage.setItem('authToken', response.data.token);
				if (response.data.user && response.data.user.id) {
					localStorage.setItem('userId', response.data.user.id.toString());
				}
			}
			
			return response.data;
		} catch (error) {
			throw error;
		}
	}

	/**
	 * Set new password after temp login
	 */
	async setNewPassword(
		newPasswordData: NewPasswordData
	): Promise<PasswordChangeResult> {
		try {
			const response = await api.put('/user/set-new-password', newPasswordData);
			return response.data;
		} catch (error) {
			throw error;
		}
	}

	/**
	 * Forgot password: email a one-time reset link. Resolves with the message
	 * to show (the same whether or not the email has an account).
	 */
	async requestResetLink(email: string): Promise<string> {
		try {
			const response = await api.post('/user/forgot-password', { email });
			return response.data.message;
		} catch (error: any) {
			throw new Error(error.response?.data?.error || 'Could not send the email. Please try again.');
		}
	}

	/** Set a new password with the code from the emailed link. */
	async resetWithLink(token: string, password: string): Promise<string> {
		try {
			const response = await api.post('/user/reset-password', { token, password });
			return response.data.message;
		} catch (error: any) {
			throw new Error(error.response?.data?.error || 'Could not change the password. Please try again.');
		}
	}

	/**
	 * Check password status for authenticated user
	 */
	async getPasswordStatus(): Promise<{
		requiresPasswordChange: boolean;
		hasActiveReset: boolean;
	}> {
		try {
			const response = await api.get('/user/password-status');
			return response.data;
		} catch (error) {
			throw error;
		}
	}
}

const passwordResetService = new PasswordResetService();
export default passwordResetService;