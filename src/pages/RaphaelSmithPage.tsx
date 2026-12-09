import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import Seo from '../components/seo/Seo';
import {
	DISCIPLE_COUNT,
	DISCIPLE_COUNT_AS_OF,
	RAPHAEL_CREDENTIALS,
	RAPHAEL_PATH,
	RAPHAEL_PORTRAIT,
	RAPHAEL_RECORD,
	TRAINING_SINCE,
	YEARS_TRAINING,
} from '../content/raphaelSmith';

const lineage2 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240646/lineage2_knxivv.jpg';

const H2 = ({ children }: { children: React.ReactNode }) => (
	<h2 className='text-2xl md:text-3xl font-bold text-gray-900 mt-12 mb-4'>{children}</h2>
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
const Zh = ({ children }: { children: React.ReactNode }) => <span lang='zh'>{children}</span>;

const RaphaelSmithPage = () => {
	// Opened from deep in /lineage or /about: start at the top.
	// Braces matter: an effect that returns anything but a function crashes React.
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route={RAPHAEL_PATH} />

			{/* Hero */}
			<div className='relative overflow-hidden'>
				<div
					className='absolute inset-0 bg-cover bg-center bg-no-repeat'
					style={{ backgroundImage: `url(${lineage2})` }}
				/>
				<div className='absolute inset-0 bg-black/70' />
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.8 }}
					className='relative max-w-5xl mx-auto px-4 py-16 md:py-20 flex flex-col md:flex-row items-center gap-8 md:gap-12 text-white'
				>
					<img
						src={RAPHAEL_PORTRAIT}
						alt='Raphael Smith (史乐飞)'
						className='w-40 h-40 md:w-56 md:h-56 rounded-full object-cover object-top border-4 border-white/80 shadow-xl shrink-0'
					/>
					<div className='text-center md:text-left'>
						<h1 className='text-4xl md:text-5xl font-bold mb-2'>
							Raphael Smith{' '}
							<span lang='zh' className='font-chinese whitespace-nowrap'>
								(史乐飞)
							</span>
						</h1>
						<p className='text-lg md:text-xl text-white/90'>
							Fifth-Generation Inheritor of Song-style Xingyiquan
							<span className='hidden md:inline'> | </span>
							<br className='md:hidden' />
							Founder of Jing Wu Pai (<Zh>京武派</Zh>)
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
					Raphael Smith, known in Chinese as <Zh>史乐飞</Zh> (Shǐ Lèfēi), is the founder and
					director of the Jing Wu Foundation (Jing Wu Pai, <Zh>京武派</Zh>) and a
					fifth-generation inheritor of Song-style Xingyiquan (<Zh>宋氏形意拳</Zh>). He began
					his formal martial arts training in {TRAINING_SINCE}, and his path since then spans{' '}
					{YEARS_TRAINING} years across China, Korea and the United States.
				</P>

				<H2>Credentials</H2>
				<List items={RAPHAEL_CREDENTIALS} />

				<H2>Training in Dalian</H2>
				<P>
					In 2005 he began professional training in Dalian, China, where he immersed himself
					in traditional martial systems including:
				</P>
				<List
					items={[
						<>
							Chen-style Taijiquan (<Zh>陈氏太极拳</Zh>)
						</>,
						<>
							Dongbei Mizong Quan (<Zh>东北秘踪拳</Zh>)
						</>,
						<>
							Xingyiquan (<Zh>形意拳</Zh>)
						</>,
					]}
				/>
				<P>
					From 2006 to 2009 he took gold medals at the Dalian City Wushu Festival in Mizong
					Quan, Taijiquan and Taiji weapons, and in 2009 at the Shenyang Provincial Wushu
					Championship. His full record is listed below.
				</P>

				<H2>Discipleship under Master Li Yujie</H2>
				<P>
					In 2011, after years of committed training, he was formally accepted as the third
					disciple (<Zh>老三</Zh>) of{' '}
					<Link to='/lineage/li-yujie' className='text-secondary-600 hover:underline'>
						Master Li Yujie (<Zh>李雨洁</Zh>)
					</Link>{' '}
					in Song-style Xingyiquan, based in Beijing. This direct transmission placed him
					within an unbroken lineage of one of the most refined internal martial arts systems
					in China.
				</P>

				<H2>Combat Sports</H2>
				<P>
					From 2011 to 2015, Raphael expanded his training into combat sports, studying
					submission wrestling, Brazilian Jiu-Jitsu, Muay Thai and boxing. In 2013, after
					attending a Muay Thai camp in Thailand, he briefly joined China Top Team, China's
					premier MMA organization. Although circumstances kept him from competing in
					MMA, this phase sharpened his understanding of applied
					martial strategy and body mechanics.
				</P>

				<H2>Chen-style Taijiquan Practical Method in Korea</H2>
				<P>
					In 2014, Raphael relocated to Jeju Island, South Korea, where he recommitted himself
					to internal practice. He frequently traveled to Seoul and trained directly under
					Jeong Won-il (<span lang='ko'>정원일</span> / <Zh>郑远一</Zh>) in the Chen-style
					Taijiquan Practical Method (<Zh>实用拳法</Zh>) for over four years, setting aside
					combat sports to pursue deeper internal development.
				</P>

				<H2>Return to Beijing</H2>
				<P>
					From 2018 to 2021, he returned to China to continue his studies with Master Li,
					going deep into Song-style Xingyiquan's internal system, Pan Gen (<Zh>盘根</Zh>), and
					weapon training in the Big Spear (<Zh>大枪</Zh>) and Lin-horn Sabers (
					<Zh>麟角刀</Zh>, línjiǎo dāo).
				</P>
				<P>
					During this time he began visiting prominent masters of Xingyiquan and Taijiquan to
					understand the oral traditions and handed-down curricula of lineages that preserved
					practical neigong (<Zh>内功</Zh>): the internal training methods that teach the body
					to stay connected under pressure and to receive and redirect an opponent's force.
				</P>

				<H2>Lineage and Disciples</H2>
				<P>
					In 2017, Raphael presented the Jing Wu Method to Master Li as a pedagogical approach
					to the instruction and transmission of Song-style Xingyiquan. Master Li approved
					the methodology and agreed to affix her personal seal (<Zh>印章</Zh>) to certificates
					issued by Jing Wu Pai.
				</P>
				<P>
					In 2019, Master Li granted him permission to open his own door and accept disciples
					(<Zh>开门收徒</Zh>). In 2020 he formally accepted his first disciple in Beijing,
					extending the Song-style Xingyiquan lineage under Li Yujie to the sixth generation.
					As of {DISCIPLE_COUNT_AS_OF}, {DISCIPLE_COUNT} disciples have entered his gate (
					<Zh>入门</Zh>).
				</P>

				<H2>Teaching</H2>
				<P>He teaches through the Jing Wu Foundation, offering instruction in:</P>
				<List
					items={[
						<>
							Song-style Xingyiquan (<Zh>宋氏形意拳</Zh>)
						</>,
						<>
							Chen-style Practical Method Taijiquan (<Zh>实用拳法</Zh>)
						</>,
						'Neigong and traditional weapons',
						'Internal striking methods',
					]}
				/>
				<P>
					<Link to='/classes' className='text-secondary-600 hover:underline'>
						Classes
					</Link>{' '}
					are available in person in Shasta County and Sacramento, California, and online
					through the E-Learning platform. His books are listed under{' '}
					<Link to='/publications' className='text-secondary-600 hover:underline'>
						Publications
					</Link>
					.
				</P>

				{RAPHAEL_RECORD.map(({ heading, entries }) => (
					<section key={heading}>
						<H2>{heading}</H2>
						<ul className='mb-4 space-y-2'>
							{entries.map(({ year, text }) => (
								<li key={text} className='flex gap-4'>
									<span className='w-24 shrink-0 text-gray-500 tabular-nums'>{year ?? ''}</span>
									<span>{text}</span>
								</li>
							))}
						</ul>
					</section>
				))}

				<div className='mt-12 pt-8 border-t border-gray-200 flex flex-wrap gap-6'>
					<Link
						to='/lineage'
						className='inline-flex items-center gap-1 text-secondary-600 hover:text-secondary-700'
					>
						<ArrowLeft className='w-4 h-4' /> Back to Lineage
					</Link>
					<Link to='/about' className='text-secondary-600 hover:text-secondary-700'>
						About the Jing Wu Foundation
					</Link>
				</div>
			</article>
		</div>
	);
};

export default RaphaelSmithPage;
