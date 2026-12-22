/**
 * Per-route metadata. The Node server (server/index.ts) renders these into the
 * initial HTML; <Seo> renders the same objects through React Helmet, so both
 * always agree.
 */
import {
	DEFAULT_IMAGE,
	FOUNDER_ID,
	ORG_DESCRIPTION,
	ORG_ID,
	SITE_NAME,
	SITE_URL,
	WEBSITE_ID,
	type JsonLd,
} from './site';
import { htmlToText } from './content';
import { publicationDescription, publicationPath, publicationSearchTitle } from './publications';
import { coursePath } from './courses';
import { CHEN_LINEAGE_PATH, SONG_CHAIN } from '../content/songLineage';
import { RAPHAEL_RECORD } from '../content/raphaelSmith';
import {
	isUploadedVideo,
	mediaCategoryLabel,
	mediaVideoPath,
	videoThumbnail,
	videoWatchUrl,
} from '../content/media';
import { classDocumentPath, type ClassDocumentDef } from '../utils/classDocuments';

export interface SeoData {
	title: string;
	description: string;
	/** Absolute canonical URL. Omitted for pages that must not be indexed. */
	canonical?: string;
	robots: 'index' | 'noindex';
	ogType: 'website' | 'article' | 'book' | 'product' | 'profile' | 'video.other';
	image: string;
	imageAlt?: string;
	keywords?: string;
	/** Extra <meta> tags, e.g. geo.* or article:*, keyed by name/property. */
	extraMeta?: { key: 'name' | 'property'; name: string; content: string }[];
	/** Page-specific structured data (site-wide data is in site.ts). */
	jsonLd: JsonLd[];
}

export const ROBOTS_INDEX =
	'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
export const ROBOTS_NOINDEX = 'noindex, nofollow';

const url = (path: string) => (path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`);

/**
 * Fit text into a meta description (~160 characters) as complete
 * sentences: as many whole sentences as fit. Only if even the first
 * sentence is too long is it cut at a word, with "…" (never ended early
 * with a full stop, which could change what it says).
 */
export const clip = (text: string, max = 160): string => {
	const clean = text.replace(/\s+/g, ' ').trim();
	if (clean.length <= max) return clean;

	const sentences = clean.match(/[^.!?]+[.!?]+["')\]]*(?=\s|$)/g) ?? [];
	let whole = '';
	for (const sentence of sentences) {
		const next = `${whole} ${sentence.trim()}`.trim();
		if (next.length > max) break;
		whole = next;
	}
	if (whole.length >= 40) return whole;

	const head = clean.slice(0, max - 1);
	const lastSpace = head.lastIndexOf(' ');
	return `${(lastSpace > 80 ? head.slice(0, lastSpace) : head).replace(/[,;:.\s]+$/, '')}…`;
};

/** Search engines cut titles past about 70 characters (Bing flags them). Over that,
 * the ending "| Jing Wu Foundation" becomes "| Jing Wu Pai", and if it still
 * doesn't fit, the page's own title stands alone. */
export const TITLE_MAX = 70;
export const fitTitle = (title: string): string => {
	if (title.length <= TITLE_MAX) return title;
	const suffix = ` | ${SITE_NAME}`;
	if (!title.endsWith(suffix)) return title;
	const own = title.slice(0, -suffix.length);
	const short = `${own} | Jing Wu Pai`;
	return short.length <= TITLE_MAX ? short : own;
};

const withSiteName = (title: string) =>
	fitTitle(/jing\s?wu\s+foundation/i.test(title) ? title : `${title} | ${SITE_NAME}`);

const breadcrumbs = (trail: { name: string; path: string }[]): JsonLd => ({
	'@context': 'https://schema.org',
	'@type': 'BreadcrumbList',
	itemListElement: trail.map((crumb, i) => ({
		'@type': 'ListItem',
		position: i + 1,
		name: crumb.name,
		item: url(crumb.path),
	})),
});

const webPage = (
	type: string,
	path: string,
	name: string,
	description: string,
	extra: JsonLd = {}
): JsonLd => ({
	'@context': 'https://schema.org',
	'@type': type,
	'@id': `${url(path)}#webpage`,
	url: url(path),
	name,
	description,
	isPartOf: { '@id': WEBSITE_ID },
	about: { '@id': ORG_ID },
	inLanguage: 'en',
	...extra,
});

const page = (
	path: string,
	data: Omit<SeoData, 'canonical' | 'robots' | 'ogType' | 'image'> &
		Partial<Pick<SeoData, 'ogType' | 'image'>>
): SeoData => ({
	ogType: 'website',
	image: DEFAULT_IMAGE,
	...data,
	title: fitTitle(data.title),
	canonical: url(path),
	robots: 'index',
});

