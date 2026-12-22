import api from './api';

/**
 * The curriculum page (/curriculum): a fixed diagram of stages. The text and
 * syllabus link of each are set in the admin dashboard. The two focus tracks
 * are protected: their syllabus opens with a code the admin sets.
 */
export type StageKey =
	| 'basics'
	| 'neigong_1'
	| 'taijiquan'
	| 'xingyiquan'
	| 'focus_neigong'
	| 'focus_song_xingyiquan';

export interface CurriculumStage {
	stage_key: StageKey;
	title: string;
	subtitle: string | null;
	/** Cleaned HTML */
	description: string | null;
	link_url: string | null;
	link_label: string | null;
	is_protected: boolean;
	has_syllabus: boolean;
	has_code: boolean;
	display_order: number;
}

export interface AdminCurriculumStage extends CurriculumStage {
	protected_syllabus: string | null;
	code_set_at: string | null;
	updated_at: string;
}

export interface ProtectedSyllabus {
	stage_key: StageKey;
	title: string;
	subtitle: string | null;
	syllabus: string | null;
	updated_at: string;
}

export const CURRICULUM_PATH = '/curriculum';
export const protectedStagePath = (key: StageKey) => `${CURRICULUM_PATH}/${key.replace(/_/g, '-')}`;
export const stageKeyFromSlug = (slug: string) => slug.replace(/-/g, '_') as StageKey;

/** Kept on the device until the admin changes the code */
const tokenKey = (key: StageKey) => `curriculum-access:${key}`;
export const savedAccess = (key: StageKey) => {
	try {
		return localStorage.getItem(tokenKey(key));
	} catch {
		return null;
	}
};
const saveAccess = (key: StageKey, token: string | null) => {
	try {
		if (token) localStorage.setItem(tokenKey(key), token);
		else localStorage.removeItem(tokenKey(key));
	} catch {
		/* private mode: they'll enter the code again next time */
	}
};

export const curriculumError = (error: unknown, fallback: string) =>
	(error as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

/** True when the server says today's tries for the access code are used up */
export const codeLocked = (error: unknown) =>
	!!(error as { response?: { data?: { locked?: boolean } } })?.response?.data?.locked;

const curriculumService = {
	async stages(): Promise<CurriculumStage[]> {
		return (await api.get('/curriculum')).data;
	},

	/** The protected syllabus with the saved token; null if a code is needed */
	async openSaved(key: StageKey): Promise<ProtectedSyllabus | null> {
		const token = savedAccess(key);
		if (!token) return null;
		try {
			return (await api.post(`/curriculum/${key}/syllabus`, { token })).data;
		} catch (error) {
			if ((error as { response?: { status?: number } })?.response?.status === 403) {
				saveAccess(key, null);
				return null;
			}
			throw error;
		}
	},

	/** Wrong access codes allowed per IP per day: how many are left today */
	async attempts(): Promise<{ tries_left: number; locked: boolean }> {
		return (await api.get('/curriculum/attempts')).data;
	},

	/** Check the code, remember access on this device, return the syllabus */
	async unlock(key: StageKey, code: string): Promise<ProtectedSyllabus> {
		const { token } = (await api.post(`/curriculum/${key}/unlock`, { code })).data;
		saveAccess(key, token);
		return (await api.post(`/curriculum/${key}/syllabus`, { token })).data;
	},

	async adminStages(): Promise<AdminCurriculumStage[]> {
		return (await api.get('/admin/curriculum')).data;
	},

	async save(
		key: StageKey,
		fields: Partial<Pick<AdminCurriculumStage, 'title' | 'subtitle' | 'description' | 'link_url' | 'link_label' | 'protected_syllabus'>>
	): Promise<AdminCurriculumStage> {
		return (await api.put(`/admin/curriculum/${key}`, fields)).data;
	},

	async setCode(key: StageKey, code: string): Promise<{ code_set_at: string }> {
		return (await api.put(`/admin/curriculum/${key}/code`, { code })).data;
	},
};

export default curriculumService;
