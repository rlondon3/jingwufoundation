export interface User {
	id: string;
	name: string;
	email: string;
	role: 'student' | 'instructor' | 'admin';
	avatar?: string;
	belt: string;
	progress: number;
}

export interface ApiCourse {
	id: number;
	title: string;
	description: string;
	category: string;
	thumbnail_url: string;
	instructor_name: string;
	skill_level: string;
	language: string;
	estimated_hours: number;
	regular_price: number;
	prerequisites: string;
	learning_objectives: string;
	is_published: boolean;
	is_series: boolean;
	coming_soon?: boolean;
	/** When a Coming soon course is expected out ("YYYY-MM-DD") */
	release_date?: string | null;
	/** CSS object-position, "X% Y%": the part of the thumbnail kept in view */
	thumbnail_focus?: string;
	/** Admin only: discount code emailed to course-page newsletter sign-ups */
	launch_code?: string | null;
	/** Public: whether the course has a launch code */
	has_launch_code?: boolean;
	created_at: string;
	updated_at: string;
	features: CourseFeature[];
	modules: ApiModule[];
	module_count?: number;
}

export interface CourseFeature {
	id: number;
	name: string;
	description: string;
}

// Selected feature for sending to API
export interface SelectedFeature {
	id: number;
	name: string;
}

// Frontend Course representation (for UI compatibility)
export interface Course {
	id: string;
	title: string;
	description: string;
	thumbnail: string;
	instructor: string;
	instructorAvatar?: string;
	duration: string;
	totalLessons: number;
	completedLessons: number;
	modules: Module[];
	skillLevel: 'beginner' | 'intermediate' | 'advanced' | 'all';
	prerequisites: string[];
	learningObjectives: string[];
	estimatedHours: number;
	category: string;
	language: string;
	lastUpdated: string;
	rating: number;
	enrolledStudents: number;
	enrollmentData?: any[]; // Array of enrolled student data
	isPublished?: boolean; // Added field to match backend's is_published
	isSeries?: boolean; // Added field to match backend's is_series
	/** A Series being taught now */
	isCurrent?: boolean;
	/** Course editor only: "Start from a playlist", done after the Series is saved */
	fromPlaylistId?: number | null;
	/** Unpublished but listed as "Coming soon" (not purchasable) */
	comingSoon?: boolean;
	/** Monthly Series Pass: modules open so far (the course is only partly open) */
	membershipModules?: number | null;
	/** Guided feedback that blocks progress, reached and not given yet: its trigger percentage */
	feedbackRequired?: number | null;
	/** When a Coming soon course is expected out ("YYYY-MM-DD"), shown instead of "Coming soon" */
	releaseDate?: string | null;
	/** CSS object-position, "X% Y%": the part of the thumbnail kept in view */
	thumbnailFocus?: string;
	/** Admin only: discount code emailed to course-page newsletter sign-ups */
	launchCode?: string;
	/** Whether the course has a launch code */
	hasLaunchCode?: boolean;
	has_guided_feedback?: boolean; // Added field for guided feedback indicator
	pricing: {
		regular: number;
		currency: string;
		features: SelectedFeature[];
	};
}

export interface ApiModule {
	id: number;
	course_id: number;
	title: string;
	description: string;
	order_sequence: number;
	created_at: string;
	updated_at: string;
	lessons: ApiLesson[];
}

export interface ApiLesson {
	id: number;
	title: string;
	lesson_type: 'video' | 'article' | 'quiz';
	duration_minutes: number;
	order_sequence: number;
	is_required: boolean;
	content_url?: string;
	content_text?: string;
}

export interface Module {
	id: string;
	title: string;
	description: string;
	lessons: Lesson[];
	/** Monthly Series Pass: not released to this member yet */
	locked?: boolean;
}

export interface Question {
	id: string;
	text: string;
	options: string[];
	correctAnswer: number;
	explanation: string;
}

export interface Lesson {
	id: string;
	title: string;
	type: 'video' | 'article' | 'quiz';
	duration: string;
	completed: boolean;
	order_sequence?: number; // Add order sequence from backend
	/** Monthly Series Pass: its module isn't released yet (no content sent) */
	locked?: boolean;
	/** One of a Series' free videos: plays for every signed-in member */
	free?: boolean;
	/** Scheduled: closed to students until then (sent while locked) */
	opensAt?: string | null;
	/** Monthly Pass: came out after they switched away from this Series */
	afterSwitch?: boolean;
	/** Waiting for the course feedback the student has to give first */
	feedbackRequired?: boolean;
	/** Admins: when it opens to students (null = open now) */
	publishAt?: string | null;
	/** When it came out: its publish date, or when it was added */
	releasedAt?: string | null;
	content: {
		videoUrl?: string;
		/** Admins: a play link when the video exists only as its private copy */
		playUrl?: string;
		description?: string;
		text?: string;
		questions?: Question[];
	};
}

export interface CourseProgress {
	course_title: string;
	total_lessons: number;
	completed_lessons: number;
	progress_percentage: number;
}
