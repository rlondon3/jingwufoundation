import api from './api';

export interface BackupResponse {
	success: boolean;
	message: string;
	fileName?: string;
	uploadId?: string;
	timestamp?: string;
}

class BackupService {
	async triggerManualBackup(): Promise<BackupResponse> {
		const response = await api.post('/admin/backup');
		return response.data;
	}
}

export default new BackupService();