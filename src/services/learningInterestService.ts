import api from './api';

/**
 * "What would you like to learn?": asked at sign-up and, for members who
 * haven't answered, in a pop-up after sign-in. Tells the admin which
 * content to make next.
 */
export type LearningInterest = 'xingyiquan' | 'taijiquan' | 'neigong' | 'not_sure';

export const LEARNING_INTEREST_OPTIONS: { value: LearningInterest; label: string }[] = [
	{ value: 'xingyiquan', label: 'Xingyiquan' },
	{ value: 'taijiquan', label: 'Taijiquan' },
	{ value: 'neigong', label: 'Neigong' },
	{ value: 'not_sure', label: 'Not sure' },
];

export type LearningInterestCounts = Record<LearningInterest | 'unanswered', number>;

export interface LearningInterestMember {
	id: number;
	name: string | null;
	username: string;
	email: string;
	answered_at: string | null;
	joined_at: string;
}

const learningInterestService = {
	async save(userId: number, interest: LearningInterest) {
		const response = await api.put(`/user/${userId}/learning-interest`, { interest });
		return response.data as { id: number; learning_interest: LearningInterest };
	},

	async counts(): Promise<LearningInterestCounts> {
		const response = await api.get('/admin/learning-interests');
		return response.data;
	},

	/** The members behind one answer, or those who haven't answered (admin) */
	async members(interest: LearningInterest | 'unanswered'): Promise<LearningInterestMember[]> {
		const response = await api.get(`/admin/learning-interests/${interest}`);
		return response.data;
	},
};

export default learningInterestService;
