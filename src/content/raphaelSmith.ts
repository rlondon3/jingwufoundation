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
	'5th Duan, Chinese Wushu Association (Zhōngguó Wǔshù Xiéhuì, 中国武术协会), 2012',
	'Fifth-generation Song Style Xingyiquan Lineage Holder (Sòngshì Xíngyìquán Dì Wǔ Dài Chuánrén, 宋氏形意拳第五代传人)',
	'Third disciple (lǎo sān, 老三) of Master Lǐ Yǔjié (李雨洁), accepted 2011',
	"Granted permission to open his own door and accept disciples (kāi mén shōu tú, 开门收徒), 2019: so far the only one of Master Li's disciples to extend the lineage to the sixth generation",
	'Multiple international, provincial and city wushu championship medals',
];

export interface RecordEntry {
	year?: string;
	text: string;
	/** Where to read, watch or listen; outside sites open in a new tab */
	links?: TeacherLink[];
}

/** Full record, most recent first within each heading */
/** A quote shown under a heading of his record */
export interface RecordQuote {
	text: string;
	by: string;
	/** Who they are, so the reader can weigh the quote */
	about: string;
	links?: TeacherLink[];
}

export const RAPHAEL_RECORD: { heading: string; id?: string; entries: RecordEntry[]; quote?: RecordQuote }[] = [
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
			{ year: '2013', text: 'Distinguished guest at the founding of the Tianjin Xingyiquan Research Association, invited to give a demonstration' },
			{ year: '2012', text: '5th Duan, awarded by the Chinese Wushu Association (Zhōngguó Wǔshù Xiéhuì, 中国武术协会)' },
			{ year: '2010', text: 'Honorary member, Malaysian Wushu Association' },
		],
	},
	{
		// Outside sources that describe his Song style standing, most recent first
		heading: 'Interviews and Podcasts',
		id: 'interviews',
		entries: [
			{
				year: '2025',
				text: 'Wynter Tai Chi "Chats", Season 4, Episode 10: A Chat with Sifu Raphael Smith.',
				links: [{ label: 'Watch (YouTube)', href: 'https://www.youtube.com/watch?v=2sXabghr-Z8' }],
			},
			{
				year: '2024',
				text: 'Internal Fighting Arts #73, with Ken Gullette: as a disciple of Song style Xingyiquan master Li Yujie.',
				links: [
					{ label: 'Listen (Libsyn)', href: 'https://internalfightingarts.libsyn.com/internal-fighting-arts-73-raphael-smith' },
					{
						label: 'Apple Podcasts',
						href: 'https://podcasts.apple.com/us/podcast/internal-fighting-arts-73-raphael-smith/id948284254?i=1000652170157',
					},
				],
			},
			{
				year: '2023',
				text: 'In Discussion With, Ep #003 (Mu Shin Martial Culture): Raphael Smith and Jon Nicklin on Song style Xingyiquan. Nicklin, himself a Song style practitioner, wrote up the episode on Wulin Mingshi.',
				links: [
					{ label: 'Watch (YouTube)', href: 'https://www.youtube.com/watch?v=qhiW1q1yt5Q' },
					{
						label: "Jon Nicklin's write-up (Wulin Mingshi)",
						href: 'https://wulinmingshi.com/2023/07/01/mushin-martial-culture-discussion-ep-03-song-style-xingyiquan-conversation-with-byron-jacobs-raphael-smith/',
					},
				],
			},
			{
				year: '2022',
				text: 'The Drunken Boxing Podcast #033, with Byron Jacobs: as a fifth-generation Song style Xingyiquan practitioner under Li Yujie.',
				links: [{ label: 'Watch (YouTube)', href: 'https://www.youtube.com/watch?v=4jzBxvOJANg' }],
			},
			{
				year: '2020',
				text: 'American Film Maker Podcast, Ep 33: The Dao of Being an Internal Martial Artist Living in China.',
				links: [{ label: 'Listen (Spotify)', href: 'https://open.spotify.com/episode/1C351vUiki3pV2yxHZh0q4' }],
			},
		],
		// From his review on the site (testimonial 2), after a private lesson in Beijing
		quote: {
			text: "Raphael Smith is one of the few Westerners I have ever met who is not only able to reproduce some of the seemingly 'magical' internal power skills of the older generation of teachers, but perhaps more importantly, to explain and teach those skills in a step-by-step way in modern terminology.",
			by: 'Jon Nicklin',
			about:
				"a Song style Xingyiquan disciple of Dai Xueqi in Shanghai, who interviewed Xingyiquan masters across China for the Monkey Steals Peach documentary Journey into the Origins of Xingyi Quan (2020).",
		},
	},
	{
		heading: 'Media and Publications',
		entries: [
			{
				year: '2023',
				text: 'Reviewed and endorsed Dragon Body, Tiger Spirit: A Translation and Explanation of the Classic Texts of Xingyi Quan by Byron Jacobs (2023) for its treatment of Xíngyìquán (形意拳) history, classical texts and biographies.',
			},
			{ year: '2007–2019', text: 'Model for Feiyue martial arts shoes' },
			{ year: '2007–2012', text: 'Published writer for Kung Fu Tai Chi magazine' },
			{ year: '2007–2012', text: 'Model for Tiger Claw martial arts apparel' },
			{ year: '2013', text: 'Tianjin newspaper: interview after the founding of the Tianjin Xingyiquan Research Association' },
			{ year: '2010', text: "Focus Dalian magazine: featured as the city's wushu champion" },
			{ year: '2010', text: 'CCTV (Dalian): feature on his life and teaching wushu in China' },
			{ year: '2010', text: 'Global Wushu magazine (Beijing): feature' },
			{ year: '2007', text: 'Dalian newspaper: feature on his life and wushu training in Dalian' },
			{ year: '2006', text: 'Dalian newspaper: presenting an award to city officials on Taiji Day' },
		],
	},
];

