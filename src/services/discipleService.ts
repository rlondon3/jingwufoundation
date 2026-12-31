import api from './api';

/** The disciples' page: one shared code opens it; the admin needs none */
export const DISCIPLES_PATH = '/disciples';

export type VideoKind = 'iframe' | 'file' | null;

/** A disciple's card on /lineage (the 6th generation) */
export interface Disciple {
	id: number;
	name: string;
	chinese_name: string | null;
	pinyin: string | null;
	focus: string;
	photo_url: string | null;
	bio: string | null;
	video_src: string | null;
	video_kind: VideoKind;
	display_order: number;
	/** rumen (入门弟子): a card on /lineage; jiming (记名弟子): a name under the cards */
	rank: 'rumen' | 'jiming';
	/** Admin only: the video address or embed code as it was entered */
	video_input?: string | null;
}

export interface DiscipleInput {
	name: string;
	chinese_name?: string | null;
	pinyin?: string | null;
	focus?: string | null;
	photo_url?: string | null;
	bio?: string | null;
	/** A YouTube, Vimeo or Bilibili address or embed code, or a Cloudinary video */
	video?: string | null;
}

export type DiscipleItemKind = 'note' | 'file' | 'video' | 'link';

/** Something shared on the disciples' page */
export interface DiscipleItem {
	id: number;
	kind: DiscipleItemKind;
	title: string;
	body: string | null;
	url: string | null;
	video_src: string | null;
	video_kind: VideoKind;
	file_name: string | null;
	created_at: string;
	updated_at: string;
}

export interface DiscipleItemInput {
	kind: DiscipleItemKind;
	title: string;
	body?: string | null;
	url?: string | null;
	file_name?: string | null;
}

export interface HubSyllabus {
	stage_key: string;
	title: string;
	subtitle: string | null;
	syllabus: string | null;
	updated_at: string;
}

export interface DisciplesHub {
	items: DiscipleItem[];
	syllabi: HubSyllabus[];
	admin: boolean;
	/** Admin only: the lineage cards, with what was entered for each video */
	disciples?: Disciple[];
	code_set_at?: string | null;
}

/** Kept on the device until the admin changes the code */
const TOKEN_KEY = 'disciples-access';
const savedToken = () => {
	try {
		return localStorage.getItem(TOKEN_KEY);
	} catch {
		return null;
	}
};
const saveToken = (token: string | null) => {
	try {
		if (token) localStorage.setItem(TOKEN_KEY, token);
		else localStorage.removeItem(TOKEN_KEY);
	} catch {
		/* private mode: they'll enter the code again next time */
	}
};

const discipleService = {
	async list(): Promise<Disciple[]> {
		return (await api.get('/disciples')).data;
	},

	/** The page with the saved code (or as the admin); null when a code is needed */
	async openSaved(): Promise<DisciplesHub | null> {
		try {
			return (await api.post('/disciples/hub', { token: savedToken() })).data;
		} catch (err) {
			if ((err as { response?: { status?: number } })?.response?.status === 403) {
				saveToken(null);
				return null;
			}
			throw err;
		}
	},

	async unlock(code: string): Promise<DisciplesHub> {
		const { token } = (await api.post('/disciples/unlock', { code })).data as { token: string };
		saveToken(token);
		return (await api.post('/disciples/hub', { token })).data;
	},

	// ---- Admin ----
	async create(d: DiscipleInput): Promise<Disciple> {
		return (await api.post('/admin/disciples', d)).data;
	},
	async update(id: number, d: DiscipleInput): Promise<Disciple> {
		return (await api.put(`/admin/disciples/${id}`, d)).data;
	},
	async remove(id: number): Promise<void> {
		await api.delete(`/admin/disciples/${id}`);
	},
	async reorder(ids: number[]): Promise<Disciple[]> {
		return (await api.put('/admin/disciples/order', { ids })).data;
	},
	async createItem(i: DiscipleItemInput): Promise<DiscipleItem> {
		return (await api.post('/admin/disciple-items', i)).data;
	},
	async updateItem(id: number, i: DiscipleItemInput): Promise<DiscipleItem> {
		return (await api.put(`/admin/disciple-items/${id}`, i)).data;
	},
	async removeItem(id: number): Promise<void> {
		await api.delete(`/admin/disciple-items/${id}`);
	},
	async setCode(code: string): Promise<{ code_set_at: string }> {
		return (await api.put('/admin/disciples-code', { code })).data;
	},
};

export default discipleService;
