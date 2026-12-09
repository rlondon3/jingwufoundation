import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
	BookOpen,
	Mic,
	ExternalLink,
	Play,
	ChevronDown,
	ChevronUp,
	HelpCircle,
	Layers,
	Ruler,
} from 'lucide-react';
const lineage =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240645/lineage_mkdizr.jpg';
const raphael =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240661/raphael_sjmirm.jpg';
const lily =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240652/lily_yvxeok.jpg';
const kungfu2009 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753075064/course-thumbnails/mxeukqbomqpkcozudcum.webp';
const kungfu2010 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753074747/course-thumbnails/vu7pkqh53pvjcpeyed2m.webp';
import podcastsData from '../data/podcasts.json';
import Seo from '../components/seo/Seo';

/** Key credentials, shown on Raphael's card */
const RAPHAEL_CREDENTIALS = [
	'5th Duan, Chinese Wushu Association (中国武术协会), 2012',
	'Fifth-generation inheritor of Song-style Xingyiquan (宋氏形意拳)',
	'Third disciple (老三) of Master Li Yujie (李雨洁), accepted 2011',
	"Granted permission to open his own door and accept disciples (开门收徒), 2019: the only one of Master Li's disciples to extend the lineage to the sixth generation",
	'Gold medals in Xingyiquan empty hand and weapons, Beijing International Wushu Cup, 2012',
	'Chen-style Taijiquan Practical Method under Jeong Won-il (정원일), 2014–2018',
];

interface RecordEntry {
	year?: string;
	text: string;
}

/** Full record, shown with Raphael's full biography */
const RAPHAEL_RECORD: { heading: string; entries: RecordEntry[] }[] = [
	{
		heading: 'Competition record',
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
		heading: 'Rank and honors',
		entries: [
			{ year: '2013', text: "Invited to give a master's demonstration at the founding of the Tianjin Xingyiquan Research Association" },
			{ year: '2012', text: '5th Duan, awarded by the Chinese Wushu Association (中国武术协会)' },
			{ year: '2010', text: 'Honorary member, Malaysian Wushu Association' },
		],
	},
	{
		heading: 'Media and publications',
		entries: [
			{ year: '2010', text: "Focus Dalian magazine: featured as the city's wushu champion" },
			{ year: '2010', text: 'CCTV (Dalian): feature on his life and teaching wushu in China' },
			{ year: '2010', text: 'Global Wushu magazine (Beijing): feature' },
			{ year: '2007', text: 'Dalian newspaper: feature on his life and wushu training in Dalian' },
			{ year: '2006', text: 'Dalian newspaper: presenting an award to city officials on Taiji Day' },
			{ text: 'Published writer for Kung Fu Tai Chi magazine' },
			{ text: 'Model for Feiyue martial arts shoes and Tiger Claw martial arts apparel' },
		],
	},
];

const FullRecord = () => (
	<div className='mt-6 space-y-5'>
		{RAPHAEL_RECORD.map(({ heading, entries }) => (
			<section key={heading}>
				<h5 className='font-semibold text-gray-900 text-sm mb-2'>{heading}</h5>
				<ul className='space-y-1 text-sm text-gray-700 leading-relaxed'>
					{entries.map(({ year, text }) => (
						<li key={text} className='flex gap-3'>
							<span className='w-10 shrink-0 text-gray-500 tabular-nums'>{year ?? ''}</span>
							<span>{text}</span>
						</li>
					))}
				</ul>
			</section>
		))}
	</div>
);

interface Leader {
	name: string;
	chineseName?: string;
	fullDescription: string;
}

/** Full biography, in the page (not a pop-up) so it has a place to go and
 * works without JavaScript. */
