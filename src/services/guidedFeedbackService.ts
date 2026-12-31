import api from './api';

export interface GuidedFeedbackQuestion {
	id: number;
	course_id: number;
	question_text: string;
	question_type: 'text' | 'yes_no';
	is_required: boolean;
	display_order: number;
	version: number;
	is_active: boolean;
	created_at: string;
	updated_at: string;
}

export interface GuidedFeedbackTrigger {
	id: number;
	course_id: number;
	trigger_percentage: number;
	is_blocking: boolean;
	is_active: boolean;
	created_at: string;
	updated_at: string;
}

export interface GuidedFeedbackResponse {
	question_id: number;
	response_text?: string;
	response_boolean?: boolean;
}

export interface FeedbackTriggerCheck {
	should_trigger: boolean;
	trigger?: GuidedFeedbackTrigger;
}

export interface FeedbackSession {
	review_id: number;
	questions: GuidedFeedbackQuestion[];
	/** The trigger it answers (set by the course page) */
	trigger_percentage?: number;
}

export interface ProgressCheck {
	can_progress: boolean;
	message: string;
}

export interface FeedbackAnalytics {
	question_id: number;
	question_text: string;
	question_type: string;
	total_responses: number;
	boolean_stats?: {
		yes: number;
		no: number;
		yes_percentage: number;
	};
	text_responses?: string[];
}

export interface FeedbackTextResponse {
	id: number;
	question_id: number;
	question_text: string;
	question_is_active: boolean;
	response_text: string;
	is_featured: boolean;
	created_at: string;
	user_name: string;
}

export interface FeaturedFeedback {
	heading: string | null;
	questions: {
		question_id: number;
		question_text: string;
		responses: { id: number; text: string; name: string }[];
	}[];
}

export const DEFAULT_FEATURED_HEADING = 'What students have said about this course';

class GuidedFeedbackService {
	// ========================
	// STUDENT FEEDBACK METHODS
	// ========================

	/**
	 * Check if user should be prompted for feedback at current progress
	 */
	async checkFeedbackTrigger(courseId: number, progress: number): Promise<FeedbackTriggerCheck> {
		try {
			const response = await api.get(`/courses/${courseId}/feedback/check?progress=${progress}`);
			return response.data;
		} catch (error) {
			console.error('Error checking feedback trigger:', error);
			throw error;
		}
	}

	/**
	 * Initiate guided feedback session
	 */
	async initiateFeedback(courseId: number, triggerPercentage: number): Promise<FeedbackSession> {
		try {
			const response = await api.post(`/courses/${courseId}/feedback/initiate`, {
				trigger_percentage: triggerPercentage
			});
			return response.data;
		} catch (error) {
			console.error('Error initiating feedback:', error);
			throw error;
		}
	}

	/**
	 * Submit feedback responses
	 */
	async submitFeedbackResponses(reviewId: number, responses: GuidedFeedbackResponse[], rating?: number): Promise<void> {
		try {
			await api.post(`/feedback/${reviewId}/responses`, { responses, rating });
		} catch (error) {
			console.error('Error submitting feedback responses:', error);
			throw error;
		}
	}

	/**
	 * Get user's feedback responses for a review
	 */
	async getFeedbackResponses(reviewId: number): Promise<GuidedFeedbackResponse[]> {
		try {
			const response = await api.get(`/feedback/${reviewId}/responses`);
			return response.data;
		} catch (error) {
			console.error('Error getting feedback responses:', error);
			throw error;
		}
	}

	/**
	 * Check if user can progress in course at current percentage
	 */
	async checkCanProgress(courseId: number, progress: number): Promise<ProgressCheck> {
		try {
			const response = await api.get(`/courses/${courseId}/progress/check?progress=${progress}`);
			return response.data;
		} catch (error) {
			console.error('Error checking progress permissions:', error);
			throw error;
		}
	}

