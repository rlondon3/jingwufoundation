import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { SONG_SHIRONG_IMAGE, SONG_SHIRONG_PATH } from '../seo/routes';

/** Song Shirong's biography, at /lineage/song-shirong (also prerendered for crawlers). */

const lineage2 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1797274101/lineage_bg_gnsfee.jpg';

const P = ({ children }: { children: React.ReactNode }) => (
	<p className='mb-4'>{children}</p>
);

const H2 = ({ children }: { children: React.ReactNode }) => (
	<h2 className='text-2xl md:text-3xl font-bold text-gray-900 mt-12 mb-4'>
		{children}
	</h2>
);

const H3 = ({ children }: { children: React.ReactNode }) => (
	<h3 className='text-lg font-semibold text-secondary-600 mt-6 mb-2'>
		{children}
	</h3>
);

/** English (pinyin, characters), e.g. lofty virtue and extraordinary artistry (dé gāo yì jué, 德高艺绝) */
const Term: React.FC<{ en: string; zh: string; py: string }> = ({ en, zh, py }) => (
	<>
		{en} (<em>{py}</em>, <span lang='zh'>{zh}</span>)
	</>
);

const CLASSICS = [
	{ zh: '内功经', py: 'Nèigōng Jīng', en: 'Classic of Internal Training' },
	{
		zh: '纳卦经',
		py: 'Nàguà Jīng',
		en: 'Classic of Incorporating the Trigrams',
	},
	{ zh: '神运经', py: 'Shényùn Jīng', en: 'Classic of Spiritual Movement' },
	{ zh: '地龙经', py: 'Dìlóng Jīng', en: 'Classic of the Earth Dragon' },
];

const BackToLineage = () => (
	<Link
		to='/lineage'
		className='inline-flex items-center gap-1 text-secondary-600 hover:text-secondary-700'
	>
		<ArrowLeft className='w-4 h-4' /> Back to Lineage
	</Link>
);

