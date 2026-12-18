/**
 * News from China that names Raphael Smith (史乐飞), kept because many reports
 * from those years have gone offline. Each entry links the original and an
 * Internet Archive (Wayback Machine) copy; full private copies are kept off
 * the site. Only short quotes are shown: the articles belong to their
 * publishers. The page is noindex and left out of the sitemap.
 *
 * Add a report: newest first, a short quote of the lines that name him, the
 * original address, and its Wayback Machine copy (web.archive.org/save/<url>).
 */
export const PRESS_ARCHIVE_PATH = '/lineage/raphael-smith/press';

export interface PressItem {
	date: string; // YYYY-MM-DD as published
	outlet: string;
	outletZh: string;
	outletPinyin?: string;
	headlineZh: string;
	headline: string; // English translation
	author?: string;
	about: string;
	quoteZh: string;
	quote: string; // English translation
	original: string;
	archived?: string;
	note?: string;
}

export const PRESS_ARCHIVE: PressItem[] = [
	{
		date: '2014-08-07',
		outlet: 'Sina Blog, Jingdong Quanyi She',
		outletZh: '新浪博客 · 京东拳艺社',
		headlineZh: '天津市武协形意拳研究会成立成立大会圆满成功',
		headline: "Tianjin Wushu Association's Xingyiquan Research Society holds a successful founding meeting",
		about: 'The Tianjin Xingyiquan Research Association founding, 1 May 2013',
		quoteZh: '李雨洁及美国弟子史乐飞的宋式形意拳',
		quote: 'the Song style Xingyiquan of Li Yujie and her American disciple Shi Lefei',
		original: 'https://blog.sina.com.cn/s/blog_137dda3f90102uzpj.html',
		archived: 'https://web.archive.org/web/20261218175427/https://blog.sina.com.cn/s/blog_137dda3f90102uzpj.html',
		note: 'A repost of the Global Kung Fu Network report below.',
	},
	{
		date: '2013-05-02',
		outlet: 'Global Kung Fu Network',
		outletZh: '全球功夫网',
		outletPinyin: 'Quánqiú Gōngfu Wǎng',
		headlineZh: '天津形意拳研究会于刘快庄成立',
		headline: 'Tianjin Xingyiquan Research Association founded at Liukuaizhuang',
		author: '杨文学',
		about: 'The Tianjin Xingyiquan Research Association founding, 1 May 2013',
		quoteZh: '美国亚特兰大宋派形意拳弟子史乐飞',
		quote: 'Shi Lefei, a Song style Xingyiquan disciple from Atlanta, USA (named among the guests, and as Li Yujie\'s American disciple among the performers)',
		original: 'http://www.qqgfw.com/News_1Info.aspx?News_1TypeID=22&News_1ID=17750',
		archived: 'https://web.archive.org/web/20261218175247/http://www.qqgfw.com/News_1Info.aspx?News_1TypeID=22&News_1ID=17750',
	},
	{
		date: '2009-10-01',
		outlet: 'Tianjian Net, archived by Dalian Library',
		outletZh: '天健网 · 大连市图书馆',
		outletPinyin: 'Tiānjiàn Wǎng',
		headlineZh: '“十一”劳动公园精彩不断 游园会开幕',
		headline: 'National Day: one highlight after another at Labor Park as the garden fair opens',
		author: '李佳鹤',
		about: 'The opening ceremony of the 4th Dalian International Wushu Culture Festival, 30 September 2009',
		quoteZh: '美国武术爱好者史乐飞、俄罗斯选手尼提塔表演的武术节目《耀武九州》赢得了观众们热烈的掌声',
		quote: 'The wushu performance "Yao Wu Jiu Zhou" by American wushu enthusiast Shi Lefei and Russian athlete Nikita won warm applause from the audience',
		original: 'https://www.dl-library.net.cn/wenxian/dlnet/content.php?id=123296',
		archived: 'https://web.archive.org/web/20261218175211/https://www.dl-library.net.cn/wenxian/dlnet/content.php?id=123296',
	},
];