// ---------------------------------------------------------------------------
// Static public routes
// ---------------------------------------------------------------------------

const HOME_TITLE = 'Jing Wu Foundation | Chinese Internal Martial Arts Education & Research';

const CLASSES_TITLE = 'Classes in Shasta Lake & Sacramento, CA and Online | Jing Wu Pai';
const CLASSES_DESCRIPTION =
	'Song-style Xingyiquan and Chen-style Taijiquan Practical Method classes in Shasta Lake and Sacramento, CA, plus online courses. Call first: (916) 707-4373.';

const ABOUT_TITLE = 'About the Jing Wu Foundation (京武派) | Mission & Leadership';
const ABOUT_DESCRIPTION =
	'The Jing Wu Foundation (Jing Wu Pai, 京武派) is a nonprofit led by Raphael Smith that preserves, researches and teaches Chinese internal martial arts.';

const LINEAGE_TITLE = 'Song Style Xingyiquan Lineage | Li Yujie Line | Jing Wu Pai';
const LINEAGE_DESCRIPTION =
	'The Song style Xingyiquan lineage of Jing Wu Pai: Song Shirong to Li Yujie of Beijing to Raphael Smith, fifth generation, teaching in Shasta Lake, California.';

const CHEN_LINEAGE_TITLE = 'Chen Style Taijiquan Practical Method Lineage | Jing Wu Foundation';
const CHEN_LINEAGE_DESCRIPTION =
	'The Jing Wu Foundation teaches Chen style Taijiquan Practical Method in the line of Fan Dechen, who has instructed Jeong Won-il for decades.';


const LI_YUJIE_PATH = '/lineage/li-yujie';
const LI_YUJIE_TITLE = 'Master Li Yujie (李雨洁), Song-style Xingyiquan Inheritor | Jing Wu Foundation';
const LI_YUJIE_DESCRIPTION =
	'Master Li Yujie (李雨洁), fourth-generation inheritor of Song-style Xingyiquan and fifth of Baguazhang: her training, competition, teaching and lineage.';
export const LI_YUJIE_IMAGE =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753329439/liyujie_ldckn4.jpg';

const ELEARNING_TITLE = 'Jing Wu Pai E-Learning | Online Internal Martial Arts Training';
const ELEARNING_DESCRIPTION =
	'Train Xingyiquan, Taijiquan and Neigong online with Jing Wu Pai. Start with a free account, or open every course, Series and ebook with the Series Pass.';

const WORKSHOPS_TITLE = 'Workshops & Private Lessons | Jing Wu Foundation';
const WORKSHOPS_DESCRIPTION =
	'Book workshops and private lessons in traditional Chinese internal martial arts with Jing Wu Foundation instructors.';

const SHOP_TITLE = 'Publications & Training Manuals | Jing Wu Foundation';
const SHOP_DESCRIPTION =
	'Books by Raphael Smith: The Jing Wu Method, The Jīng Wǔ Internal Canon (Vol. 1), The Classic of Dissolving Force (Vol. 2) and The Neigong Manual.';

const BLOG_TITLE = 'Research & Articles on Chinese Internal Martial Arts | Jing Wu Foundation';
const BLOG_DESCRIPTION =
	'Technical articles and research from the Jing Wu Foundation on Xingyiquan, Taijiquan, Neigong, classical texts, internal force and martial arts pedagogy.';

const MEDIA_TITLE = 'Talks, Demonstrations & Teaching Videos | Jing Wu Foundation';
const MEDIA_DESCRIPTION =
	'Videos from the Jing Wu Foundation: talks on the internal arts, Song style Xingyiquan and Chen style Taijiquan demonstrations, and teaching moments.';

const LI_YUJIE_ID = `${SITE_URL}/lineage/li-yujie#person`;

export const SONG_SHIRONG_PATH = '/lineage/song-shirong';
const SONG_SHIRONG_TITLE = 'Song Shirong (宋世荣), Founder of Song-style Xingyiquan | Jing Wu Foundation';
const SONG_SHIRONG_DESCRIPTION =
	'Song Shirong (宋世荣, 1849–1927), founder of Song-style Xingyiquan: his famed softness, his internal training and the Four Classics of Internal Training.';
export const SONG_SHIRONG_IMAGE =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753329436/songshirong_pyl41q.jpg';
const SONG_SHIRONG_ID = `${SITE_URL}${SONG_SHIRONG_PATH}#person`;