const Biography = ({
	leader,
	id,
	children,
}: {
	leader: Leader;
	id: string;
	children?: React.ReactNode;
}) => (
	<details id={id} className='group'>
		<summary className='inline-flex items-center gap-2 text-primary-600 hover:text-primary-700 font-medium transition-colors text-sm cursor-pointer list-none [&::-webkit-details-marker]:hidden'>
			<span className='group-open:hidden'>Read full biography{children ? ' and record' : ''}</span>
			<span className='hidden group-open:inline'>Hide biography</span>
			<ChevronDown aria-hidden='true' className='w-4 h-4 group-open:rotate-180 transition-transform' />
		</summary>
		<div className='mt-4'>
			{leader.chineseName && (
				<p lang='zh' className='text-gray-600 mb-3'>
					{leader.chineseName}
				</p>
			)}
			{leader.fullDescription
				.split('\n')
				.filter((line) => line.trim())
				.map((paragraph, index) => (
					<p key={index} className='mb-3 text-gray-700 text-sm leading-relaxed whitespace-pre-line'>
						{paragraph}
					</p>
				))}
			{children}
		</div>
	</details>
);

const AboutPage: React.FC = () => {
	const [expandedPodcasts, setExpandedPodcasts] = useState<Set<number>>(
		new Set()
	);

	const leadershipData = {
		raphael: {
			name: 'Raphael Smith',
			chineseName: '史乐飞 (Shǐ Lèfēi)',
			title: 'Director & Head Instructor',
			image: raphael,
			shortDescription:
				'Raphael Smith is a dedicated martial arts scholar and practitioner with over two decades of experience in Chinese internal martial arts. As the founder and director of the Jing Wu Foundation, he has devoted his career to preserving and transmitting authentic traditional knowledge through rigorous research and practical application.',
			fullDescription: `Raphael Smith, known in Chinese as 史乐飞 (Shǐ Lèfēi), is a lifelong martial artist. Raphael's martial path spans more than two decades across China, Korea, and the United States. He began his formal training in 1999, and professional training in 2005 in Dalian, China, where he immersed himself in traditional martial systems including:

• Chen-style Taijiquan (陈氏太极拳)
• Dongbei Mizong Quan (东北秘踪拳)
• Xingyiquan (形意拳)

In 2011, after years of committed training, he was formally accepted as the third disciple (老三) of Li Yujie (李雨洁) in Song-style Xingyiquan (宋氏形意拳), based in Beijing. This direct transmission placed him within an unbroken lineage of one of the most refined internal martial arts systems in China.

From 2011 to 2015, Raphael expanded his training into the world of combat sports, studying submission wrestling, Brazilian Jiu-Jitsu, Muay Thai, and boxing. In 2013, after attending a Muay Thai camp in Thailand, he briefly joined China Top Team, China's premier MMA organization. While unique hurdles prevented his pursuit in  amateur or professional competition, this phase significantly sharpened his understanding of applied martial strategy and body mechanics.

In 2014, Raphael relocated to Jeju Island, South Korea, where he recommitted himself to internal practice. He frequently traveled to Seoul and trained directly under Jeong Won-il (정원일 / 郑远一) in the Chen Style Taijiquan Practical Method (实用拳法) for over four years, setting aside combat sports to pursue deeper internal development.

From 2018 to 2021, he returned to China to continue his studies with his Song-style teacher, diving deep into Song-style Xingyiquan's internal system—Pan Gen (盘根)—and weapon training in the Big Spear (大枪) and Deerhorn Sabers (麟角刀). During this time, he began visiting prominent masters of Xingyiquan (形意拳) and Taijiquan (太极拳) with the goal of understanding the oral traditions and handed-down curricula as they related to lineages that preserved practical neigong (内功)—the internal training methods that teach the body to stay connected under pressure and to receive and redirect an opponent's force.

In the years that followed, Raphael formally accepted his first disciples in Beijing; extending the Song-style Xingyiquan lineage under Li Yujie into the 6th generation.

He currently teaches through the Jing Wu Foundation, offering instruction in:
• Song-style Xingyiquan (宋氏形意拳)
• Chen-style Practical Method Taijiquan (实用拳法)
• Neigong and traditional weapons
• Chinese wrestling and internal striking methods

Classes are available both in-person in Shasta County and Sacramento, California.`,
		},
		chang: {
			name: 'Chang Linglin',
			title: 'CFO & Chinese Culture Director',
			image: lily,
			shortDescription:
				"Chang Linglin brings invaluable expertise in Chinese culture and language to the Jing Wu Foundation. As CFO and Chinese Culture Director, she ensures that our programs maintain authentic cultural context while managing the foundation's financial operations with precision and integrity.",
			fullDescription:
				"Chang Linglin's leadership ensures that our educational programs honor traditional Chinese values while remaining accessible to Western practitioners. Her deep understanding of Chinese philosophy, language, and cultural nuances provides essential guidance for accurate translation and interpretation of classical texts.",
		},
	};

	// Animation variants
	const cardVariants = {
		hidden: {
			opacity: 0,
			scale: 0.8,
			y: 50,
		},
		visible: {
			opacity: 1,
			scale: 1,
			y: 0,
			transition: {
				duration: 0.8,
				ease: 'easeOut',
			},
		},
		hover: {
			scale: 1.05,
			y: -10,
			transition: {
				duration: 0.3,
				ease: 'easeInOut',
			},
		},
	};

	const leadershipVariants = {
		hidden: {
			opacity: 0,
			scale: 0.8,
			y: 50,
		},
		visible: {
			opacity: 1,
			scale: 1,
			y: 0,
			transition: {
				duration: 0.8,
				ease: 'easeOut',
			},
		},
	};

	const getSlideInLeft = () => ({
		hidden: {
			opacity: 0,
			x: 0,
			y: 60,
			scale: 0.9,
		},
		visible: {
			opacity: 1,
			x: 0,
			y: 0,
			scale: 1,
			transition: {
				duration: 1,
				ease: 'easeOut',
			},
		},
	});

	const getSlideInRight = () => ({
		hidden: {
			opacity: 0,
			x: 0,
			y: 60,
			scale: 0.9,
		},
		visible: {
			opacity: 1,
			x: 0,
			y: 0,
			scale: 1,
			transition: {
				duration: 1,
				ease: 'easeOut',
			},
		},
	});

	const fadeInUp = {
		hidden: {
			opacity: 0,
			y: 60,
			scale: 0.95,
		},
		visible: {
			opacity: 1,
			y: 0,
			scale: 1,
			transition: {
				duration: 0.8,
				ease: 'easeOut',
			},
		},
	};

	const staggerContainer = {
		hidden: { opacity: 0 },
		visible: {
			opacity: 1,
			transition: {
				staggerChildren: 0.2,
				delayChildren: 0.1,
			},
		},
	};

	const togglePodcastExpanded = (index: number) => {
		setExpandedPodcasts((prev) => {
			const newSet = new Set(prev);
			if (newSet.has(index)) {
				newSet.delete(index);
			} else {
				newSet.add(index);
			}
			return newSet;
		});
	};

	const shouldTruncatePodcast = (text: string, maxLength: number = 120) => {
		return text.length > maxLength;
	};


	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route='/about' />
			{/* Hero Section */}
			<div className='relative h-96 overflow-hidden'>
				<div
					className='absolute inset-0 bg-cover bg-no-repeat'
					style={{
						backgroundImage: `url(${lineage})`,
						backgroundPosition: 'center 15%',
					}}
				/>
				<div className='absolute inset-0 bg-black/75' />

				<div className='relative h-full flex items-center justify-center'>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8 }}
						className='text-center text-white'
					>
						<h1 className='text-4xl md:text-5xl font-bold mb-4'>About Us</h1>
						<p className='text-xl text-white/90 max-w-2xl mx-auto'>
							Exploring human potential through authentic practice and rigorous
							research
						</p>
					</motion.div>
				</div>
			</div>

			{/* Main Content */}
			<div className='max-w-screen-2xl mx-auto px-4 py-12'>
				<div className='grid grid-cols-1 lg:grid-cols-4 gap-8'>
					{/* About Section */}
					<div className='lg:col-span-3'>
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.8, delay: 0.2 }}
							className='bg-white rounded-xl shadow-lg p-8 mb-8'
						>
							<div className='flex items-center justify-between mb-6'>
								<h2 className='text-2xl font-bold text-gray-900'>
									About the Jing Wu Foundation
								</h2>
								<div className='flex items-center gap-2 text-sm text-gray-600'>
									<BookOpen className='w-4 h-4' />
									<span>Our Story</span>
								</div>
							</div>

							{/* About Content */}
							<div className='space-y-8'>
								<motion.div
									initial={{ opacity: 0, y: 20 }}
									whileInView={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.8 }}
									viewport={{ once: true }}
								>
									<p className='text-gray-700 leading-relaxed text-lg'>
										The Jing Wu Foundation stands as a beacon of authentic
										Chinese martial arts education, dedicated to preserving and
										transmitting the profound wisdom of internal martial arts
										through rigorous research and authentic practice. Our
										approach bridges ancient wisdom with modern understanding,
										ensuring that traditional knowledge is not lost but rather
										enhanced and made accessible to contemporary practitioners.
									</p>
								</motion.div>

								{/* Two-Column Content */}
								<div className='grid grid-cols-1 md:grid-cols-2 gap-8'>
									<motion.div
										variants={getSlideInLeft()}
										initial='hidden'
										whileInView='visible'
										viewport={{ once: true }}
										className='space-y-4'
									>
										<h3 className='text-xl font-semibold text-gray-900 mb-4'>
											Our Origin Story
										</h3>
										<p className='text-gray-600 leading-relaxed'>
											Founded by martial arts scholar and practitioner Raphael
											Smith, the Jing Wu Foundation emerged from a deep
											commitment to preserving the authentic transmission of
											Chinese internal martial arts. Through decades of study
											under traditional masters and extensive research into
											classical texts, we've developed a unique approach that
											honors traditional methods while making them accessible to
											modern practitioners.
										</p>
									</motion.div>

									<motion.div
										variants={getSlideInRight()}
										initial='hidden'
										whileInView='visible'
										viewport={{ once: true }}
										className='space-y-4'
									>
										<h3 className='text-xl font-semibold text-gray-900 mb-4'>
											The Jing Wu Method
										</h3>
										<div className='space-y-4'>
											<div className='flex items-start gap-3'>
												<HelpCircle aria-hidden='true' className='w-8 h-8 shrink-0 text-secondary-500 mt-1' />
												<div>
													<h4 className='font-medium text-gray-900'>
														Questioning
													</h4>
													<p className='text-sm text-gray-600'>
														We encourage deep inquiry into the principles and
														applications of each technique.
													</p>
												</div>
											</div>
											<div className='flex items-start gap-3'>
												<Layers aria-hidden='true' className='w-8 h-8 shrink-0 text-secondary-500 mt-1' />
												<div>
													<h4 className='font-medium text-gray-900'>
														Scaffolding
													</h4>
													<p className='text-sm text-gray-600'>
														Progressive learning structures that build
														understanding step by step.
													</p>
												</div>
											</div>
											<div className='flex items-start gap-3'>
												<Ruler aria-hidden='true' className='w-8 h-8 shrink-0 text-secondary-500 mt-1' />
												<div>
													<h4 className='font-medium text-gray-900'>
														Standardizing
													</h4>
													<p className='text-sm text-gray-600'>
														Consistent methods that preserve authentic
														transmission across generations.
													</p>
												</div>
											</div>
										</div>
									</motion.div>
								</div>

								{/* Leadership Team */}
								<motion.div
									initial={{ opacity: 0, y: 20 }}
									whileInView={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.8 }}
									viewport={{ once: true }}
									className='mt-12'
								>
									<h3 className='text-2xl font-bold text-gray-900 mb-8 text-center'>
										Leadership Team
									</h3>
									<div className='grid grid-cols-1 md:grid-cols-2 gap-8'>
										{/* Raphael Smith */}
										<motion.div
											variants={leadershipVariants}
											initial='hidden'
											whileInView='visible'
											viewport={{ once: true }}
											className='bg-gray-50 rounded-lg p-6'
										>
											<div className='flex items-center gap-4 mb-4'>
												<img
													src={leadershipData.raphael.image}
													alt={leadershipData.raphael.name}
													className='w-16 h-16 rounded-full object-cover'
												/>
												<div>
													<h4 className='font-bold text-gray-900'>
														{leadershipData.raphael.name}
													</h4>
													<p className='text-sm text-gray-600'>
														{leadershipData.raphael.title}
													</p>
												</div>
											</div>
											<div>
												<p className='text-gray-700 text-sm leading-relaxed mb-4'>
													{leadershipData.raphael.shortDescription}
												</p>
												<h5 className='font-semibold text-gray-900 text-sm mb-2'>
													Credentials
												</h5>
												<ul className='text-gray-700 text-sm leading-relaxed space-y-1 mb-4 list-disc pl-5'>
													{RAPHAEL_CREDENTIALS.map((item) => (
														<li key={item}>{item}</li>
													))}
													<li>
														Lineage and teaching permission documented on{' '}
														<Link to='/lineage/li-yujie' className='text-secondary-600 hover:underline'>
															Master Li Yujie's page
														</Link>
													</li>
												</ul>
												<Biography leader={leadershipData.raphael} id='bio-raphael'>
													<FullRecord />
												</Biography>
											</div>
										</motion.div>

										{/* Chang Linglin */}
										<motion.div
											variants={leadershipVariants}
											initial='hidden'
											whileInView='visible'
											viewport={{ once: true }}
											className='bg-gray-50 rounded-lg p-6'
										>
											<div className='flex items-center gap-4 mb-4'>
												<img
													src={leadershipData.chang.image}
													alt={leadershipData.chang.name}
													className='w-16 h-16 rounded-full object-cover'
												/>
												<div>
													<h4 className='font-bold text-gray-900'>
														{leadershipData.chang.name}
													</h4>
													<p className='text-sm text-gray-600'>
														{leadershipData.chang.title}
													</p>
												</div>
											</div>
											<div>
												<p className='text-gray-700 text-sm leading-relaxed mb-4'>
													{leadershipData.chang.shortDescription}
												</p>
												<Biography leader={leadershipData.chang} id='bio-chang' />
											</div>
										</motion.div>
									</div>
								</motion.div>

								{/* Media & Publications Section */}
								<motion.div
									initial={{ opacity: 0, y: 20 }}
									whileInView={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.8 }}
									viewport={{ once: true }}
									className='mt-12'
								>
									<h3 className='text-2xl font-bold text-gray-900 mb-8 text-center'>
										Media & Publications
									</h3>
									<p className='text-center text-gray-600 mb-12 max-w-3xl mx-auto'>
										Our founder has shared expertise through various media
										outlets:
									</p>

									{/* Podcast Appearances Subsection */}
									<div className='mb-16'>
										<h4 className='text-xl font-semibold text-gray-900 mb-6'>
											Podcast Appearances
										</h4>
										<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
											{podcastsData.podcasts.map((podcast, index) => (
												<motion.div
													key={index}
													variants={cardVariants}
													initial='hidden'
													whileInView='visible'
													viewport={{ once: true }}
													className={`bg-gray-50 rounded-lg p-6 hover:shadow-md transition-all duration-300 flex flex-col ${
														expandedPodcasts.has(index) ? 'shadow-lg' : ''
													}`}
												>
													<div className='flex items-start gap-3 mb-4'>
														<div className='flex-shrink-0'>
															{podcast.platform === 'Apple Podcasts' && (
																<div className='w-10 h-10 bg-gray-900 rounded-lg flex items-center justify-center'>
																	<Mic className='w-5 h-5 text-white' />
																</div>
															)}
															{podcast.platform === 'YouTube' && (
																<div className='w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center'>
																	<Play className='w-5 h-5 text-white' />
																</div>
															)}
															{podcast.platform === 'Spotify' && (
																<div className='w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center'>
																	<Mic className='w-5 h-5 text-white' />
																</div>
															)}
														</div>
														<div className='flex-1 min-w-0'>
															<h4 className='font-semibold text-gray-900 text-sm leading-tight'>
																{podcast.name}
															</h4>
															<p className='text-xs text-gray-500 mt-1'>
																{podcast.episode}
															</p>
														</div>
													</div>

													<div className='flex-1 mb-4'>
														{/* Whole text is always in the page; long ones are cut short
														    on screen only, so nothing reads as stopping mid-sentence */}
														<p
															id={`podcast-${index}`}
															className={`text-gray-600 text-sm leading-relaxed ${
																expandedPodcasts.has(index) ? '' : 'line-clamp-3'
															}`}
														>
															{podcast.description}
														</p>

														{shouldTruncatePodcast(podcast.description) && (
															<button
																type='button'
																aria-expanded={expandedPodcasts.has(index)}
																aria-controls={`podcast-${index}`}
																onClick={() => togglePodcastExpanded(index)}
																className='flex items-center gap-1 text-secondary-600 hover:text-secondary-800 text-sm font-medium transition-colors mt-2'
															>
																{expandedPodcasts.has(index) ? (
																	<>
																		Read less
																		<ChevronUp className='w-3 h-3' />
																	</>
																) : (
																	<>
																		Read more
																		<ChevronDown className='w-3 h-3' />
																	</>
																)}
															</button>
														)}
													</div>

													<div className='flex justify-end mt-auto'>
														<a
															href={podcast.url}
															target='_blank'
															rel='noopener noreferrer'
															className='inline-flex items-center gap-1 text-secondary-600 hover:text-secondary-800 text-sm font-medium transition-colors'
														>
															Listen
															<ExternalLink className='w-3 h-3' />
														</a>
													</div>
												</motion.div>
											))}
										</div>
									</div>

									{/* Published Articles Subsection */}
									<div>
										<h4 className='text-xl font-semibold text-gray-900 mb-6'>
											Published Articles
										</h4>
										<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
											<motion.div
												variants={cardVariants}
												initial='hidden'
												whileInView='visible'
												viewport={{ once: true }}
												className='bg-gray-50 rounded-lg p-6 hover:shadow-md transition-shadow'
											>
												<div className='flex items-start gap-4'>
													<img
														src={kungfu2009}
														alt='Kung Fu Tai Chi Magazine 2009 Article'
														className='w-20 h-24 object-cover rounded-lg border-2 border-gray-200'
													/>
													<div className='flex-1'>
														<h5 className='font-semibold text-gray-900 mb-2'>
															Kung Fu Tai Chi Magazine
														</h5>
														<p className='text-sm text-gray-700 mb-3'>
															Get Back to Basics: Stance Work
														</p>
														<p className='text-xs text-gray-500'>
															2009 Publication
														</p>
													</div>
												</div>
											</motion.div>

											<motion.div
												variants={cardVariants}
												initial='hidden'
												whileInView='visible'
												viewport={{ once: true }}
												className='bg-gray-50 rounded-lg p-6 hover:shadow-md transition-shadow'
											>
												<div className='flex items-start gap-4'>
													<img
														src={kungfu2010}
														alt='Kung Fu Tai Chi Magazine 2010 Article'
														className='w-20 h-24 object-cover rounded-lg border-2 border-gray-200'
													/>
													<div className='flex-1'>
														<h5 className='font-semibold text-gray-900 mb-2'>
															Kung Fu Tai Chi Magazine
														</h5>
														<p className='text-sm text-gray-700 mb-3'>
															Taiji vs. Xingyi
														</p>
														<p className='text-xs text-gray-500'>
															2010 Publication
														</p>
													</div>
												</div>
											</motion.div>
										</div>
									</div>
								</motion.div>

								{/* Research Approach */}
								{/*
								<motion.div
									initial={{ opacity: 0, y: 20 }}
									whileInView={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.8 }}
									viewport={{ once: true }}
									className='mt-12 pt-12 border-t border-gray-200'
								>
									<h3 className='text-2xl font-bold text-gray-900 mb-8 text-center'>
										Preservation of Traditional Chinese Internal Martial Arts
									</h3>
									<div className='grid grid-cols-1 md:grid-cols-3 gap-8'>
										<motion.div
											variants={cardVariants}
											initial='hidden'
											whileInView='visible'
											viewport={{ once: true }}
											className='text-center p-6 bg-gray-50 rounded-lg'
										>
											<div className='inline-flex items-center justify-center w-16 h-16 bg-secondary-500 text-white rounded-full mb-4'>
												<Scroll className='w-8 h-8' />
											</div>
											<h4 className='text-lg font-semibold text-gray-900 mb-3'>
												Linguistic Analysis & Classical Context
											</h4>
											<p className='text-gray-600 text-sm leading-relaxed'>
												We examine original Chinese texts and terminology to
												understand the authentic meaning and context of
												traditional practices, ensuring accurate transmission of
												knowledge across cultural and linguistic boundaries.
											</p>
										</motion.div>

										<motion.div
											variants={cardVariants}
											initial='hidden'
											whileInView='visible'
											viewport={{ once: true }}
											className='text-center p-6 bg-gray-50 rounded-lg'
										>
											<div className='inline-flex items-center justify-center w-16 h-16 bg-secondary-500 text-white rounded-full mb-4'>
												<Users className='w-8 h-8' />
											</div>
											<h4 className='text-lg font-semibold text-gray-900 mb-3'>
												Lineage Documentation & Oral Transmission
											</h4>
											<p className='text-gray-600 text-sm leading-relaxed'>
												We carefully document and preserve the oral traditions
												and lineage knowledge passed down through generations of
												masters, maintaining the integrity of traditional
												transmission methods.
											</p>
										</motion.div>

										<motion.div
											variants={cardVariants}
											initial='hidden'
											whileInView='visible'
											viewport={{ once: true }}
											className='text-center p-6 bg-gray-50 rounded-lg'
										>
											<div className='inline-flex items-center justify-center w-16 h-16 bg-secondary-500 text-white rounded-full mb-4'>
												<Brain className='w-8 h-8' />
											</div>
											<h4 className='text-lg font-semibold text-gray-900 mb-3'>
												Objective Measurement & Translation
											</h4>
											<p className='text-gray-600 text-sm leading-relaxed'>
												We develop systematic approaches to measure and
												translate traditional concepts into modern
												understanding, making ancient wisdom accessible to
												contemporary practitioners.
											</p>
										</motion.div>
									</div>
								</motion.div>
								*/}
							</div>
						</motion.div>
					</div>

					{/* Sidebar */}
					<div className='lg:col-span-1'>
						<motion.div
							initial={{ opacity: 0, x: 20 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ duration: 0.8, delay: 0.4 }}
							className='bg-white rounded-xl shadow-lg p-6 sticky top-6'
						>
							<h3 className='text-xl font-bold text-gray-900 mb-4'>
								Quick Links
							</h3>

							<div className='space-y-4'>
								<Link
									to='/classes'
									className='block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors'
								>
									<h4 className='font-medium text-gray-900'>Classes</h4>
									<p className='text-sm text-gray-600'>
										Join our regular training sessions
									</p>
								</Link>

								<Link
									to='/app'
									className='block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors'
								>
									<h4 className='font-medium text-gray-900'>E-Learning</h4>
									<p className='text-sm text-gray-600'>
										Access our online platform
									</p>
								</Link>

								<Link
									to='/articles'
									className='block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors'
								>
									<h4 className='font-medium text-gray-900'>Articles</h4>
									<p className='text-sm text-gray-600'>
										Read our latest articles
									</p>
								</Link>
							</div>

							<div className='mt-8 pt-6 border-t border-gray-200'>
								<h4 className='font-semibold text-gray-900 mb-2'>
									Contact Information
								</h4>
								<div className='space-y-2 text-sm text-gray-600'>
									<p>Email: admin@jingwupai.org</p>
									<p>Phone: (916) 707-4373</p>
									<p>Location: Shasta Lake, CA</p>
								</div>
							</div>
						</motion.div>
					</div>
				</div>
			</div>

			{/* Vision Section - Full Width */}
			<div className='bg-gray-100 py-16'>
				<div className='max-w-7xl mx-auto px-4'>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						whileInView={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8 }}
						viewport={{ once: true }}
						className='text-center'
					>
						<h3 className='text-3xl font-bold text-gray-900 mb-8'>
							Our Vision
						</h3>
						<div className='max-w-4xl mx-auto'>
							<p className='text-gray-700 leading-relaxed text-lg mb-8'>
								We envision a world where the profound wisdom of Chinese
								internal martial arts is preserved, understood, and practiced
								with authenticity and depth. Our mission is to bridge the gap
								between ancient knowledge and modern understanding, ensuring
								that these invaluable traditions continue to flourish for future
								generations.
							</p>
							<motion.div
								initial={{ opacity: 0, scale: 0.8 }}
								whileInView={{ opacity: 1, scale: 1 }}
								transition={{ delay: 0.3, duration: 0.8 }}
								viewport={{ once: true }}
								className='text-center'
							>
								<p className='font-chinese text-3xl font-bold text-secondary-500 mb-4'>
									劲功之道
								</p>
								<p className='font-chinese text-gray-600 italic text-lg'>
									The Path of Internal Power Training
								</p>
							</motion.div>
						</div>
					</motion.div>
				</div>
			</div>

		</div>
	);
};

export default AboutPage;
