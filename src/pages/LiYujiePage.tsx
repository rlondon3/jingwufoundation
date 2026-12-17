import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import Seo from '../components/seo/Seo';

const portrait =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753329439/liyujie_ldckn4.webp';
const lineage2 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1797274101/lineage_bg_gnsfee.jpg';

const H2 = ({ children }: { children: React.ReactNode }) => (
	<h2 className='text-2xl md:text-3xl font-bold text-gray-900 mt-12 mb-4'>{children}</h2>
);
const H3 = ({ children }: { children: React.ReactNode }) => (
	<h3 className='text-lg font-semibold text-secondary-600 mt-6 mb-2'>{children}</h3>
);
const P = ({ children }: { children: React.ReactNode }) => (
	<p className='mb-4'>{children}</p>
);
const List = ({ items }: { items: React.ReactNode[] }) => (
	<ul className='mb-4 space-y-1 list-disc pl-6 marker:text-secondary-500'>
		{items.map((item, i) => (
			<li key={i}>{item}</li>
		))}
	</ul>
);

const REFERENCES: { source: string; title: string; href: string; note?: string }[] = [
	{ source: '百度百科', title: '李雨洁', href: 'https://baike.baidu.com/item/李雨洁/16443062' },
	{ source: '百科知識中文網', title: '李雨潔', href: 'https://www.jendow.com.tw/wiki/李雨潔' },
	{
		source: '中华真功夫',
		title: '2017 Event Program',
		href: 'https://www.wulincun.com/Private/Files/20170720/6363618108133604442625933.pdf#page=31',
		note: 'p. 31',
	},
	{
		source: '形意禅',
		title: '见证·武术传承——李雨洁先生收徒仪式',
		href: 'https://www.sohu.com/a/297177848_657298',
		note: 'February 23, 2019',
	},
	{
		source: '中国少儿武术网',
		title: '北京李雨洁收授公庆军等八名新弟子',
		href: 'https://shaoerwushu.org/index.php?s=article%2F3773.html',
		note: 'February 26, 2019',
	},
	{
		source: '人民日报',
		title: '北京武协召开“筹备北京武术表演团成立专题研讨会”',
		href: 'https://sports.people.com.cn/n1/2019/0419/c383225-31039431.html',
		note: 'April 19, 2019',
	},
	{
		source: '功夫雨洁',
		title: "Li Yujie's Historical Video Archive",
		href: 'https://www.youku.com/profile/index/?uid=UMjYzMTEyMjI0',
		note: 'Youku',
	},
];