const RAPHAEL_PATH = '/lineage/raphael-smith';
const RAPHAEL_TITLE = 'Raphael Smith (史乐飞) | Song Style Xingyiquan Lineage Holder';
const RAPHAEL_DESCRIPTION =
	'Raphael "Ralph" Smith (史乐飞) is a fifth-generation lineage holder of Song style Xingyiquan (宋氏形意拳) who teaches in Shasta Lake, California.';
const RAPHAEL_IMAGE =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240661/raphael_sjmirm.jpg';

const founderPerson = (): JsonLd => ({
	'@context': 'https://schema.org',
	'@type': 'Person',
	'@id': FOUNDER_ID,
	name: 'Raphael Smith',
	alternateName: ['Raphael "Ralph" Smith', 'Ralph Smith', '史乐飞', 'Shi Lefei', 'Shǐ Lèfēi'],
	// His role in the nonprofit; the lineage is in description and hasCredential
	jobTitle: 'Founder and Director',
	description:
		'Fifth-generation lineage holder of Song style Xingyiquan (宋氏形意拳) in direct transmission from Song Shirong (宋世荣). Disciple of Li Yujie (李雨洁). Founder and director of the Jing Wu Foundation.',
	image: RAPHAEL_IMAGE,
	worksFor: { '@id': ORG_ID },
	affiliation: { '@id': ORG_ID },
	knowsAbout: [
		'Song style Xingyiquan',
		'宋氏形意拳',
		'Xingyiquan',
		'Chen Style Taijiquan Practical Method',
		'Neigong',
		'Chinese internal martial arts',
	],
	hasCredential: [
		'5th Duan, Chinese Wushu Association',
		'Fifth-generation lineage holder of Song style Xingyiquan (宋氏形意拳)',
		'Third disciple of Li Yujie (李雨洁), accepted 2011',
		'Permission to accept disciples (开门收徒), 2019',
	].map((name) => ({ '@type': 'EducationalOccupationalCredential', name })),
	homeLocation: {
		'@type': 'Place',
		address: { '@type': 'PostalAddress', addressLocality: 'Shasta Lake', addressRegion: 'CA', addressCountry: 'US' },
	},
	url: `${SITE_URL}${RAPHAEL_PATH}`,
	// Interviews and write-ups about him on other sites (the profile's Interviews and Podcasts)
	subjectOf: (RAPHAEL_RECORD.find((r) => r.id === 'interviews')?.entries ?? []).flatMap((e) =>
		(e.links ?? []).map((l) => ({
			'@type': 'CreativeWork',
			name: `${e.text.split(':')[0]} (${l.label})`,
			url: l.href,
			...(e.year ? { datePublished: e.year } : {}),
		}))
	),
});

