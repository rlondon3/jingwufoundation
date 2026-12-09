/**
 * Raphael Smith's facts, shared by his card on /about and his page at
 * /lineage/raphael-smith, so the two never disagree.
 */

export const RAPHAEL_PATH = '/lineage/raphael-smith';

export const RAPHAEL_PORTRAIT =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240661/raphael_sjmirm.jpg';

/** Year Raphael began formal training; the years count up from it */
export const TRAINING_SINCE = 1999;
export const YEARS_TRAINING = new Date().getFullYear() - TRAINING_SINCE;

/** Disciples who have entered his gate, and the year that count was given */
export const DISCIPLE_COUNT = 'seven';
export const DISCIPLE_COUNT_AS_OF = 2026;

/** Key credentials, shown on his card and at the top of his page */
export const RAPHAEL_CREDENTIALS = [
	'5th Duan, Chinese Wushu Association (中国武术协会), 2012',
	'Fifth-generation inheritor of Song-style Xingyiquan (宋氏形意拳)',
	'Third disciple (老三) of Master Li Yujie (李雨洁), accepted 2011',
	"Granted permission to open his own door and accept disciples (开门收徒), 2019: the only one of Master Li's disciples to extend the lineage to the sixth generation",
	'Multiple international, provincial and city wushu championship medals',
];

export interface RecordEntry {
	year?: string;
	text: string;
}

/** Full record, most recent first within each heading */
export const RAPHAEL_RECORD: { heading: string; entries: RecordEntry[] }[] = [
	{
		heading: 'Competition Record',
		entries: [
			{ year: '2018', text: 'Beijing City Shuaijiao Championship: 4th place' },
			{ year: '2014', text: 'NAGA (Brazilian Jiu-Jitsu): Gold' },
			{ year: '2012', text: 'Beijing International Wushu Cup: Gold, Xingyiquan empty hand; Gold, Xingyiquan weapons' },
			{ year: '2011', text: 'Hong Kong International Wushu Championship: Silver, Xingyiquan empty hand' },
			{ year: '2010', text: 'Cangzhou International Wushu Championship (Team USA): Silver, Chen-style Taijiquan' },
			{ year: '2010', text: 'Beijing All-City Xingyiquan Cup (team qualifier): 4th, empty hand; 5th, weapons' },
			{ year: '2009', text: 'Shenyang Provincial Wushu Championship: Gold, Chen-style 56 form; Gold, Combined 42 form' },
			{ year: '2009', text: 'Dalian City Wushu Festival: Gold, Chen-style 56 form; Gold, Chen-style Da Dao' },
			{ year: '2007', text: 'Dalian City Wushu Festival: Gold, Combined 42 Taijiquan; Gold, Combined 42 Taiji Jian' },
			{ year: '2006', text: 'Dalian City Wushu Festival: Gold, Mizong Quan; Gold, Mizong Quan weapons' },
		],
	},
	{
		heading: 'Rank and Honors',
		entries: [
			{ year: '2013', text: "Invited to give a master's demonstration at the founding of the Tianjin Xingyiquan Research Association" },
			{ year: '2012', text: '5th Duan, awarded by the Chinese Wushu Association (中国武术协会)' },
			{ year: '2010', text: 'Honorary member, Malaysian Wushu Association' },
		],
	},
	{
		heading: 'Media and Publications',
		entries: [
			{ year: '2007–2012', text: 'Published writer for Kung Fu Tai Chi magazine' },
			{ year: '2007–2012', text: 'Model for Feiyue martial arts shoes and Tiger Claw martial arts apparel' },
			{ year: '2010', text: "Focus Dalian magazine: featured as the city's wushu champion" },
			{ year: '2010', text: 'CCTV (Dalian): feature on his life and teaching wushu in China' },
			{ year: '2010', text: 'Global Wushu magazine (Beijing): feature' },
			{ year: '2007', text: 'Dalian newspaper: feature on his life and wushu training in Dalian' },
			{ year: '2006', text: 'Dalian newspaper: presenting an award to city officials on Taiji Day' },
		],
	},
];
