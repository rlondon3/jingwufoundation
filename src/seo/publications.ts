/**
 * Readable addresses and search titles for publications. A book listed here
 * lives at /publications/<slug> (its numbered address redirects there) and
 * gets this title in search results: the name readers know, then a plain
 * description for those who only know the subject. Books not listed keep
 * /publications/<id> and their shop title.
 */
interface Companion {
	label: string;
	path: string;
}

const PUBLICATIONS: Record<
	number,
	{
		slug: string;
		title: string;
		companion?: Companion;
		/** Search description, when the book's own opening sentence is over 160 characters */
		description?: string;
	}
> = {
	5: {
		slug: 'neigong-manual',
		title: 'The Neigong Manual: Seated Neigong for Internal Body Development',
		// The manual is written as the course's companion text
		companion: { label: 'Energetic Seated Meditation course', path: '/courses/energetic-seated-meditation' },
		description:
			'The companion manual to the Energetic Meditation Course: the foundational internal body development that makes authentic energetic work possible.',
	},
	35: {
		slug: 'jing-wu-internal-canon',
		title:
			'The Jīng Wǔ Internal Canon (Vol. 1): Xing, Jin, Qi, Yi and Shen in Internal Martial Arts',
		description:
			'A manual that defines each stage of the classical chain of development, from Xíng (形) to Shén (神), not by what it adds but by what it removes.',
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

/** A course or page the book goes with, linked wherever the book is listed */
export const publicationCompanion = (id: number | string): Companion | undefined =>
	PUBLICATIONS[Number(id)]?.companion;

/** All publications are sold as PDFs, emailed after purchase */
export const PUBLICATION_FORMAT = 'PDF';

export const publicationDescription = (id: number | string): string | undefined =>
	PUBLICATIONS[Number(id)]?.description;

export const publicationSearchTitle = (
	id: number | string,
): string | undefined => PUBLICATIONS[Number(id)]?.title;

/** The publication id for a /publications/:param segment (slug or number). */
export const publicationIdFromParam = (param: string): number | null => {
	if (/^\d+$/.test(param)) return Number(param);
	const entry = Object.entries(PUBLICATIONS).find(([, p]) => p.slug === param);
	return entry ? Number(entry[0]) : null;
};
