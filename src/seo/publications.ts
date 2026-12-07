/**
 * Readable addresses and search titles for publications. A book listed here
 * lives at /publications/<slug> (its numbered address redirects there) and
 * gets this title in search results: the name readers know, then a plain
 * description for those who only know the subject. Books not listed keep
 * /publications/<id> and their shop title.
 */
const PUBLICATIONS: Record<number, { slug: string; title: string }> = {
	5: {
		slug: 'neigong-manual',
		title: 'The Neigong Manual: Seated Neigong for Internal Body Development',
	},
	35: {
		slug: 'jing-wu-internal-canon',
		title:
			'The Jīng Wǔ Internal Canon: Xing, Jin, Qi, Yi and Shen in Internal Martial Arts',
	},
	36: {
		slug: 'hua-li-jing',
		title: '化力经 Huà Lì Jīng: A Canon of Internal Martial Arts Strategy',
	},
	37: {
		slug: 'jing-wu-method',
		title: 'The Jing Wu Method: A Three-Stage Method for Learning Martial Arts',
	},
};

export const publicationPath = (id: number | string) =>
	`/publications/${PUBLICATIONS[Number(id)]?.slug ?? id}`;

export const publicationSearchTitle = (
	id: number | string,
): string | undefined => PUBLICATIONS[Number(id)]?.title;

/** The publication id for a /publications/:param segment (slug or number). */
export const publicationIdFromParam = (param: string): number | null => {
	if (/^\d+$/.test(param)) return Number(param);
	const entry = Object.entries(PUBLICATIONS).find(([, p]) => p.slug === param);
	return entry ? Number(entry[0]) : null;
};