const SongShirongPage = () => {
	// Opened from deep in /lineage: start at the top. (Braces matter: an effect
	// returning scrollTo's Promise crashes React when the page closes.)
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route={SONG_SHIRONG_PATH} />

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
						src={SONG_SHIRONG_IMAGE}
						alt='Song Shirong (宋世荣)'
						className='w-40 h-40 md:w-56 md:h-56 rounded-full object-cover object-[50%_45%] border-4 border-white/80 shadow-xl shrink-0'
					/>
					<div className='text-center md:text-left'>
						<h1 className='text-4xl md:text-5xl font-bold mb-2'>
							Song Shirong{' '}
							<span className='whitespace-nowrap'>
								(<em>Sòng Shìróng</em>, <span lang='zh' className='font-chinese'>宋世荣</span>)
							</span>
						</h1>
						<p className='text-lg md:text-xl text-white/90'>
							Founder of Song-style Xingyiquan
							<span className='hidden md:inline'> | </span>
							<br className='md:hidden' />
							1849–1927
						</p>
					</div>
				</motion.div>
			</div>

			{/* Biography */}
			<article className='max-w-3xl mx-auto px-4 sm:px-6 py-12 text-gray-700 leading-relaxed text-base md:text-lg'>
				<nav aria-label='Breadcrumb' className='text-sm mb-8'>
					<BackToLineage />
				</nav>

				<H2>The Man and His Martial Attainment</H2>
				<P>
					Song Shirong (1849–1927) was a prominent master of Xingyiquan and a
					disciple of Li Luoneng (<em>Lǐ Luònéng</em>, <span lang='zh'>李洛能</span>). Recognized as
					the founding figure of Song Style Xingyiquan, he distinguished himself
					among the Xingyiquan masters of his generation through his cultivation
					of softness, his profound understanding of internal training, and his
					ability to transform force with extraordinary subtlety.
				</P>
				<P>
					Historical accounts portray Song as a man whose martial attainment was
					matched by his personal character. Wu Xingu (<em>Wú Xīngǔ</em>, <span lang='zh'>吴心谷</span>) described him as
					possessing <Term en='lofty virtue and extraordinary artistry' zh='德高艺绝' py='dé gāo yì jué' />. His reputation rested not only upon his
					technical accomplishments but also upon his character as a teacher and
					an exemplar of the martial tradition.
				</P>
				<P>
					Among his peers, Song was particularly distinguished by his attainment
					of softness. Liu Weixiang (<em>Liú Wěixiáng</em>, <span lang='zh'>刘纬祥</span>), who
					received instruction from Guo Yunshen, Song Shirong, and Bai Xiyuan,
					is credited with characterizing the three masters through their
					respective strengths:
				</P>
				<blockquote className='my-6 border-l-4 border-secondary-500 bg-secondary-50/60 rounded-r-lg px-5 py-4'>
					<p className='text-lg text-gray-900'>
						The strength of Guo Yunshen, the softness of Song Shirong, and the
						ingenuity of Bai Xiyuan.
					</p>
					<p className='mt-2 text-gray-600 italic'>
						Guō Yúnshēn zhī lì, Sòng Shìróng zhī róu, Bái Xīyuán zhī qiǎo.
					</p>
					<p lang='zh' className='mt-2 text-gray-800'>
						郭云深之力，宋世荣之柔，白西园之巧。
					</p>
				</blockquote>
				<P>
					This distinction was echoed in later assessments of Xingyiquan.
					Writing in 1935, Tian Zhenfeng (<em>Tián Zhènfēng</em>, <span lang='zh'>田镇峰</span>)
					regarded Song as a benchmark for the attainment of soft Jin (<em>róujìn</em>,{' '}
					<span lang='zh'>柔劲</span>), identifying Sun Lutang as foremost
					among those who attained this quality after Song.
				</P>
				<P>
					The Xingyiquan instructional lectures associated with Baoding Middle
					School likewise characterized Song's boxing as profoundly adaptable
					and subtle, employing the expression{' '}
					<Term en='emptiness and fullness impossible to discern' zh='虚实莫测' py='xūshí mòcè' />.
				</P>
				<P>
					These descriptions suggest that Song's distinction lay not in softness
					as an absence of strength, but in his capacity to employ and transform
					force without allowing an opponent to readily discern its
					organization.
				</P>
				<P>
					Sun Lutang (<em>Sūn Lùtáng</em>, <span lang='zh'>孙禄堂</span>), in his work{' '}
					<em>Quanyi Shuzhen</em> (<em>Quányì Shùzhēn</em>, <span lang='zh'>《拳意述真》</span>),
					recorded accounts of Song's extraordinary physical and martial
					abilities. His descriptions of Song's Snake, Swallow, and Wildcat
					methods illustrate a practitioner whose command of the animal forms
					extended beyond their outward movements.
				</P>
				<P>
					Central to Sun's account was Song's attainment in{' '}
					<Term en='the investigation of the inherent nature of things' zh='格物' py='géwù' />. Song's practice of the animal forms was understood as an
					investigation into the qualities, capacities, and principles embodied
					by each animal, rather than merely the reproduction of its external
					appearance.
				</P>
				<P>
					Taken together, these historical accounts portray Song Shirong as a
					martial artist of exceptional technical refinement, intellectual
					depth, adaptability, and personal virtue. His reputation among other
					Xingyiquan practitioners was founded upon the subtlety of his skill
					and the depth of his understanding of the art.
				</P>

				<H2>His Contributions to Xingyiquan</H2>
				<P>
					Song Shirong's contribution to Xingyiquan is most clearly understood
					through the relationship he established between classical theory,
					internal cultivation, bodily organization, and martial application.
					His legacy, preserved through Song Style Xingyiquan, is distinguished
					by the systematic development of internal skill and its expression
					through the traditional curriculum of the art.
				</P>

				<H3>The Integration of the Internal Classics</H3>
				<P>
					One of the defining characteristics of Song Style Xingyiquan is the
					central position occupied by the internal classics, collectively known
					as the <Term en='Four Classics of Internal Training' zh='内功四经' py='Nèigōng Sìjīng' />:
				</P>
				<div className='my-6 overflow-x-auto rounded-lg border border-gray-200'>
					<table className='w-full text-left text-sm sm:text-base bg-white'>
						<thead className='bg-gray-50 text-gray-900'>
							<tr>
								<th scope='col' className='px-4 py-2 font-semibold'>
									Classic
								</th>
								<th scope='col' className='px-4 py-2 font-semibold'>
									Pinyin and Chinese
								</th>
							</tr>
						</thead>
						<tbody className='divide-y divide-gray-200 text-gray-700'>
							{CLASSICS.map((c) => (
								<tr key={c.zh}>
									<td className='px-4 py-2 text-gray-900'>{c.en}</td>
									<td className='px-4 py-2 whitespace-nowrap'>
										<em>{c.py}</em>, <span lang='zh'>{c.zh}</span>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
				<P>
					The significance of these texts within Song Style lies not simply in
					their preservation, but in their integration into the training methods
					of Xingyiquan.
				</P>
				<P>
					Later historical accounts describe Song instructing Sun Lutang in the
					principles of the Neigong Jing and the cultivation of{' '}
					<Term en='refining Shen and returning to emptiness' zh='炼神还虚' py='liàn shén huán xū' />.
				</P>
				<P>
					Within the Song Style tradition, the classics provide a theoretical
					foundation for the organization of the body, the cultivation and
					employment of Jin, and the development of martial skill. Their
					principles are expressed through standing practice, stepping,
					individual boxing methods, routines, and combative application.
				</P>
				<P>
					Song's legacy in this respect is the preservation of a relationship
					between classical knowledge and physical attainment, wherein the
					literature of the art informs its practice rather than existing
					independently of it.
				</P>

				<div className='mt-12 pt-8 border-t border-gray-200'>
					<BackToLineage />
				</div>
			</article>
		</div>
	);
};

export default SongShirongPage;