export const STATIC_ROUTES: Record<string, SeoData> = {
	'/': page('/', {
		title: HOME_TITLE,
		description: ORG_DESCRIPTION,
		keywords:
			'Jing Wu Pai, 京武派, Jing Wu Foundation, Chinese internal martial arts, Song-style Xingyiquan, Taijiquan, Neigong, martial arts preservation, martial arts research, nonprofit',
		jsonLd: [webPage('WebPage', '/', HOME_TITLE, ORG_DESCRIPTION)],
	}),
	'/about': page('/about', {
		title: ABOUT_TITLE,
		description: ABOUT_DESCRIPTION,
		jsonLd: [
			webPage('AboutPage', '/about', ABOUT_TITLE, ABOUT_DESCRIPTION, {
				mainEntity: { '@id': ORG_ID },
			}),
			founderPerson(),
			{
				'@context': 'https://schema.org',
				'@type': 'Person',
				'@id': `${SITE_URL}/about#chang-linglin`,
				name: 'Chang Linglin',
				jobTitle: 'CFO and Chinese Culture Director',
				worksFor: { '@id': ORG_ID },
			},
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'About', path: '/about' },
			]),
		],
	}),
	'/lineage': page('/lineage', {
		title: LINEAGE_TITLE,
		description: LINEAGE_DESCRIPTION,
		jsonLd: [
			webPage('WebPage', '/lineage', LINEAGE_TITLE, LINEAGE_DESCRIPTION, { about: { '@id': FOUNDER_ID } }),
			{
				'@context': 'https://schema.org',
				'@type': 'ItemList',
				name: 'Song style Xingyiquan (宋氏形意拳) line of transmission',
				itemListOrder: 'https://schema.org/ItemListOrderAscending',
				itemListElement: SONG_CHAIN.map((p, i) => ({
					'@type': 'ListItem',
					position: i + 1,
					item: {
						'@type': 'Person',
						name: p.en.replace(' "Ralph"', ''),
						alternateName: [p.zh, p.py],
						description: `Song style Xingyiquan, ${p.generation.toLowerCase()}`,
						...(p.path ? { url: url(p.path) } : {}),
					},
				})),
			},
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Lineage', path: '/lineage' },
			]),
		],
	}),
	[CHEN_LINEAGE_PATH]: page(CHEN_LINEAGE_PATH, {
		title: CHEN_LINEAGE_TITLE,
		description: CHEN_LINEAGE_DESCRIPTION,
		jsonLd: [
			webPage('WebPage', CHEN_LINEAGE_PATH, CHEN_LINEAGE_TITLE, CHEN_LINEAGE_DESCRIPTION),
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Lineage', path: '/lineage' },
				{ name: 'Chen Style Taijiquan Practical Method', path: CHEN_LINEAGE_PATH },
			]),
		],
	}),
	[SONG_SHIRONG_PATH]: page(SONG_SHIRONG_PATH, {
		title: SONG_SHIRONG_TITLE,
		description: SONG_SHIRONG_DESCRIPTION,
		ogType: 'profile',
		image: SONG_SHIRONG_IMAGE,
		imageAlt: 'Song Shirong (宋世荣)',
		keywords:
			'Song Shirong, 宋世荣, Song-style Xingyiquan, 宋氏形意拳, Xingyiquan, Li Luoneng, 李洛能, Neigong Sijing, 内功四经, Four Classics of Internal Training, Sun Lutang, Quanyi Shuzhen, Jing Wu Pai, 京武派',
		jsonLd: [
			webPage('ProfilePage', SONG_SHIRONG_PATH, SONG_SHIRONG_TITLE, SONG_SHIRONG_DESCRIPTION, {
				mainEntity: { '@id': SONG_SHIRONG_ID },
			}),
			{
				'@context': 'https://schema.org',
				'@type': 'Person',
				'@id': SONG_SHIRONG_ID,
				name: 'Song Shirong',
				alternateName: ['宋世荣', 'Sòng Shìróng'],
				birthDate: '1849',
				deathDate: '1927',
				nationality: { '@type': 'Country', name: 'China' },
				image: SONG_SHIRONG_IMAGE,
				url: `${SITE_URL}${SONG_SHIRONG_PATH}`,
				description:
					'Master of Xingyiquan, disciple of Li Luoneng and founding figure of Song-style Xingyiquan, known for his softness and his integration of the Four Classics of Internal Training.',
				jobTitle: 'Xingyiquan master',
				knowsAbout: [
					'Xingyiquan',
					'Song-style Xingyiquan',
					'Neigong',
					'Four Classics of Internal Training (内功四经)',
				],
			},
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Lineage', path: '/lineage' },
				{ name: 'Song Shirong', path: SONG_SHIRONG_PATH },
			]),
		],
	}),
	[LI_YUJIE_PATH]: page(LI_YUJIE_PATH, {
		title: LI_YUJIE_TITLE,
		description: LI_YUJIE_DESCRIPTION,
		ogType: 'profile',
		image: LI_YUJIE_IMAGE,
		imageAlt: 'Master Li Yujie (李雨洁)',
		keywords:
			'Li Yujie, 李雨洁, Li Yanhua, 李彦华, Song-style Xingyiquan, 宋氏形意拳, Baguazhang, Xu Fanzeng, Beijing Xingyiquan Research Association, Jing Wu Pai, 京武派',
		jsonLd: [
			webPage('ProfilePage', LI_YUJIE_PATH, LI_YUJIE_TITLE, LI_YUJIE_DESCRIPTION, {
				mainEntity: { '@id': LI_YUJIE_ID },
			}),
			{
				'@context': 'https://schema.org',
				'@type': 'Person',
				'@id': LI_YUJIE_ID,
				name: 'Li Yujie',
				alternateName: ['李雨洁', 'Li Yanhua', '李彦华', 'Master Li Yujie'],
				gender: 'Female',
				birthDate: '1973-07',
				birthPlace: { '@type': 'Place', name: 'Handan, Hebei, China' },
				nationality: { '@type': 'Country', name: 'China' },
				image: LI_YUJIE_IMAGE,
				url: `${SITE_URL}${LI_YUJIE_PATH}`,
				description: LI_YUJIE_DESCRIPTION,
				jobTitle: 'Martial arts master and educator',
				knowsAbout: [
					'Song-style Xingyiquan',
					'Baguazhang',
					'Chuojiao Fanziquan',
					'Chen-style Taijiquan',
					'Traditional Chinese martial arts',
				],
				hasCredential: [
					'Sixth Duan, Chinese Wushu',
					'National First-Class Wushu Referee',
					'Intangible Cultural Heritage Inheritor of Song-style Xingyiquan, Beijing Daxing District',
				].map((name) => ({ '@type': 'EducationalOccupationalCredential', name })),
				memberOf: [
					{ '@type': 'Organization', name: 'Chinese Wushu Association' },
					{ '@type': 'Organization', name: 'Beijing Xingyiquan Research Association' },
				],
				sameAs: ['https://baike.baidu.com/item/李雨洁/16443062'],
			},
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Lineage', path: '/lineage' },
				{ name: 'Master Li Yujie', path: LI_YUJIE_PATH },
			]),
		],
	}),
	[RAPHAEL_PATH]: page(RAPHAEL_PATH, {
		title: RAPHAEL_TITLE,
		description: RAPHAEL_DESCRIPTION,
		ogType: 'profile',
		image: RAPHAEL_IMAGE,
		imageAlt: 'Raphael "Ralph" Smith (史乐飞)',
		keywords:
			'Raphael Smith, Ralph Smith, 史乐飞, Song style Xingyiquan, 宋氏形意拳, Song Shirong, 宋世荣, Li Yujie, 李雨洁, Shasta Lake, Chen-style Taijiquan Practical Method, Jing Wu Pai, 京武派',
		jsonLd: [
			webPage('ProfilePage', RAPHAEL_PATH, RAPHAEL_TITLE, RAPHAEL_DESCRIPTION, {
				mainEntity: { '@id': FOUNDER_ID },
			}),
			founderPerson(),
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Lineage', path: '/lineage' },
				{ name: 'Raphael Smith', path: RAPHAEL_PATH },
			]),
		],
	}),
	'/classes': page('/classes', {
		title: CLASSES_TITLE,
		description: CLASSES_DESCRIPTION,
		keywords:
			'internal martial arts classes, xingyiquan, taijiquan, chen style practical method, Shasta Lake CA, Sacramento CA, online martial arts courses',
		extraMeta: [
			{ key: 'name', name: 'geo.region', content: 'US-CA' },
			{ key: 'name', name: 'geo.placename', content: 'Shasta Lake, California' },
		],
		jsonLd: [
			webPage('WebPage', '/classes', CLASSES_TITLE, CLASSES_DESCRIPTION),
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Classes', path: '/classes' },
			]),
		],
	}),
	'/elearning': page('/elearning', {
		title: ELEARNING_TITLE,
		description: ELEARNING_DESCRIPTION,
		keywords:
			'online martial arts training, online Xingyiquan, online Taijiquan, Neigong course, internal martial arts membership, Jing Wu Pai',
		jsonLd: [
			webPage('WebPage', '/elearning', ELEARNING_TITLE, ELEARNING_DESCRIPTION),
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'E-Learning', path: '/elearning' },
			]),
		],
	}),
	'/workshops': page('/workshops', {
		title: WORKSHOPS_TITLE,
		description: WORKSHOPS_DESCRIPTION,
		jsonLd: [
			webPage('WebPage', '/workshops', WORKSHOPS_TITLE, WORKSHOPS_DESCRIPTION),
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Workshops', path: '/workshops' },
			]),
		],
	}),
	'/publications': page('/publications', {
		title: SHOP_TITLE,
		description: SHOP_DESCRIPTION,
		jsonLd: [
			webPage('CollectionPage', '/publications', SHOP_TITLE, SHOP_DESCRIPTION),
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Publications', path: '/publications' },
			]),
		],
	}),
	'/media': page('/media', {
		title: MEDIA_TITLE,
		description: MEDIA_DESCRIPTION,
		jsonLd: [
			webPage('CollectionPage', '/media', MEDIA_TITLE, MEDIA_DESCRIPTION),
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Media', path: '/media' },
			]),
		],
	}),
	'/articles': page('/articles', {
		title: BLOG_TITLE,
		description: BLOG_DESCRIPTION,
		jsonLd: [
			{
				'@context': 'https://schema.org',
				'@type': 'Blog',
				'@id': `${SITE_URL}/articles#blog`,
				url: `${SITE_URL}/articles`,
				name: 'Jing Wu Foundation Research & Articles',
				description: BLOG_DESCRIPTION,
				publisher: { '@id': ORG_ID },
				isPartOf: { '@id': WEBSITE_ID },
				inLanguage: 'en',
			},
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Research & Articles', path: '/articles' },
			]),
		],
	}),
};

