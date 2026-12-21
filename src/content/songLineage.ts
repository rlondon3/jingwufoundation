import { isPinyinName } from '../utils/pinyin';

/**
 * The Song style Xingyiquan lineage as stated on the site: the plain
 * statement and the line of transmission, shown on /lineage and
 * /lineage/raphael-smith. The pages and their structured data (JSON-LD)
 * both read from here, so they always agree.
 *
 * Chinese is written English (pinyin, characters). Facts only: no
 * superlatives. Song style counts generations from Song Huchen as the first.
 */

export interface ChineseName {
	/** English, or the romanized name */
	en: string;
	py: string;
	zh: string;
}

export const SONG_STYLE: ChineseName = { en: 'Song style Xingyiquan', py: 'Sòngshì Xíngyìquán', zh: '宋氏形意拳' };
export const SONG_SHIRONG: ChineseName = { en: 'Song Shirong', py: 'Sòng Shìróng', zh: '宋世荣' };
export const RAPHAEL: ChineseName = { en: 'Raphael "Ralph" Smith', py: 'Shǐ Lèfēi', zh: '史乐飞' };
export const LI_YUJIE: ChineseName = { en: 'Li Yujie', py: 'Lǐ Yǔjié', zh: '李雨洁' };

/**
 * As plain text: "Sòng Shìróng (宋世荣)" for a Chinese name (the English is
 * just the pinyin), "Raphael Smith (Shǐ Lèfēi, 史乐飞)" for an English one.
 */
export const named = (n: ChineseName) =>
	isPinyinName(n.en, n.py) ? `${n.py} (${n.zh})` : `${n.en} (${n.py}, ${n.zh})`;

export const CHEN_LINEAGE_PATH = '/lineage/chen-taijiquan-practical-method';

/** Founder to fifth generation */
export const SONG_CHAIN: (ChineseName & { generation: string; path?: string })[] = [
	{ ...SONG_SHIRONG, generation: 'Founder', path: '/lineage/song-shirong' },
	{ en: 'Song Huchen', py: 'Sòng Hǔchén', zh: '宋虎臣', generation: '1st generation' },
	{ en: 'Li Xuzhou', py: 'Lǐ Xùzhōu', zh: '李旭周', generation: '2nd generation' },
	{ en: 'Xu Fanzeng', py: 'Xǔ Fánzēng', zh: '许繁曾', generation: '3rd generation' },
	{ ...LI_YUJIE, generation: '4th generation', path: '/lineage/li-yujie' },
	{ ...RAPHAEL, generation: '5th generation', path: '/lineage/raphael-smith' },
];



/** Song style articles get a link to the lineage page (the brief's anchor text) */
export const isSongStylePost = (post: { slug?: string | null; tags?: string[] | null; title?: string | null }) =>
	/song[- ]style[- ]xingyi|宋氏形意/i.test(`${post.slug ?? ''} ${post.title ?? ''} ${(post.tags ?? []).join(' ')}`);