/** Photo in the raphael-smith folder on Cloudinary, resized and served as webp/avif */
export interface Photo {
	src: string;
	width: number;
	height: number;
	alt: string;
	caption: string;
}

const photo = (
	id: string,
	width: number,
	height: number,
	alt: string,
	caption: string
): Photo => ({
	src: `https://res.cloudinary.com/dvao1isqe/image/upload/f_auto,q_auto,c_limit,w_900/raphael-smith/${id}.jpg`,
	width,
	height,
	alt,
	caption,
});

export const PHOTOS = {
	dalian2009: photo(
		'After2009DalianCityChampionship', 453, 604,
		'Raphael Smith wearing his medals in Dalian',
		'After the 2009 Dalian City Wushu Festival'
	),
	allCity: photo(
		'BeijingAllCityWithTeamNewMates', 720, 480,
		'Raphael Smith and two teammates holding their qualification certificates',
		'With new teammates after qualifying for the Beijing Xingyiquan team at the All-City Cup, 2010'
	),
	bjTeam: photo(
		'BJXingyiTeam', 960, 640,
		'The Beijing Xingyiquan team posing in front of a red gate',
		'The Beijing Xingyiquan team'
	),
	cangzhou: photo(
		'Cangzhou', 640, 480,
		'Award ceremony on stage at the 8th China Cangzhou International Wushu Festival',
		'Award ceremony, Cangzhou International Wushu Festival, 2010'
	),
	beijingMedals: photo(
		'2012BeijingMedals', 720, 960,
		'Two gold medals on the programme of the 2012 Beijing International Wushu Cup',
		'Two golds at the Beijing International Wushu Cup, 2012'
	),
	baishi: photo(
		'MyBaishi', 551, 551,
		"Raphael Smith holding his discipleship certificate beside Master Li Yujie at her disciple ceremony",
		"Accepted as Master Li Yujie's disciple in a formal ceremony (bài shī, 拜师), 2011"
	),
	xuShixi: photo(
		'XuShiXi', 320, 500,
		'Raphael Smith training a Chen-style Taijiquan technique with Xu Shixi',
		'Xu Shixi, 2009'
	),
	hanFeixing: photo(
		'HanFeiXingZhaKa', 525, 525,
		'Raphael Smith and Han Feixing in boxing stance outdoors',
		'Han Feixing (Zha Ka), 2011'
	),
	ruyMendes: photo(
		'RuyMendesChinaTopTeam', 960, 720,
		'Raphael Smith and Ruy Menezes in jiu-jitsu gis at China Top Team',
		'Ruy Menezes at China Top Team, 2012'
	),
	wangDeming: photo(
		'WangDeMingCrouchingTiger', 960, 720,
		'Raphael Smith with Wang Deming at the 2012 Chinese Wushu Duan examination',
		'Wang Deming at the Duan examination, 2012'
	),
	kruDa: photo(
		'Thailand', 520, 805,
		'Raphael Smith and Kru Da in a Muay Thai ring',
		'Kru Da at Tiger Muay Thai, Phuket, 2013'
	),
	liuZugang: photo(
		'LiuZugangShuaijiao', 1440, 1440,
		'Raphael Smith and Liu Zuguang in Shuaijiao jackets',
		'Liu Zuguang, Beijing-style Shuaijiao'
	),
	liBaoru: photo(
		'WithLiBaoRuShuaijiao', 960, 720,
		'Raphael Smith standing beside Li Baoru, seated on a park bench',
		'Li Baoru after a Shuaijiao session, 2019'
	),
	renZhongxin: photo(
		'withRenZhongXin', 568, 320,
		'Ren Zhongxin demonstrating with Raphael Smith in his home',
		'Ren Zhongxin at his home, 2018–2019'
	),
	fanDechen: photo(
		'WithFanDeChen', 2048, 1152,
		'Raphael Smith with Fan Dechen and Jeong Won-il in a courtyard',
		'Fan Dechen (centre) with Jeong Won-il (left), 2018–2019'
	),
	naga: photo(
		'NagaBJJ', 800, 600,
		'Raphael Smith on the top step of the NAGA podium',
		'Gold at NAGA, 2014'
	),
	agUni: photo(
		'KungFuClubChinaAgriculturalUni', 960, 640,
		'Raphael Smith with members of the China Agricultural University kung fu club',
		'The kung fu club at China Agricultural University'
	),
	tianjinPresented: photo(
		'TianJinPresented', 800, 533,
		'Raphael Smith being introduced on stage at the Tianjin Xingyiquan Research Association',
		'Introduced as a distinguished guest, Tianjin, 2013'
	),
	feiyue: photo(
		'FeiyueModel', 1080, 1080,
		'A Feiyue shoes advertisement featuring Raphael Smith, beside an issue of Kung Fu Tai Chi magazine',
		'Modelling for Feiyue shoes, in Kung Fu Tai Chi magazine'
	),
	tianjinGroup: photo(
		'TianJinGroup', 2048, 740,
		'Group photo of everyone at the founding of the Tianjin Xingyiquan Research Association',
		'The founding of the Tianjin Xingyiquan Research Association, 2013'
	),
	tianjinInterview: photo(
		'InterviewedByReporter', 580, 386,
		'Raphael Smith being interviewed by a newspaper reporter',
		'Interviewed by a Tianjin newspaper, 2013'
	),
};