/** Pages that render but must never be indexed (private app, checkout results). */
export const noindexSeo = (title = SITE_NAME): SeoData => ({
	title,
	description: ORG_DESCRIPTION,
	robots: 'noindex',
	ogType: 'website',
	image: DEFAULT_IMAGE,
	jsonLd: [],
});

export const notFoundSeo = (): SeoData => noindexSeo(`Page not found | ${SITE_NAME}`);

/** News from China naming Raphael Smith: served, but noindex and not in the sitemap */
export const pressArchiveSeo = (): SeoData => ({
	...noindexSeo('News from China | Raphael Smith (史乐飞) | Jing Wu Pai'),
	description:
		'Reports from the Chinese press that name Raphael Smith (史乐飞), with links to the originals and archived copies.',
});

/** The curriculum diagram: noindex until it is linked from the site */
export const curriculumSeo = (): SeoData => ({
	...noindexSeo('Curriculum | Jing Wu Pai'),
	description:
		'The Jing Wu Foundation curriculum: basics, Level 1 Neigong, then Taijiquan or Xingyiquan, leading to focused study in Neigong or Song-style Xingyiquan.',
});

/** The e-learning entry: its own title and line, still noindex (members' area) */
export const appSeo = (): SeoData => ({
	...noindexSeo('Online Courses | Jing Wu Pai E-Learning'),
	description:
		'Online courses from the Jing Wu Foundation in Song style Xingyiquan, Chen style Taijiquan Practical Method and Neigong.',
});