const LiYujiePage = () => {
	// Opened from deep in /lineage: start at the top, not the old scroll position.
	// Braces matter: newer Chrome returns a Promise from scrollTo, and an effect
	// that returns anything but a function crashes React when the page closes.
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route='/lineage/li-yujie' />

			{/* Hero */}
			<div className='relative overflow-hidden'>
				<div
					className='absolute inset-0 bg-cover bg-no-repeat'
					style={{ backgroundImage: `url(${lineage2})`, backgroundPosition: 'center 33%' }}
				/>
				<div className='absolute inset-0 bg-black/70' />
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.8 }}
					className='relative max-w-5xl mx-auto px-4 py-16 md:py-20 flex flex-col md:flex-row items-center gap-8 md:gap-12 text-white'
				>
					<img
						src={portrait}
						alt='Master Li Yujie (Lǐ Yǔjié, 李雨洁)'
						className='w-40 h-40 md:w-56 md:h-56 rounded-full object-cover object-top border-4 border-white/80 shadow-xl shrink-0'
					/>
					<div className='text-center md:text-left'>
						<h1 className='text-4xl md:text-5xl font-bold mb-2'>
							Master Li Yujie{' '}
							<span className='whitespace-nowrap'>
								(<em>Lǐ Yǔjié</em>, <span lang='zh' className='font-chinese'>李雨洁</span>)
							</span>
						</h1>
						<p className='text-lg md:text-xl text-white/90'>
							Fourth-Generation Inheritor of Song-style Xingyiquan
							<span className='hidden md:inline'> | </span>
							<br className='md:hidden' />
							Fifth-Generation Inheritor of Baguazhang
						</p>
					</div>
				</motion.div>
			</div>

			{/* Biography */}
			<article className='max-w-3xl mx-auto px-4 sm:px-6 py-12 text-gray-700 leading-relaxed text-base md:text-lg'>
				<nav aria-label='Breadcrumb' className='text-sm mb-8'>
					<Link
						to='/lineage'
						className='inline-flex items-center gap-1 text-secondary-600 hover:text-secondary-700'
					>
						<ArrowLeft className='w-4 h-4' /> Back to Lineage
					</Link>
				</nav>

				<P>
					Master Li Yujie (Lǐ Yǔjié, 李雨洁), formerly known as Li Yanhua (Lǐ Yànhuá, 李彦华), was born in July
					1973 in Handan, Hebei Province, China. A distinguished practitioner, educator, and
					inheritor of traditional Chinese martial arts, she has devoted nearly four decades
					to the study, practice, preservation, and transmission of Chinese martial
					knowledge.
				</P>
				<P>
					She is a fourth-generation inheritor of Song-style Xingyiquan (Sòngshì Xíngyìquán, 宋氏形意拳), a
					fifth-generation inheritor of Baguazhang (Bāguàzhǎng, 八卦掌), and a recognized Intangible
					Cultural Heritage inheritor of Song-style Xingyiquan in Beijing's Daxing District.
				</P>
				<P>
					Her martial education encompasses Xingyiquan, Baguazhang, Chuojiao Fanziquan, and
					Chen-style Taijiquan. Throughout her career, she has distinguished herself through
					national and international competition, martial arts education, professional
					adjudication, institutional leadership, and the cultivation of successive
					generations of martial artists.
				</P>

				<H2>Early Training and Martial Lineage</H2>
				<P>
					Li Yujie began practicing martial arts during childhood. In 1987, she commenced her
					studies of Cheng-style Baguazhang (Chéngshì Bāguàzhǎng, 程式八卦掌) and Song-style Xingyiquan under the
					renowned Beijing martial artist Master Xu Fanzeng (Xǔ Fánzēng, 许繁曾), an Eighth Duan holder
					in Chinese Wushu.
				</P>
				<P>
					In 1988, she formally entered Xu Fanzeng's lineage through the traditional Baishi
					(bài shī, 拜师) ceremony.
				</P>
				<P>
					As Master Xu advanced in age, Li continued her Xingyiquan education under her
					senior classmate, Zhang Zengji (Zhāng Zēngjì, 张增记).
				</P>
				<P>
					During her martial education, Li also traveled extensively throughout Hebei and
					Shanxi, visiting established martial artists and studying the distinctive methods
					of various Xingyiquan branches.
				</P>
				<P>
					She received instruction and guidance from several prominent practitioners of
					Song-style Xingyiquan, including:
				</P>
				<List
					items={[
						'Song Guanghua (Sòng Guānghuá, 宋光华)',
						'Tian Jinzhong (Tián Jìnzhōng, 田进忠)',
						'Wang Rugui (Wáng Rúguì, 王儒贵)',
						'Zhang Zengji (Zhāng Zēngjì, 张增记)',
					]}
				/>
				<P>
					In 2000, she expanded her martial education through the study of Chuojiao
					Fanziquan (Chuōjiǎo Fānziquán, 戳脚翻子拳) under Master Liu Xuebo (Liú Xuébó, 刘学勃), an Eighth Duan holder and
					senior figure within the Beijing Wushu Association. She also studied Chen-style
					Taijiquan (Chénshì Tàijíquán, 陈氏太极拳) under Master Tian Qiumao (Tián Qiūmào, 田秋茂).
				</P>
				<P>
					Her education reflects both the depth of her formal lineage and a broader
					engagement with the traditional martial arts of northern China.
				</P>

				<H2>Competitive Career</H2>
				<P>
					Beginning in 1992, Master Li participated extensively in traditional martial arts
					competitions throughout Beijing and China, earning numerous distinctions in
					empty-hand and weapons events.
				</P>
				<P>
					Her competitive achievements include repeated first-place finishes in women's
					empty-hand forms and short weapons, as well as second-place finishes in staff
					competition.
				</P>
				<P>
					She became particularly recognized for her performances of Xingyiquan and
					traditional weapons, including Baguadao (Bāguà Dāo, 八卦刀) and the Song-style Linjiao Dao
					(Sòngshì Línjiǎo Dāo, 宋氏麟角刀).
				</P>
				<P>Among her documented international competitive achievements are:</P>
				<H3>2010 — China Cangzhou International Wushu Festival</H3>
				<P>
					Serving as leader of the Beijing Xingyiquan Research Association Team, Master Li
					competed in the festival on October 8, earning two gold medals:
				</P>
				<List
					items={[
						"Adult Women's Xingyiquan",
						"Women's Double Weapons — Song-style Linjiao Dao",
					]}
				/>
				<H3>2011 — Ninth Hong Kong International Wushu Festival</H3>
				<P>
					On March 11, Master Li led the Beijing Wushu Association's Xingyiquan Research
					Association Team and earned two additional gold medals:
				</P>
				<List items={["Adult Women's Xingyiquan", "Women's Double Weapons — Linjiao Dao"]} />
				<P>
					Her competitive career was accompanied by an increasing commitment to developing
					other martial artists, many of whom subsequently earned distinctions in national
					and international competitions.
				</P>

				<H2>Martial Arts Education</H2>
				<P>
					Master Li began teaching martial arts professionally in 1998. From 2000 onward, she
					expanded her educational activities throughout Beijing's Daxing District, bringing
					traditional martial arts into schools, communities, neighborhoods, and public
					parks.
				</P>
				<P>
					In 2001, she was appointed as a coach at the Kuancheng branch of the Beijing Wushu
					Institute (Běijīng Shì Wǔshù Yuàn Kuānchéng Fēnyuàn, 北京市武术院宽城分院).
				</P>
				<P>
					In 2002, she established the Traditional Wushu Training Base at Huangcun No. 8
					Primary School in Beijing's Daxing District (Běijīng Shì Dàxīng Qū Huángcūn Dì Bā Xiǎoxué Chuántǒng Wǔshù Péixùn Jīdì, 北京市大兴区黄村第八小学传统武术培训基地).
				</P>
				<P>
					Through this institution, she provided structured martial arts education to
					children, adults, and international students. Her curriculum included foundational
					martial arts training, Song-style Xingyiquan, Baguazhang, traditional weapons, and
					other Chinese martial disciplines.
				</P>
				<P>
					Between 1999 and 2009, numerous students under her instruction earned competitive
					distinctions in Beijing's Xingyiquan competitions.
				</P>
				<P>
					In September 2006, Master Li led her students in a traditional martial arts
					television production organized by Beijing Television as part of its{' '}
					<em>Capital Fitness Trend</em> (Jīngchéng Jiànshēn Cháo, 京城健身潮) series.
				</P>
				<P>
					Over the course of her teaching career, she has instructed more than one thousand
					students and accepted dozens of formal disciples from China and abroad.
				</P>

				<H2>Professional Appointments and Institutional Leadership</H2>
				<P>
					Master Li has held numerous professional and administrative appointments within
					Beijing's martial arts community, contributing to martial arts education,
					competitive standards, cultural preservation, and institutional development.
				</P>
				<P>Her documented credentials and appointments include:</P>
				<List
					items={[
						'Sixth Duan, Chinese Wushu (Zhōngguó Wǔshù Liù Duàn, 中国武术六段)',
						'National First-Class Wushu Referee (Guójiā Yī Jí Cáipànyuán, 国家一级裁判员)',
						'Member of the Chinese Wushu Association (Zhōngguó Wǔshù Xiéhuì Huìyuán, 中国武术协会会员)',
						'Xingyiquan Coach, Beijing Wushu Institute (Běijīng Shì Wǔshù Yuàn Xíngyìquán Jiàoliàn, 北京市武术院形意拳教练)',
						'Vice President, Beijing Xingyiquan Research Association (Běijīng Shì Xíngyìquán Yánjiūhuì Fù Huìzhǎng, 北京市形意拳研究会副会长)',
						'Deputy Secretary-General, Beijing Xingyiquan Research Association (Běijīng Shì Xíngyìquán Yánjiūhuì Fù Mìshūzhǎng, 北京市形意拳研究会副秘书长)',
						'Vice Chairperson, Beijing Daxing District Wushu Association (Běijīng Shì Dàxīng Qū Wǔshù Xiéhuì Fù Zhǔxí, 北京市大兴区武术协会副主席)',
						'President, Xingyiquan Branch of the Beijing Daxing District Wushu Association (Běijīng Shì Dàxīng Qū Wǔshù Xiéhuì Xíngyìquán Fēnhuì Huìzhǎng, 北京市大兴区武术协会形意拳分会会长)',
						'Founder of the Huangcun No. 8 Primary School Traditional Wushu Training Base',
						'Intangible Cultural Heritage Inheritor of Song-style Xingyiquan, Beijing Daxing District (Běijīng Shì Dàxīng Qū Fēiwùzhì Wénhuà Yíchǎn Sòngshì Xíngyìquán Chuánchéngrén, 北京市大兴区非物质文化遗产宋氏形意拳传承人)',
					]}
				/>
				<P>
					In August 2011, she led a twenty-member Beijing Xingyiquan Research Association
					Team to the 27th National Traditional Wushu Competition in Taiyuan, Shanxi, where
					she also served as a referee for the Xingyiquan division.
				</P>
				<P>
					In October 2012, she participated in professional training for instructors and
					evaluators of the Chinese Wushu Duan system, jointly organized by the Chinese Wushu
					Association and Beijing Wushu Association.
				</P>
				<P>In 2013, she served as Deputy Chief Referee of the Beijing Xingyiquan Competition.</P>
				<P>
					Her professional activities have extended beyond competition and instruction to the
					broader promotion and development of traditional Chinese martial arts.
				</P>

				<H2>Cultural Heritage and Preservation</H2>
				<P>
					Master Li's recognition as an Intangible Cultural Heritage inheritor of Song-style
					Xingyiquan represents an important dimension of her life's work.
				</P>
				<P>
					Through her educational programs, public demonstrations, formal discipleship, and
					participation in martial arts institutions, she has contributed to the preservation
					and transmission of Song-style Xingyiquan as a living martial tradition.
				</P>
				<P>
					In 2017, she was listed in the <em>Authentic Chinese Kung Fu</em> (Zhōnghuá Zhēn Gōngfu, 中华真功夫)
					project program, with scheduled demonstrations of Song-style Xingyiquan and Xingyi
					Saber.
				</P>
				<P>
					In April 2019, she participated alongside other senior martial artists in a Beijing
					Wushu Association symposium concerning the establishment of the Beijing Wushu
					Performance Troupe. The proceedings were reported by the <em>People's Daily</em>.
				</P>
				<P>
					These activities reflect her longstanding involvement in the preservation and
					public representation of traditional Chinese martial culture.
				</P>

				<H2>Formal Discipleship and International Transmission</H2>
				<P>
					Master Li has maintained the traditional distinction between general martial arts
					instruction and formal lineage transmission through discipleship.
				</P>
				<P>
					By February 2019, she had accepted more than twenty formal disciples from China and
					abroad.
				</P>
				<P>
					In February of that year, a traditional disciple acceptance ceremony was held in
					Beijing's Daxing District. The ceremony was attended by senior representatives of
					the Beijing martial arts community, including Du Deping (Dù Dépíng, 杜德平), Chairman of the
					Beijing Wushu Association; Hou Chuan (Hóu Chuān, 侯川), Chairman of the Daxing District Wushu
					Association; and Wang Wanyou (Wáng Wànyǒu, 王万友), a fellow disciple of Master Xu Fanzeng.
				</P>
				<P>
					The occasion was documented by Chinese media and included traditional ceremonial
					observances honoring the ancestral masters, the acceptance of formal discipleship
					petitions, and the presentation of certificates of admission into the lineage.
				</P>
				<P>
					In his address, Du Deping praised Master Li's martial ability, character, humility,
					and spirit, while encouraging her disciples to continue the transmission of
					traditional Chinese martial culture.
				</P>

				<H2>Martial Philosophy</H2>
				<P>Central to Master Li's approach to martial education is the principle:</P>
				<blockquote className='my-6 border-l-4 border-secondary-500 pl-5'>
					<p className='text-xl md:text-2xl text-gray-800 mb-2'>
						Unifying Chan and martial practice; cultivating virtue through the study of
						martial arts.
					</p>
					<p className='italic text-gray-600 mb-1'>chán quán héyī, xí wǔ xiū dé</p>
					<p lang='zh' className='font-chinese text-3xl md:text-4xl text-secondary-600'>
						禅拳合一、习武修德
					</p>
				</blockquote>
				<P>
					Her philosophy emphasizes the cultivation of character alongside martial
					development, recognizing traditional martial arts as both a discipline of physical
					training and a vehicle for personal cultivation.
				</P>
				<P>
					Her dedication to traditional martial education is further expressed through her
					commitment to the integration of internal and external cultivation, the
					preservation of inherited martial knowledge, and the development of future
					generations of practitioners.
				</P>

				<H2>
					Relationship to Jing Wu Pai (<em>Jīng Wǔ Pài</em>, <span lang='zh'>京武派</span>)
				</H2>
				<P>
					<Link to='/lineage/raphael-smith' className='text-secondary-600 hover:underline'>
						Raphael "Ralph" Smith (Shǐ Lèfēi, 史乐飞)
					</Link>
					, founder of Jing Wu Pai (Jīng Wǔ Pài, 京武派) and a fifth-generation inheritor of Song-style
					Xingyiquan, is Master Li Yujie's third disciple.
				</P>
				<P>
					Their teacher-disciple relationship is documented in Chinese-language publications
					and historical recordings.
				</P>
				<P>
					In 2017, Smith presented the Jing Wu Method to Master Li as a pedagogical approach
					to the instruction and transmission of Song-style Xingyiquan. After hearing his
					approach, Master Li approved the methodology and agreed to affix her personal seal
					(yìnzhāng, 印章) to certificates issued by Jing Wu Pai.
				</P>
				<P>
					In 2019, Master Li granted Smith permission to open his own door and accept
					disciples (kāi mén shōu tú, 开门收徒), entrusting him with the responsibility of continuing the
					formal transmission of the lineage through Jing Wu Pai. Disciples formally admitted
					under Smith through the traditional Baishi (bài shī, 拜师) ceremony constitute the sixth
					generation of Song-style Xingyiquan within this branch of the lineage.
				</P>
				<P>
					Master Li's personal seal appears on both Jing Wu Pai's martial education
					certificates and its formal discipleship certificates, reflecting her approval of
					its pedagogical methodology and her authorization of its lineage transmission.
				</P>
				<P>
					Through this relationship, Jing Wu Pai represents both the continuity of
					Song-style Xingyiquan and the development of a distinct pedagogical tradition
					within its inherited lineage, extending its practice and study to an international
					community of martial artists.
				</P>
				<P>
					Master Li's teachings constitute an important part of the martial inheritance upon
					which Jing Wu Pai was established.
				</P>

				<H2>Legacy</H2>
				<P>
					Through decades of martial practice, competition, education, institutional
					service, and formal lineage transmission, Master Li Yujie has contributed
					substantially to the preservation and development of traditional Chinese martial
					arts.
				</P>
				<P>
					Her work encompasses the education of young practitioners, the development of
					competitive athletes, the professional advancement of martial arts instruction, and
					the transmission of Song-style Xingyiquan and Baguazhang to successive generations.
				</P>
				<P>
					Her continuing legacy is embodied not only in her professional distinctions and
					competitive achievements, but also in the students and disciples who carry forward
					the martial knowledge entrusted to her.
				</P>

				<H2>References and Historical Documentation</H2>
				<ol className='list-decimal pl-6 space-y-2 text-sm md:text-base marker:text-gray-500'>
					{REFERENCES.map((ref) => (
						<li key={ref.href} className='break-words'>
							{ref.source}.{' '}
							<a
								href={ref.href}
								target='_blank'
								rel='noopener noreferrer'
								className='text-secondary-600 hover:underline'
							>
								{ref.title}
							</a>
							{ref.note && <>{ref.note.startsWith('p.') ? ', ' : '. '}{ref.note}</>}.
						</li>
					))}
				</ol>

				<div className='mt-12 pt-8 border-t border-gray-200'>
					<Link
						to='/lineage'
						className='inline-flex items-center gap-1 text-secondary-600 hover:text-secondary-700'
					>
						<ArrowLeft className='w-4 h-4' /> Back to Lineage
					</Link>
				</div>
			</article>
		</div>
	);
};

export default LiYujiePage;
