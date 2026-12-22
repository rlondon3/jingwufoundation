import api from './api';
import type { StageKey } from './curriculumService';

/**
 * Admin > Syllabus: syllabi as their own documents, each linked to any number
 * of classes (shown at /classes/:id/syllabus) and curriculum stages. One
 * linked to a focus track is for disciples only (opened with the access
 * code), so the server refuses linking it anywhere public as well.
 */

export interface SyllabusClassLink {
	id: number;
	class_name: string;
	is_published: boolean;
}

export interface SyllabusStageLink {
	stage_key: StageKey;
	title: string;
	is_protected: boolean;
}

export interface SyllabusSummary {
	id: number;
	title: string;
	created_at: string;
	updated_at: string;
	classes: SyllabusClassLink[];
	stages: SyllabusStageLink[];
}

export interface Syllabus extends SyllabusSummary {
	/** Cleaned HTML */
	content: string | null;
}

/** A class or stage that can be linked, with the syllabus it links to now */
export interface ClassTarget extends SyllabusClassLink {
	syllabus_id: number | null;
	syllabus_title: string | null;
}
export interface StageTarget extends SyllabusStageLink {
	syllabus_id: number | null;
	syllabus_title: string | null;
}

export interface SyllabusFields {
	title?: string;
	content?: string | null;
	class_ids?: number[];
	stage_keys?: StageKey[];
}

export const ADMIN_SYLLABI_PATH = '/app/admin/syllabi';
/** Open one syllabus in the editor */
export const adminSyllabusPath = (id: number) => `${ADMIN_SYLLABI_PATH}?edit=${id}`;

export const syllabusError = (error: unknown, fallback: string) =>
	(error as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;

const syllabusService = {
	async list(): Promise<{ syllabi: SyllabusSummary[]; classes: ClassTarget[]; stages: StageTarget[] }> {
		return (await api.get('/admin/syllabi')).data;
	},
	async get(id: number): Promise<Syllabus> {
		return (await api.get(`/admin/syllabi/${id}`)).data;
	},
	async create(fields: SyllabusFields & { title: string }): Promise<Syllabus> {
		return (await api.post('/admin/syllabi', fields)).data;
	},
	async update(id: number, fields: SyllabusFields): Promise<Syllabus> {
		return (await api.put(`/admin/syllabi/${id}`, fields)).data;
	},
	async remove(id: number): Promise<void> {
		await api.delete(`/admin/syllabi/${id}`);
	},
};

export default syllabusService;