/** An in-person class's syllabus or grading rubric page */
export interface ClassDocumentLike {
	id: number;
	class_name: string;
	location?: string | null;
	syllabus?: string | null;
	grading_rubric?: string | null;
}

export const classDocumentSeo = (k: ClassDocumentLike, doc: ClassDocumentDef): SeoData => {
	const path = classDocumentPath(k.id, doc.kind);
	const name = `${k.class_name} ${doc.label}`;
	const title = withSiteName(name);
	// The document is headings and lists, which don't read as a sentence
	const description = clip(
		`The ${doc.name} for ${k.class_name}${k.location ? `, an in-person class in ${k.location}` : ''}, from the Jing Wu Foundation.`
	);
	return page(path, {
		title,
		description,
		jsonLd: [
			{
				'@context': 'https://schema.org',
				'@type': 'WebPage',
				'@id': `${url(path)}#webpage`,
				url: url(path),
				name,
				description,
				isPartOf: { '@id': WEBSITE_ID },
				breadcrumb: {
					'@type': 'BreadcrumbList',
					itemListElement: [
						{ '@type': 'ListItem', position: 1, name: 'Home', item: url('/') },
						{ '@type': 'ListItem', position: 2, name: 'Classes', item: url('/classes') },
						{ '@type': 'ListItem', position: 3, name, item: url(path) },
					],
				},
			},
		],
	});
};

// ---------------------------------------------------------------------------
// Dynamic routes
// ---------------------------------------------------------------------------

export interface BlogPostLike {
	title: string;
	slug: string;
	excerpt?: string | null;
	meta_description?: string | null;
	author?: string | null;
	banner_image?: string | null;
	published_at?: string | null;
	created_at: string;
	updated_at?: string | null;
	tags?: string[] | null;
}

const authorRef = (author?: string | null): JsonLd => {
	if (!author || /jing\s?wu\s+foundation/i.test(author)) return { '@id': ORG_ID };
	if (/^raphael smith$/i.test(author.trim())) return { '@id': FOUNDER_ID, '@type': 'Person', name: 'Raphael Smith' };
	return { '@type': 'Person', name: author };
};

export interface MediaVideoLike {
	id: number;
	title: string;
	description?: string | null;
	category: string;
	source?: 'youtube' | 'cloudinary';
	youtube_id?: string | null;
	video_url?: string | null;
	published_at?: string | null;
	created_at?: string | null;
	updated_at?: string | null;
}