	/**
	 * Check if feedback should be triggered for a user at current progress
	 */
	async shouldTriggerFeedback(_userId: number, courseId: number, progress: number): Promise<GuidedFeedbackTrigger | null> {
		try {
			const response = await api.get(`/courses/${courseId}/feedback/should-trigger?progress=${progress}`);
			return response.data;
		} catch (error) {
			console.error('Error checking if feedback should trigger:', error);
			throw error;
		}
	}

	// ========================
	// ADMIN QUESTION METHODS
	// ========================

	/**
	 * Get all questions for a course (admin)
	 */
	async getCourseQuestions(courseId: number): Promise<GuidedFeedbackQuestion[]> {
		try {
			const response = await api.get(`/admin/courses/${courseId}/feedback/questions`);
			return response.data;
		} catch (error) {
			console.error('Error getting course questions:', error);
			throw error;
		}
	}

	/**
	 * Create new question for course (admin)
	 */
	async createQuestion(courseId: number, questionData: {
		question_text: string;
		question_type: 'text' | 'yes_no';
		is_required?: boolean;
		display_order: number;
	}): Promise<GuidedFeedbackQuestion> {
		try {
			const response = await api.post(`/admin/courses/${courseId}/feedback/questions`, questionData);
			return response.data.question;
		} catch (error) {
			console.error('Error creating question:', error);
			throw error;
		}
	}

	/**
	 * Update question (creates new version) (admin)
	 */
	async updateQuestion(questionId: number, questionData: {
		question_text?: string;
		question_type?: 'text' | 'yes_no';
		is_required?: boolean;
		display_order?: number;
	}): Promise<GuidedFeedbackQuestion> {
		try {
			const response = await api.put(`/admin/feedback/questions/${questionId}`, questionData);
			return response.data.question;
		} catch (error) {
			console.error('Error updating question:', error);
			throw error;
		}
	}

	/**
	 * Delete question (admin)
	 */
	async deleteQuestion(questionId: number): Promise<void> {
		try {
			await api.delete(`/admin/feedback/questions/${questionId}`);
		} catch (error) {
			console.error('Error deleting question:', error);
			throw error;
		}
	}

	// ========================
	// ADMIN TRIGGER METHODS
	// ========================

	/**
	 * Get all triggers for a course (admin)
	 */
	async getCourseTriggers(courseId: number): Promise<GuidedFeedbackTrigger[]> {
		try {
			const response = await api.get(`/admin/courses/${courseId}/feedback/triggers`);
			return response.data;
		} catch (error) {
			console.error('Error getting course triggers:', error);
			throw error;
		}
	}

	/**
	 * Create new trigger for course (admin)
	 */
	async createTrigger(courseId: number, triggerData: {
		trigger_percentage: number;
		is_blocking?: boolean;
	}): Promise<GuidedFeedbackTrigger> {
		try {
			const response = await api.post(`/admin/courses/${courseId}/feedback/triggers`, triggerData);
			return response.data.trigger;
		} catch (error) {
			console.error('Error creating trigger:', error);
			throw error;
		}
	}

	/**
	 * Update trigger (admin)
	 */
	async updateTrigger(triggerId: number, triggerData: {
		trigger_percentage?: number;
		is_blocking?: boolean;
	}): Promise<GuidedFeedbackTrigger> {
		try {
			const response = await api.put(`/admin/feedback/triggers/${triggerId}`, triggerData);
			return response.data.trigger;
		} catch (error) {
			console.error('Error updating trigger:', error);
			throw error;
		}
	}

	/**
	 * Delete trigger (admin)
	 */
	async deleteTrigger(triggerId: number): Promise<void> {
		try {
			await api.delete(`/admin/feedback/triggers/${triggerId}`);
		} catch (error) {
			console.error('Error deleting trigger:', error);
			throw error;
		}
	}

	// ========================
	// PROGRESS INTEGRATION METHODS
	// ========================