/** Coaches and masters he trained with besides his Shifu, in order */
/** A source about a teacher; internal paths (starting with /) stay on the site */
export interface TeacherLink {
	label: string;
	href: string;
}

export const RAPHAEL_TEACHERS: {
	name: string;
	/** Their name in Chinese, shown in the site's Chinese font */
	chineseName?: string;
	/** Pinyin of chineseName, shown before it */
	pinyin?: string;
	art: string;
	/** Who they are, in one line: their standing in their art */
	known?: string;
	text: string;
	photo: Photo;
	/** The first link is also the name's link */
	links?: TeacherLink[];
}[] = [
	{
		name: 'Xu Shixi',
		chineseName: '徐世熙',
		pinyin: 'Xú Shìxī',
		art: 'Chen-style Taijiquan',
		known:
			'Beijing master known for his fighting skill. He inherited the Li Baosen line of Yin-style Baguazhang from his teacher Zhang Qinglian, and learned Chen-style Taijiquan from Chen Zhaokui, Tian Xiuchen and Feng Zhiqiang.',
		text: 'Introduced him to the combative side of Chen-style Taijiquan during a two-week stay in 2009.',
		photo: PHOTOS.xuShixi,
		links: [
			{
				label: 'Yin-style Baguazhang (Wikipedia)',
				href: 'https://en.wikipedia.org/wiki/Yin-style_baguazhang#Xu_Shi_Xi',
			},
			{ label: 'Biography (Chinese)', href: 'https://www.taoistkungfu.org/old/Chinese/report.html' },
		],
	},
	{
		name: 'Han Feixing (Zha Ka)',
		chineseName: '韩飞行',
		pinyin: 'Hán Fēixíng',
		art: 'Boxing',
		known:
			'Actor and professional boxing coach, and a WBO referee. His films include Man of Tai Chi, Police Story: Lockdown and Flying Swords of Dragon Gate.',
		text: 'Introduced him to the art of boxing in 2011.',
		photo: PHOTOS.hanFeixing,
		links: [{ label: 'Filmography and biography (TMDB)', href: 'https://www.themoviedb.org/person/2110461-zha-ka' }],
	},
	{
		name: 'Ruy Menezes',
		art: 'Brazilian Jiu-Jitsu',
		known:
			'Carlson Gracie black belt who led China Top Team in Beijing and coached UFC fighter Zhang Tiequan.',
		text: 'His first Brazilian Jiu-Jitsu coach, in 2012.',
		photo: PHOTOS.ruyMendes,
		links: [{ label: 'China Top Team (GRACIEMAG)', href: 'https://www.graciemag.com/?p=7362' }],
	},
	{
		name: 'Wang Deming',
		chineseName: '王德明',
		pinyin: 'Wáng Démíng',
		art: 'Xingyiquan',
		known:
			'Actor, action choreographer and stuntman: Tsai in Crouching Tiger, Hidden Dragon (2000), and stunt work on The Grandmaster (2013).',
		text: 'He was his Xingyiquan coach in preparing for the 5th Duan examination in 2012.',
		photo: PHOTOS.wangDeming,
		links: [{ label: 'Film credits (IMDb)', href: 'https://www.imdb.com/name/nm0910879/' }],
	},
	{
		name: 'Kru Da',
		art: 'Muay Thai',
		known:
			'Rajadamnern Stadium, Omnoi Stadium and South Thailand champion, and a veteran trainer at Tiger Muay Thai.',
		text: 'Introduced him to Muay Thai during a six-week camp at Tiger Muay Thai in Phuket, Thailand, in 2013.',
		photo: PHOTOS.kruDa,
		links: [{ label: 'Profile (Muay Thai World)', href: 'https://muaythai-world.com/?p=1604' }],
	},
	{
		name: 'Liu Zuguang',
		art: 'Beijing-style Shuaijiao',
		known:
			'Founder of Guang Wu Shuai Jiao in Beijing. He trained under Li Baoru from the age of 12 and won the Beijing city tournament several years in a row.',
		text: 'Trained him in Beijing-style Shuaijiao.',
		photo: PHOTOS.liuZugang,
		links: [{ label: 'Guang Wu Shuai Jiao', href: 'https://www.guangwushuaijiao.org/about-guangwu.html' }],
	},
	{
		name: 'Li Baoru',
		chineseName: '李宝如',
		pinyin: 'Lǐ Bǎorú',
		art: 'Shuaijiao',
		known:
			'Renowned Beijing-style Shuaijiao master, born in 1934, who began wrestling at the age of 14.',
		text: 'Gave him tips and pointers on Chinese wrestling after a Shuaijiao training session in 2019.',
		photo: PHOTOS.liBaoru,
		links: [
			{
				label: 'CGTN feature',
				href: 'https://news.cgtn.com/news/3d3d514f7941444f78457a6333566d54/index.html',
			},
		],
	},
	{
		name: 'Ren Zhongxin',
		chineseName: '任忠信',
		pinyin: 'Rén Zhōngxìn',
		art: 'Xingyiquan neigong',
		known:
			'Tangshan martial arts master, known above all for his Xingyiquan. He learned Sun-style Xingyi, Taiji and Bagua from Zhang Yushu, studied under Li Jingwu and became a disciple of Feng Zhiqiang.',
		links: [
			{ label: 'Profile (Sina, Chinese)', href: 'https://www.sina.cn/news/detail/5056354848866635.html' },
			{ label: 'Teaching Xingyi (Bilibili)', href: 'https://www.bilibili.com/video/BV1g44y1W7Dh/' },
		],
		text: 'Introduced him to Xingyi neigong over several visits to his home in 2018 and 2019, and helped him establish the universality of internal power training.',
		photo: PHOTOS.renZhongxin,
	},
	{
		name: 'Fan Dechen',
		chineseName: '范德臣',
		pinyin: 'Fàn Déchén',
		art: 'Neigong',
		known:
			'Disciple of Hong Junsheng in the Chen-style Taijiquan Practical Method.',
		text: 'Visited several times in 2018 and 2019. On the second visit, a year after the first at his home, he demonstrated neigong at a level that seemed surreal and gave him high-level pointers on Chen-style Practical Method techniques, with his teacher Jeong Won-il present.',
		photo: PHOTOS.fanDechen,
		links: [{ label: 'Chen-style Practical Method', href: '/lineage' }],
	},
];