/** One video's own page (/media/12-title), so a shared link previews it */
export const mediaVideoSeo = (v: MediaVideoLike): SeoData => {
	const path = mediaVideoPath(v);
	const description = clip(
		htmlToText(v.description || '') ||
			`${v.title}: ${mediaCategoryLabel(v.category).toLowerCase()} video from the Jing Wu Foundation.`
	);
	const image = videoThumbnail(v);
	const uploaded = isUploadedVideo(v);
	const published = v.published_at || v.created_at || undefined;

	return {
		title: withSiteName(v.title),
		description,
		canonical: url(path),
		robots: 'index',
		ogType: 'video.other',
		image,
		imageAlt: v.title,
		jsonLd: [
			{
				'@context': 'https://schema.org',
				'@type': 'VideoObject',
				'@id': `${url(path)}#video`,
				name: v.title,
				description,
				thumbnailUrl: [image],
				...(published ? { uploadDate: published } : {}),
				...(uploaded
					? { contentUrl: videoWatchUrl(v) }
					: { embedUrl: `https://www.youtube.com/embed/${v.youtube_id ?? ''}`, url: videoWatchUrl(v) }),
				publisher: { '@id': ORG_ID },
				inLanguage: 'en',
			},
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Media', path: '/media' },
				{ name: v.title, path },
			]),
		],
	};
};

export const blogPostSeo = (post: BlogPostLike): SeoData => {
	const path = `/articles/${post.slug}`;
	const description = clip(
		post.meta_description || post.excerpt || `Read "${post.title}" from the Jing Wu Foundation.`
	);
	const published = post.published_at || post.created_at;
	const modified = post.updated_at || published;
	const image = post.banner_image || DEFAULT_IMAGE;

	return {
		title: withSiteName(post.title),
		description,
		canonical: url(path),
		robots: 'index',
		ogType: 'article',
		image,
		imageAlt: post.title,
		extraMeta: [
			{ key: 'property', name: 'article:published_time', content: published },
			{ key: 'property', name: 'article:modified_time', content: modified },
			...(post.author ? [{ key: 'property' as const, name: 'article:author', content: post.author }] : []),
			...(post.tags ?? []).map((tag) => ({ key: 'property' as const, name: 'article:tag', content: tag })),
		],
		jsonLd: [
			{
				'@context': 'https://schema.org',
				'@type': 'BlogPosting',
				'@id': `${url(path)}#article`,
				mainEntityOfPage: url(path),
				headline: post.title.slice(0, 110),
				description,
				image: [image],
				datePublished: published,
				dateModified: modified,
				author: authorRef(post.author),
				publisher: { '@id': ORG_ID },
				isPartOf: { '@id': `${SITE_URL}/articles#blog` },
				inLanguage: 'en',
				...(post.tags?.length ? { keywords: post.tags.join(', ') } : {}),
			},
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Research & Articles', path: '/articles' },
				{ name: post.title, path },
			]),
		],
	};
};

export interface ShopResourceLike {
	id: number;
	title: string;
	type: string;
	description?: string | null;
	author?: string | null;
	thumbnail?: string | null;
	price?: string | number | null;
	is_add_on?: boolean | null;
	is_published?: boolean | null;
	created_at?: string | null;
}

/** Same rule as ShopPage/ShopResourcePage: published and priced above zero. */
export const isIndexableResource = (r: ShopResourceLike) =>
	Boolean(r.is_published) && Number(r.price) > 0;

/**
 * Publications are PDFs emailed straight after purchase, so for Google's
 * merchant listings: free, same-day "shipping", and no returns (Terms of
 * Service 9.3, all sales final).
 */
const DIGITAL_DELIVERY = {
	shippingDetails: {
		'@type': 'OfferShippingDetails',
		shippingRate: { '@type': 'MonetaryAmount', value: '0', currency: 'USD' },
		shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'US' },
		deliveryTime: {
			'@type': 'ShippingDeliveryTime',
			handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 0, unitCode: 'DAY' },
			transitTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 0, unitCode: 'DAY' },
		},
	},
	hasMerchantReturnPolicy: {
		'@type': 'MerchantReturnPolicy',
		applicableCountry: 'US',
		returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
	},
};