	/**
	 * Calculate progress percentage based on completed lessons
	 */
	calculateProgressPercentage(completedLessons: any[], totalLessons: number): number {
		if (totalLessons === 0) return 0;
		return Math.round((completedLessons.length / totalLessons) * 100);
	}

	/**
	 * Check if feedback should be triggered after lesson completion
	 * This integrates with the lesson progress system
	 */
	async checkFeedbackAfterLessonCompletion(
		courseId: number, 
		completedLessons: any[], 
		totalLessons: number
	): Promise<FeedbackTriggerCheck> {
		const currentProgress = this.calculateProgressPercentage(completedLessons, totalLessons);
		return await this.checkFeedbackTrigger(courseId, currentProgress);
	}

	/**
	 * Check if user can complete a lesson based on required feedback
	 * This should be called before allowing lesson completion
	 */
	async checkCanCompleteLesson(
		courseId: number, 
		completedLessons: any[], 
		totalLessons: number
	): Promise<ProgressCheck> {
		const currentProgress = this.calculateProgressPercentage(completedLessons, totalLessons);
		return await this.checkCanProgress(courseId, currentProgress);
	}

	/**
	 * Workflow method: Handle lesson completion with guided feedback integration
	 * This method should be called when a user completes a lesson
	 */
	async handleLessonCompletion(
		courseId: number,
		completedLessons: any[],
		totalLessons: number
	): Promise<{
		canComplete: boolean;
		shouldTriggerFeedback: boolean;
		feedbackTrigger?: GuidedFeedbackTrigger;
		message?: string;
	}> {
		try {
			// First check if they can even complete the lesson (in case there's blocking feedback)
			const progressCheck = await this.checkCanCompleteLesson(courseId, completedLessons, totalLessons);
			
			if (!progressCheck.can_progress) {
				return {
					canComplete: false,
					shouldTriggerFeedback: false,
					message: progressCheck.message
				};
			}

			// Then check if completing this lesson would trigger new feedback
			const newCompletedCount = completedLessons.length + 1;
			const newProgress = this.calculateProgressPercentage(
				{ length: newCompletedCount } as any[], 
				totalLessons
			);
			
			const feedbackCheck = await this.checkFeedbackTrigger(courseId, newProgress);

			return {
				canComplete: true,
				shouldTriggerFeedback: feedbackCheck.should_trigger,
				feedbackTrigger: feedbackCheck.trigger
			};
		} catch (error) {
			console.error('Error handling lesson completion:', error);
			// Default to allowing completion if there's an error
			return {
				canComplete: true,
				shouldTriggerFeedback: false
			};
		}
	}

	// ========================
	// ADMIN ANALYTICS METHODS
	// ========================

	/**
	 * Get response analytics for course (admin)
	 */
	// Course page quotes
	async getCourseTextResponses(courseId: number): Promise<FeedbackTextResponse[]> {
		const response = await api.get(`/admin/courses/${courseId}/feedback/responses`);
		return response.data;
	}

	async setResponseFeatured(responseId: number, isFeatured: boolean): Promise<void> {
		await api.put(`/admin/feedback/responses/${responseId}/featured`, {
			is_featured: isFeatured,
		});
	}

	async setFeaturedHeading(courseId: number, heading: string): Promise<void> {
		await api.put(`/admin/courses/${courseId}/feedback/featured-heading`, { heading });
	}

	async getFeaturedFeedback(courseId: number): Promise<FeaturedFeedback> {
		const response = await api.get(`/courses/${courseId}/featured-feedback`);
		return response.data;
	}

	async getCourseResponseAnalytics(courseId: number): Promise<FeedbackAnalytics[]> {
		try {
			const response = await api.get(`/admin/courses/${courseId}/feedback/analytics`);
			return response.data;
		} catch (error) {
			console.error('Error getting course analytics:', error);
			throw error;
		}
	}
}

const guidedFeedbackService = new GuidedFeedbackService();
export default guidedFeedbackService;