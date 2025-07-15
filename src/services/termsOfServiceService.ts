/* eslint-disable @typescript-eslint/no-explicit-any */
import api from './api';

// Type definitions
export interface TermsOfServiceStatus {
	userId: number;
	currentVersion: string;
	hasAcceptedCurrent: boolean;
	requiresAcceptance: boolean;
	latestRecord?: any;
}

export interface TermsAcceptanceResponse {
	message: string;
	acceptance: any;
	timestamp: string;
}

export const termsOfServiceService = {
	// Get terms of service status for a user
	getStatus: async (userId: string): Promise<TermsOfServiceStatus> => {
		const response = await api.get(`/user/${userId}/terms-status`);
		return response.data;
	},

	// Accept terms of service
	acceptTerms: async (userId: string, version?: string): Promise<TermsAcceptanceResponse> => {
		const response = await api.post(`/user/${userId}/accept-terms`, {
			version,
		});
		return response.data;
	},

	// Admin endpoints
	getAllTermsRecords: async (): Promise<any> => {
		const response = await api.get('/admin/terms-of-service');
		return response.data;
	},

	getUsersWithoutTerms: async (version?: string): Promise<any> => {
		const response = await api.get('/admin/users-without-terms', {
			params: { version },
		});
		return response.data;
	},

	getAcceptanceStats: async (version?: string): Promise<any> => {
		const response = await api.get('/admin/terms-stats', {
			params: { version },
		});
		return response.data;
	},

	revokeTerms: async (userId: string, reason?: string): Promise<any> => {
		const response = await api.post(`/admin/revoke-terms/${userId}`, {
			reason,
		});
		return response.data;
	},

	deleteTermsRecord: async (recordId: string): Promise<any> => {
		const response = await api.delete(`/admin/terms/${recordId}`);
		return response.data;
	},
};