export const shopResourceSeo = (r: ShopResourceLike): SeoData => {
	const path = publicationPath(r.id);
	const author = r.author?.trim();
	const title = withSiteName(
		publicationSearchTitle(r.id) ?? (author ? `${r.title} by ${author}` : r.title)
	);
	const description = clip(
		publicationDescription(r.id) || r.description || `${r.title}, a publication of the Jing Wu Foundation.`
	);
	const image = r.thumbnail || DEFAULT_IMAGE;

	if (!isIndexableResource(r)) {
		return { ...noindexSeo(title), description, image };
	}

	const isBook = r.type === 'manual' || r.type === 'pdf';
	const price = r.price != null ? Number(r.price).toFixed(2) : undefined;

	return {
		title,
		description,
		canonical: url(path),
		robots: 'index',
		ogType: isBook ? 'book' : 'product',
		image,
		imageAlt: r.title,
		extraMeta: [
			...(price
				? [
						{ key: 'property' as const, name: 'product:price:amount', content: price },
						{ key: 'property' as const, name: 'product:price:currency', content: 'USD' },
					]
				: []),
			...(isBook && author ? [{ key: 'property' as const, name: 'book:author', content: author }] : []),
		],
		jsonLd: [
			{
				'@context': 'https://schema.org',
				'@type': isBook ? ['Book', 'Product'] : 'Product',
				'@id': `${url(path)}#publication`,
				name: r.title,
				description,
				url: url(path),
				image,
				...(author ? { author: authorRef(author) } : {}),
				publisher: { '@id': ORG_ID },
				// Google only accepts an inline Brand here, not an @id reference
				brand: { '@type': 'Brand', name: SITE_NAME },
				...(isBook ? { bookFormat: 'https://schema.org/EBook', inLanguage: 'en' } : {}),
				...(price
					? {
							offers: {
								'@type': 'Offer',
								url: url(path),
								price,
								priceCurrency: 'USD',
								availability: 'https://schema.org/InStock',
								seller: { '@id': ORG_ID },
								...DIGITAL_DELIVERY,
							},
						}
					: {}),
			},
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Publications', path: '/publications' },
				{ name: r.title, path },
			]),
		],
	};
};

export interface CourseLike {
	id: number;
	title: string;
	description?: string | null;
	thumbnail_url?: string | null;
	instructor_name?: string | null;
	skill_level?: string | null;
	category?: string | null;
	language?: string | null;
	estimated_hours?: string | number | null;
	regular_price?: string | number | null;
	learning_objectives?: string | null;
	is_published?: boolean | null;
	is_series?: boolean | null;
	coming_soon?: boolean | null;
}

/**
 * Same rule as the Online Courses section: single courses that are published
 * or listed as Coming soon. Both have a public page.
 */
export const isPublicCourse = (c: CourseLike) =>
	!c.is_series && (Boolean(c.is_published) || Boolean(c.coming_soon));

export const courseSeo = (c: CourseLike): SeoData => {
	const path = coursePath(c);
	const subject = c.category?.trim();
	const title = withSiteName(`${c.title}, Online ${subject ? `${subject} ` : ''}Course`);
	const description = clip(
		htmlToText(c.description || '') ||
			c.learning_objectives ||
			`${c.title}, an online course from the Jing Wu Foundation.`
	);
	const image = c.thumbnail_url || DEFAULT_IMAGE;
	const price = c.regular_price != null ? Number(c.regular_price).toFixed(2) : undefined;
	const hours = Number(c.estimated_hours) || 0;

	return {
		title,
		description,
		canonical: url(path),
		robots: 'index',
		ogType: 'website',
		image,
		imageAlt: c.title,
		jsonLd: [
			{
				'@context': 'https://schema.org',
				'@type': 'Course',
				'@id': `${url(path)}#course`,
				name: c.title,
				description,
				url: url(path),
				image,
				provider: { '@id': ORG_ID },
				inLanguage: c.language?.toLowerCase().startsWith('en') === false ? c.language : 'en',
				...(c.skill_level ? { educationalLevel: c.skill_level } : {}),
				...(subject ? { about: subject } : {}),
				// Coming soon courses can't be bought yet, so no offer
				...(price && c.is_published
					? {
							offers: {
								'@type': 'Offer',
								url: url(path),
								price,
								priceCurrency: 'USD',
								category: Number(price) > 0 ? 'Paid' : 'Free',
								availability: 'https://schema.org/InStock',
							},
						}
					: {}),
				hasCourseInstance: {
					'@type': 'CourseInstance',
					courseMode: 'Online',
					...(hours ? { courseWorkload: `PT${Math.round(hours * 60)}M` } : {}),
					...(c.instructor_name
						? { instructor: /smith/i.test(c.instructor_name) ? { '@id': FOUNDER_ID } : { '@type': 'Person', name: c.instructor_name } }
						: {}),
				},
			},
			breadcrumbs([
				{ name: 'Home', path: '/' },
				{ name: 'Classes & Courses', path: '/classes' },
				{ name: c.title, path },
			]),
		],
	};
};

/** Paths that are app-only or transactional: served, but noindex. */
export const isPrivatePath = (path: string) =>
	path === '/app' ||
	path.startsWith('/app/') ||
	path.startsWith('/payment/') ||
	path === '/download-success' ||
	path.startsWith('/reader-feedback/') ||
	path === '/class-payment-success';
