import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
	ArrowRight,
	Users,
	BookOpen,
	Scroll,
	Star,
	Trophy,
	Calendar,
	MapPin,
	X,
} from 'lucide-react';
import LineageChart from '../components/lineage/LineageChart';

// A real link (crawlable, opens in a new tab) with the button's motion
const MotionLink = motion.create(Link);
import Seo from '../components/seo/Seo';
const logo =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';
const lineage2 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1797274101/lineage_bg_gnsfee.jpg';
const sifuRalph =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1797274546/sifuRalph_sqpeng.jpg';
const SifuRalph2 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240649/SifuRalph2_lvsebv.jpg';
const SifuRalph3 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240650/SifuRalph3_shem5d.jpg';
const raphael =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240661/raphael_sjmirm.jpg';

/** Chinese in running text, in the site's Chinese font */
const Zh = ({ children }: { children: string }) => (
	<span lang='zh' className='font-chinese text-[1.15em] leading-none whitespace-nowrap'>
		{children}
	</span>
);

const LineagePage = () => {
	const [selectedImage, setSelectedImage] = useState<number | null>(null);
	const [showSongLineage, setShowSongLineage] = useState(true);
	const [showChenLineage, setShowChenLineage] = useState(true);

	const imageData = [
		{
			id: 1,
			name: 'Song Huchen',
			chineseName: '宋虎臣',
			years: '1881–1947',
			description:
				'Song Huchen became a key generational representative of the Song-style. He, alongside figures like Song Tielin, Ren Erqi, and Jia Yunga, were known as the "Four Pillars of the Song School" (宋门四大金刚).',
		},
		{
			id: 2,
			name: 'Li Xuzhou',
			chineseName: '李旭周',
			years: '1903–1962',
			description:
				'A disciple by Song Huchen. Known locally as the "Hero of Hedong" (津门河东大侠) or "Zhendongwa" (镇东洼), reflecting his martial prowess and reputation in the community.',
		},
		{
			id: 3,
			name: 'Xu Fanzeng',
			chineseName: '许繁曾',
			years: '1921–2004',
			description:
				'Studied Cheng-style Baguazhang under Cheng Youxin, son of Cheng Tinghua (one of Dong Haichuan\'s original students).\n\nLearned Song-style Xingyiquan directly from Li Xuzhou, and was regarded as a deeply skilled and loyal inheritor of the style. Regarded as a "Great Master of His Generation" (一代明师).\n\nHeld position of Vice President of the Beijing Xingyiquan Research Society',
		},
		{
			id: 4,
			name: 'Chen Fake',
			chineseName: '陈发科',
			years: '1887–1957',
			description:
				'Introduced Chen-style Taiji outside Chenjiagou.\n\nDeveloped and popularized new routines like the 83-form and 71-form cannon-fist, which remain standard today.',
		},
		{
			id: 5,
			name: 'Hong Junsheng',
			chineseName: '洪均生',
			years: '1907–1996',
			description:
				"Student of Chen Fake from 1930–1944 in Beijing.\n\nAuthored Chen-style Practical Methods, documenting and preserving Chen Fake's teachings, with publication completed in 1989 after years of work.",
		},
		{
			id: 6,
			name: 'Fan Dechen',
			chineseName: '范德臣',
			years: '1942–',
			description:
				"Hong Junsheng was deeply moved by Fan's discipline and later accepted Fan into his home, making him the only student Hong ever lived with while teaching.",
		},
	];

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

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route='/lineage' />
			{/* Hero Section */}
			<div className='relative h-96 overflow-hidden'>
				<div
					className='absolute inset-0 bg-cover bg-no-repeat'
					style={{
						backgroundImage: `url(${lineage2})`,
						backgroundPosition: 'center 12%', // keep the faces in view
					}}
				/>
				<div className='absolute inset-0 bg-black/60' />

				<div className='relative h-full flex items-center justify-center'>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8 }}
						className='text-center text-white'
					>
						<h1 className='text-4xl md:text-5xl font-bold mb-4'>Lineage</h1>
						<p className='text-xl text-white/90 max-w-2xl mx-auto'>
							Tracing the authentic transmission of internal martial arts from
							master to disciples
						</p>
					</motion.div>
				</div>
			</div>

			{/* Main Content */}
			<motion.div
				className='relative pt-12 pb-24 px-2 sm:px-4 lg:px-6 overflow-hidden'
				initial='hidden'
				animate='visible'
				variants={fadeInUp}
			>
				{/* Image Grid */}
				<motion.div
					className='max-w-7xl mx-auto'
					initial='hidden'
					animate='visible'
					variants={staggerContainer}
				>
					{/* Desktop Main Heading */}
					<motion.div
						variants={fadeInUp}
						className='hidden md:block text-center mb-12'
					>
						<h2 className='font-chinese text-8xl lg:text-9xl text-secondary-600 mb-3'>
							宗师
						</h2>
						<p className='text-2xl text-gray-600'>Ancestral Teachers</p>
					</motion.div>

					{/* First Row */}
					<motion.div
						className='hidden md:grid grid-cols-5 gap-1 lg:gap-8 mb-8 justify-items-center items-center px-4 lg:px-0'
						variants={fadeInUp}
					>
						<motion.div
							className='w-40 h-40 md:w-48 md:h-48 lg:w-56 lg:h-56 rounded-full overflow-hidden bg-gray-700 border-4 border-secondary-500/30 hover:border-secondary-500 transition-all duration-300 cursor-pointer'
							variants={cardVariants}
							whileHover='hover'
							onClick={() => setSelectedImage(1)}
						>
							<img
								src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753241101/IMG_4577_hqzewf.jpg'
								alt='Song Huchen'
								className='w-full h-full object-cover'
							/>
						</motion.div>
						<motion.div
							className='font-chinese text-6xl md:text-7xl text-secondary-500/40'
							variants={cardVariants}
						>
							形
						</motion.div>
						<motion.div
							className='w-40 h-40 md:w-48 md:h-48 lg:w-56 lg:h-56 rounded-full overflow-hidden bg-gray-700 border-4 border-secondary-500/30 hover:border-secondary-500 transition-all duration-300 cursor-pointer'
							variants={cardVariants}
							whileHover='hover'
							onClick={() => setSelectedImage(2)}
						>
							<img
								src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753241104/IMG_4575_zprimk.jpg'
								alt='Li Xuzhou'
								className='w-full h-full object-cover'
							/>
						</motion.div>
						<motion.div
							className='font-chinese text-6xl md:text-7xl text-secondary-500/40'
							variants={cardVariants}
						>
							意
						</motion.div>
						<motion.div
							className='w-40 h-40 md:w-48 md:h-48 lg:w-56 lg:h-56 rounded-full overflow-hidden bg-gray-700 border-4 border-secondary-500/30 hover:border-secondary-500 transition-all duration-300 cursor-pointer'
							variants={cardVariants}
							whileHover='hover'
							onClick={() => setSelectedImage(3)}
						>
							<img
								src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753241102/IMG_4578_wa2gql.jpg'
								alt='Xu Fanzeng'
								className='w-full h-full object-cover'
							/>
						</motion.div>
					</motion.div>

					{/* Second Row */}
					<motion.div
						className='hidden md:flex justify-between items-center w-full px-6 lg:px-16'
						variants={fadeInUp}
					>
						<motion.div
							className='font-chinese text-6xl md:text-7xl text-secondary-500/40'
							variants={cardVariants}
						>
							太
						</motion.div>
						<motion.div
							className='w-40 h-40 md:w-48 md:h-48 lg:w-56 lg:h-56 rounded-full overflow-hidden bg-gray-700 border-4 border-secondary-500/30 hover:border-secondary-500 transition-all duration-300 cursor-pointer'
							variants={cardVariants}
							whileHover='hover'
							onClick={() => setSelectedImage(4)}
						>
							<img
								src='https://res.cloudinary.com/dvao1isqe/image/upload/v1797273793/Chen_Fake_axanbm.png'
								alt='Chen Fake'
								className='w-full h-full object-cover'
							/>
						</motion.div>
						<motion.div
							className='w-40 h-40 md:w-48 md:h-48 lg:w-56 lg:h-56 rounded-full overflow-hidden bg-gray-700 border-4 border-secondary-500/30 hover:border-secondary-500 transition-all duration-300 cursor-pointer'
							variants={cardVariants}
							whileHover='hover'
							onClick={() => setSelectedImage(5)}
						>
							<img
								src='https://res.cloudinary.com/dvao1isqe/image/upload/v1797273848/hong_eqlvx8.png'
								alt='Hong Junsheng'
								className='w-full h-full object-cover'
							/>
						</motion.div>
						<motion.div
							className='w-40 h-40 md:w-48 md:h-48 lg:w-56 lg:h-56 rounded-full overflow-hidden bg-gray-700 border-4 border-secondary-500/30 hover:border-secondary-500 transition-all duration-300 cursor-pointer'
							variants={cardVariants}
							whileHover='hover'
							onClick={() => setSelectedImage(6)}
						>
							<img
								src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753241102/IMG_4579_vxt6ll.jpg'
								alt='Fan Dechen'
								className='w-full h-full object-cover object-left'
							/>
						</motion.div>
						<motion.div
							className='font-chinese text-6xl md:text-7xl text-secondary-500/40'
							variants={cardVariants}
						>
							极
						</motion.div>
					</motion.div>

					{/* Mobile Layout */}
					<motion.div
						className='md:hidden px-4'
						initial='hidden'
						animate='visible'
						variants={staggerContainer}
					>
						{/* Main Heading */}
						<motion.div
							variants={fadeInUp}
							className='text-center mb-8'
						>
							<h2 className='font-chinese text-4xl text-secondary-600 mb-2'>
								宗师
							</h2>
							<p className='text-lg text-gray-600'>Ancestral Teachers</p>
						</motion.div>

						<div className='grid grid-cols-2 gap-8'>
							{/* Xingyi Column */}
							<motion.div
								variants={fadeInUp}
								className='flex flex-col items-center'
							>
								<h3 className='font-chinese text-3xl text-secondary-500/70 text-center mb-6'>
									形意
								</h3>
								<div className='space-y-6'>
									{[
										{
											id: 1,
											src: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753241101/IMG_4577_hqzewf.jpg',
											alt: 'Song Huchen',
										},
										{
											id: 2,
											src: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753241104/IMG_4575_zprimk.jpg',
											alt: 'Li Xuzhou',
										},
										{
											id: 3,
											src: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753241102/IMG_4578_wa2gql.jpg',
											alt: 'Xu Fanzeng',
										},
									].map((image) => (
										<motion.div
											key={image.id}
											className='w-32 h-32 rounded-full overflow-hidden bg-gray-700 border-4 border-secondary-500/30 hover:border-secondary-500 transition-all duration-300 cursor-pointer mx-auto'
											variants={cardVariants}
											whileHover='hover'
											onClick={() => setSelectedImage(image.id)}
										>
											<img
												src={image.src}
												alt={image.alt}
												className='w-full h-full object-cover'
											/>
										</motion.div>
									))}
								</div>
							</motion.div>

							{/* Taiji Column */}
							<motion.div
								variants={fadeInUp}
								className='flex flex-col items-center'
							>
								<h3 className='font-chinese text-3xl text-secondary-500/70 text-center mb-6'>
									太极
								</h3>
								<div className='space-y-6'>
									{[
										{
											id: 4,
											src: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1797273793/Chen_Fake_axanbm.png',
											alt: 'Chen Fake',
										},
										{
											id: 5,
											src: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1797273848/hong_eqlvx8.png',
											alt: 'Hong Junsheng',
										},
										{
											id: 6,
											src: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753241102/IMG_4579_vxt6ll.jpg',
											alt: 'Fan Dechen',
										},
									].map((image) => (
										<motion.div
											key={image.id}
											className='w-32 h-32 rounded-full overflow-hidden bg-gray-700 border-4 border-secondary-500/30 hover:border-secondary-500 transition-all duration-300 cursor-pointer mx-auto'
											variants={cardVariants}
											whileHover='hover'
											onClick={() => setSelectedImage(image.id)}
										>
											<img
												src={image.src}
												alt={image.alt}
												className={`w-full h-full object-cover ${
													image.id === 6 ? 'object-left' : ''
												}`}
											/>
										</motion.div>
									))}
								</div>
							</motion.div>
						</div>
					</motion.div>
				</motion.div>

				{/* Divider */}
				<div className='flex justify-center mt-16'>
					<div className='w-full max-w-6xl h-1 bg-secondary-500/30'></div>
				</div>
			</motion.div>

			{/* Arts Overview Grid */}
			<div className='pb-16 px-2 sm:px-4 lg:px-6'>
				<div className='max-w-8xl mx-auto'>
					<motion.div
						className='text-center mb-16'
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={fadeInUp}
					>
						<h2 className='text-3xl md:text-4xl font-bold mb-4 text-gray-900'>
							The Internal Arts We Study
						</h2>
						<p className='text-xl text-gray-600 max-w-3xl mx-auto'>
							Each art offers a unique pathway to understanding internal power
							and human potential
						</p>
					</motion.div>

					<motion.div
						className='grid grid-cols-1 md:grid-cols-2 gap-12 max-w-7xl mx-auto'
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={staggerContainer}
					>
						{[
							{
								title: 'Song Style Xingyiquan',
								subtitle: 'The Art of Form and Intent',
								description:
									'Raphael Smith is a fifth-generation inheritor of Song-style Xingyiquan, founded by Song Shirong (1849–1927) in Taigu, Shanxi, and known for pairing its boxing with the Four Classics of Internal Work.',
								icon: <Trophy className='w-8 h-8 text-secondary-500' />,
								features: [
									'Animal Forms',
									'Five Elements',
									'Linear Power',
									'Mind-Body Unity',
								],
								videoId: 'oFDnPytpIZ8',
							},
							{
								title: 'Chen Style Taijiquan',
								subtitle: 'Practical Method',
								description:
									'Ancient art emphasizing the interplay of softness and hardness, combining martial application with health cultivation.',
								icon: <Star className='w-8 h-8 text-secondary-500' />,
								features: [
									'Yin/Yang Theory',
									'Spiral Power',
									'Health Benefits',
									'Practical Application',
								],
								videoId: 'j-p7gfqST2g',
							},
						].map((art, index) => (
							<motion.div
								key={index}
								className='bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-all duration-300'
								variants={cardVariants}
								whileHover='hover'
							>
								<div className='mb-4'>
									<h3 className='text-xl font-semibold text-gray-900'>
										{art.title}
									</h3>
									<p
										className={`text-secondary-600 text-sm ${
											art.title === 'Song Style Xingyiquan' ||
											art.title === 'Chen Style Taijiquan'
												? 'cursor-pointer hover:text-secondary-800 transition-colors'
												: ''
										}`}
										onClick={() => {
											if (art.title === 'Song Style Xingyiquan') {
												setShowSongLineage(!showSongLineage);
											} else if (art.title === 'Chen Style Taijiquan') {
												setShowChenLineage(!showChenLineage);
											}
										}}
									>
										{(art.title === 'Song Style Xingyiquan' && showSongLineage) ||
										(art.title === 'Chen Style Taijiquan' && showChenLineage)
											? art.subtitle
											: 'Back'}
									</p>
								</div>
								{art.title === 'Song Style Xingyiquan' && showSongLineage ? (
									<div className='space-y-6'>
										{/* Avatar Images */}
										<div className='flex justify-center space-x-8'>
											<Link
												to='/lineage/song-shirong'
												onClick={(e) => e.stopPropagation()}
												className='group block text-center'
											>
												<div className='w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden mb-3 mx-auto ring-2 ring-transparent group-hover:ring-secondary-500 transition'>
													<img
														src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753329436/songshirong_pyl41q.jpg'
														alt='Song Shirong'
														className='w-full h-full object-cover'
													/>
												</div>
												<p className='text-sm font-semibold text-gray-900 group-hover:text-secondary-600'>
													Song Shirong-宋世荣
												</p>
												<p className='text-xs text-gray-600'>
													(1849–1927) founder
												</p>
											</Link>
											<Link
												to='/lineage/li-yujie'
												onClick={(e) => e.stopPropagation()}
												className='group block text-center'
											>
												<div className='w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden mb-3 mx-auto ring-2 ring-transparent group-hover:ring-secondary-500 transition'>
													<img
														src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753329439/liyujie_ldckn4.webp'
														alt='Master Li Yujie'
														className='w-full h-full object-cover'
													/>
												</div>
												<p className='text-sm font-semibold text-gray-900 group-hover:text-secondary-600'>
													Li Yujie - 李雨洁
												</p>
												<p className='text-xs text-gray-600'>
													(1973 – ) Fourth-Generation Inheritor
												</p>
												<p className='text-xs text-secondary-600 mt-1 group-hover:underline'>
													Read biography
												</p>
											</Link>
										</div>

										{/* Lineage Description */}
										<div className='text-left text-gray-700 leading-relaxed'>
											<p className='mb-4'>
												Our foundation preserves an unbroken transmission from
												the originator of the system to the present day. The
												curriculum passed down through Li Yujie (李雨洁)
												reflects this authentic lineage and includes:
											</p>
											<ul className='mb-4 space-y-2 text-sm'>
												<li>
													• San Ti Shi (三体式) – Three-Body Standing Posture
												</li>
												<li>
													• Pan Gen Neigong (盘根内功) – Root-Drilling Internal
													Skill
												</li>
												<li>
													• Wuxing Quan (五行拳) – Five Element Fists: Pi (劈),
													Zuan (钻), Beng (崩), Pao (炮), Heng (横)
												</li>
												<li>• Shier Xing (十二形) – Twelve Animal Forms</li>
												<li>• Da Qiang (大枪) – 3.5-meter Long Spear</li>
												<li>• Linjiao Dao (麟角刀) – Lin-horn Sabers</li>
											</ul>
											<p>
												Song-style Xingyiquan (宋氏形意拳) is one of the most
												refined and internally complete branches of Chinese
												martial arts. It harmonizes philosophy, healing, combat
												strategy, and classical tradition into a cohesive and
												practical system, grounded in deep internal cultivation
												and preserved through strict generational lineage.
											</p>
										</div>
									</div>
								) : art.title === 'Chen Style Taijiquan' && showChenLineage ? (
									<div className='space-y-6'>
										{/* Avatar Images */}
										<div className='flex justify-center space-x-8'>
											<div className='text-center'>
												<div className='w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden mb-3 mx-auto'>
													<img
														src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753329436/chenwangting_uvrdbl.jpg'
														alt='Chen Wangting'
														className='w-full h-full object-cover'
													/>
												</div>
												<p className='text-sm font-semibold text-gray-900'>
													Chen Wangting - 陳王廷
												</p>
												<p className='text-xs text-gray-600'>
													(1580–1660) founder
												</p>
											</div>
											<div className='text-center'>
												<div className='w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden mb-3 mx-auto'>
													<img
														src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753331461/MasterJeong_pivfzu.jpg'
														alt='Master Jeong'
														className='w-full h-full object-cover'
													/>
												</div>
												<p className='text-sm font-semibold text-gray-900'>
													Jeong Won‑Il - 정원일
												</p>
												<p className='text-xs text-gray-600'>
													(Chinese name 郑远一) Direct student of Fan Dechen
												</p>
											</div>
										</div>

										{/* Lineage Description */}
										<div className='text-left text-gray-700 leading-relaxed'>
											<p className='mb-4'>
												Our foundation has been given permission to transmit Chen-style Taijiquan Practical Method (陳式太極拳 實用拳法), as passed down from Chen Fake (陳發科) through Hong Junsheng (洪均生), and maintained in Korea by Jeong Won-il (정원일 / 郑远一), a direct student of Fan Dechen (范德臣). This system preserves the original martial mechanics and internal logic of classical Chen Taiji and includes:
											</p>
											<ul className='mb-4 space-y-2 text-sm'>
												<li>
													• Zhan Zhuang (站桩) – Standing Meditation for Rooting and Structural Integrity
												</li>
												<li>
													• Zheng Fan Quan (正反圈) – Positive and Negative Circles for Silk-Reeling Mechanics
												</li>
												<li>
													• Yilu (一路) – First Routine: 81 Postures focusing on internal structure and rotation
												</li>
												<li>• Erlu (二路 / 炮锤) – Cannon Fist: explosive power (发劲 / Fajin) and martial strategy</li>
												<li>• Tui Shou (推手) – Push Hands: listening energy, structure testing, and application</li>
											</ul>
											<p>
												Chen-style Practical Method (陳式實用拳法) is a methodical and combat-effective system of internal martial arts. It emphasizes precise body mechanics, Yin–Yang separation, spiraling force, and structure-based movement. Rooted in tradition and refined through practical training, it offers one of the clearest paths to authentic internal skill.
											</p>
										</div>
									</div>
								) : (
									<>
										<p className='text-gray-600 mb-6'>{art.description}</p>

										{/* YouTube Video */}
										<div className='aspect-video rounded-lg overflow-hidden bg-black'>
											<iframe
												src={`https://www.youtube.com/embed/${art.videoId}`}
												title={`${art.title} demonstration`}
												frameBorder='0'
												allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
												allowFullScreen
												className='w-full h-full'
											></iframe>
										</div>
									</>
								)}
							</motion.div>
						))}
					</motion.div>

					<LineageChart onSelect={setSelectedImage} />
				</div>
			</div>

			{/* Historical Context Section */}
			<div className='py-16 px-2 sm:px-4 lg:px-6 bg-gray-100'>
				<div className='max-w-6xl mx-auto'>
					<motion.div
						className='grid grid-cols-1 lg:grid-cols-2 gap-12 items-center'
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={staggerContainer}
					>
						<motion.div variants={fadeInUp}>
							<h2 className='text-3xl md:text-4xl font-bold mb-6 text-gray-900'>
								Why Lineage Matters
							</h2>
							<div className='space-y-6 text-gray-600'>
								<p className='text-lg'>
									Jing Wu Pai's lineage in Song style Xingyiquan (<Zh>宋氏形意拳</Zh> Sòngshì Xíngyìquán) runs
									unbroken from its founder, Song Shirong (<Zh>宋世荣</Zh> Sòng Shìróng), to Li Yujie (
									<Zh>李雨洁</Zh> Lǐ Yǔjié) of Beijing, fourth generation and lineage holder.
								</p>
								<p>
									Outside of China, the Song style Xingyiquan (<Zh>宋氏形意拳</Zh> Sòngshì Xíngyìquán) of Li
									Yujie (<Zh>李雨洁</Zh> Lǐ Yǔjié) is taught only in Shasta Lake, California, by Raphael
									Smith (<Zh>史乐飞</Zh> Shǐ Lèfēi), fifth generation and lineage holder. He extends her lineage to the sixth generation, with
									disciples in both Beijing and the United States.
								</p>
								<p>
									Each generation has received the art from the one before it: the training methods, the
									skills, and the strategy that set Song style apart from other schools of Xingyiquan.
								</p>
							</div>
						</motion.div>

						<motion.div
							className='flex flex-col space-y-6'
							variants={fadeInUp}
						>
							<div className='relative bg-white rounded-lg shadow-lg p-6 overflow-hidden h-44'>
								<div
									className='absolute inset-0 bg-cover bg-no-repeat opacity-20'
									style={{ backgroundImage: `url(${sifuRalph})`, backgroundPosition: 'center 15%' }}
								/>
								<div className='relative z-10'>
									<h3 className='text-xl font-semibold mb-3 text-secondary-600'>
										Transmission Method
									</h3>
									<p className='text-gray-600'>
										Direct teacher-to-student transmission ensures accuracy and
										preserves subtle nuances that cannot be captured in books or
										videos alone.
									</p>
								</div>
							</div>
							<div className='relative bg-white rounded-lg shadow-lg p-6 overflow-hidden h-44'>
								<div
									className='absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20'
									style={{ backgroundImage: `url(${SifuRalph3})` }}
								/>
								<div className='relative z-10'>
									<h3 className='text-xl font-semibold mb-3 text-secondary-600'>
										Cultural Context
									</h3>
									<p className='text-gray-600'>
										Understanding the philosophical and cultural foundations
										gives these arts their depth and meaning beyond mere
										physical techniques.
									</p>
								</div>
							</div>
							<div className='relative bg-white rounded-lg shadow-lg p-6 overflow-hidden h-44'>
								<div
									className='absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20'
									style={{ backgroundImage: `url(${raphael})` }}
								/>
								<div className='relative z-10'>
									<h3 className='text-xl font-semibold mb-3 text-secondary-600'>
										Modern Application
									</h3>
									<p className='text-gray-600'>
										Ancient principles applied with scientific understanding
										create a bridge between traditional wisdom and contemporary
										learning.
									</p>
								</div>
							</div>
						</motion.div>
					</motion.div>
				</div>
			</div>

			{/* Clear Path Forward Section */}
			<div className='py-16 px-2 sm:px-4 lg:px-6'>
				<div className='max-w-6xl mx-auto'>
					<motion.div
						className='text-center mb-16'
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={fadeInUp}
					>
						<h2 className='text-3xl md:text-4xl font-bold mb-4 text-gray-900'>
							Your Learning Journey
						</h2>
						<p className='text-xl text-gray-600 max-w-3xl mx-auto'>
							A structured approach to mastering internal arts, from
							foundational principles to advanced applications
						</p>
					</motion.div>

					<motion.div
						className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12'
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={staggerContainer}
					>
						{[
							{
								step: '1',
								title: 'Foundation',
								description:
									'Internal power training, movement patterns, stances, and conditioning',
							},
							{
								step: '2',
								title: 'Traditional Drills',
								description: 'Technical drills and their applications',
							},
							{
								step: '3',
								title: 'Internal Development',
								description: 'Cultivating internal energy and understanding',
							},
							{
								step: '4',
								title: 'Advanced Study',
								description: 'Self-defense, weapons, and supplementary arts',
							},
						].map((stage, index) => (
							<motion.div
								key={index}
								className='relative bg-white rounded-lg shadow-lg p-6 text-center'
								variants={cardVariants}
								whileHover='hover'
							>
								{/* Number badge */}
								<div className='absolute -top-4 left-1/2 transform -translate-x-1/2 w-8 h-8 bg-secondary-500 rounded-full flex items-center justify-center text-white font-bold text-sm z-20'>
									{stage.step}
								</div>
								<div className='relative h-full flex flex-col items-center justify-center'>
									{/* Large centered logo */}
									<div className='absolute inset-0 flex items-center justify-center'>
										<img
											src={logo}
											alt='Jing Wu Foundation Logo'
											className='w-24 h-24 object-contain opacity-10'
										/>
									</div>
									{/* Text overlaid on top */}
									<div className='relative z-20 text-center mt-4'>
										<h3 className='text-lg font-semibold mb-2 text-gray-900'>
											{stage.title}
										</h3>
										<p className='text-gray-600 text-sm'>{stage.description}</p>
									</div>
								</div>
							</motion.div>
						))}
					</motion.div>

					{/* Learning Options Buttons */}
					<motion.div
						className='flex flex-col sm:flex-row gap-6 justify-center max-w-lg mx-auto mt-12'
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={staggerContainer}
					>
						<MotionLink
							to='/classes'
							className='text-center bg-black/10 backdrop-blur-sm text-gray-800 px-8 py-4 rounded-lg hover:bg-black/20 hover:text-gray-900 transition-all duration-300 text-lg font-semibold flex-1 border border-gray-200'
							variants={cardVariants}
							whileHover={{ scale: 1.05 }}
							whileTap={{ scale: 0.95 }}
						>
							Class Schedule
						</MotionLink>
						<MotionLink
							to='/app/login'
							className='text-center bg-secondary-500/10 text-secondary-700 px-8 py-4 rounded-lg hover:bg-secondary-500/20 hover:text-secondary-800 transition-all duration-300 text-lg font-semibold flex-1 border border-secondary-200'
							variants={cardVariants}
							whileHover={{ scale: 1.05 }}
							whileTap={{ scale: 0.95 }}
						>
							Online
						</MotionLink>
					</motion.div>
				</div>
			</div>

			{/* Modal */}
			{selectedImage && (
				<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
					<motion.div
						initial={{ opacity: 0, scale: 0.8 }}
						animate={{ opacity: 1, scale: 1 }}
						exit={{ opacity: 0, scale: 0.8 }}
						className='bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto relative'
					>
						<button
							onClick={() => setSelectedImage(null)}
							className='absolute top-4 right-4 z-10 p-2 bg-black/10 hover:bg-black/20 rounded-full transition-colors'
						>
							<X className='w-5 h-5' />
						</button>

						{imageData.map((image) =>
							image.id === selectedImage ? (
								<div
									key={image.id}
									className='p-6'
								>
									<div className='text-center mb-6'>
										<h2 className='text-2xl font-bold text-gray-900 mb-2'>
											{image.name}
										</h2>
										<p className='text-xl text-gray-600 font-chinese mb-1'>
											{image.chineseName}
										</p>
										<p className='text-gray-500'>{image.years}</p>
									</div>
									<div className='prose prose-lg max-w-none'>
										{image.description.split('\n').map((paragraph, index) => (
											<p
												key={index}
												className='mb-4 text-gray-700 leading-relaxed'
											>
												{paragraph}
											</p>
										))}
									</div>

									{/* Video for Xu Fanzeng */}
									{image.id === 3 && (
										<div className='mt-6'>
											<div className='aspect-video bg-black rounded-lg overflow-hidden'>
												<iframe
													src='//player.bilibili.com/player.html?isOutside=true&aid=968866485&bvid=BV11p4y1S71K&cid=212030991&p=1&muted=1&autoplay=1'
													scrolling='no'
													border='0'
													frameBorder='no'
													framespacing='0'
													allowFullScreen={true}
													className='w-full h-full'
												></iframe>
											</div>
										</div>
									)}

									{/* Image for Chen Fake */}
									{image.id === 4 && (
										<div className='mt-6'>
											<div className='rounded-lg overflow-hidden'>
												<img
													src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753325777/ChenFake2_q6wjvg.jpg'
													alt='Chen Fake additional image'
													className='w-full h-auto object-cover'
												/>
											</div>
										</div>
									)}

									{/* Video for Hong Junsheng */}
									{image.id === 5 && (
										<div className='mt-6'>
											<div className='aspect-video bg-black rounded-lg overflow-hidden'>
												<iframe
													src='https://www.youtube.com/embed/8QWq2JbCYUk?si=IuYvw7kRRACkYgDh&autoplay=1&mute=1'
													title='Hong Junsheng video'
													frameBorder='0'
													allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
													allowFullScreen={true}
													className='w-full h-full'
												></iframe>
											</div>
										</div>
									)}

									{/* Video for Fan Dechen */}
									{image.id === 6 && (
										<div className='mt-6'>
											<div className='aspect-video bg-black rounded-lg overflow-hidden'>
												<iframe
													src='https://www.youtube.com/embed/I9TvxFQLmHI?si=2Zv3eqjq_3SXsz7u&autoplay=1&mute=1'
													title='Fan Dechen video'
													frameBorder='0'
													allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
													allowFullScreen={true}
													className='w-full h-full'
												></iframe>
											</div>
										</div>
									)}
								</div>
							) : null
						)}
					</motion.div>
				</div>
			)}
		</div>
	);
};

export default LineagePage;
