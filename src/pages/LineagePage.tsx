import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import LineageChart from '../components/lineage/LineageChart';
import SongChain, { PlainStatement } from '../components/lineage/SongChain';
import Named, { Hanzi } from '../components/common/Named';
import { CHEN_LINEAGE_PATH, SONG_SHIRONG } from '../content/songLineage';

import Seo from '../components/seo/Seo';
const lineage2 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1797274101/lineage_bg_gnsfee.jpg';
const sifuRalph =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1797274546/sifuRalph_sqpeng.jpg';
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

	const imageData = [
		{
			id: 1,
			name: 'Song Huchen',
			chineseName: '宋虎臣',
			pinyin: 'Sòng Hǔchén',
			years: '1881–1947',
			description:
				'Song Huchen became a key generational representative of the Song-style. He, alongside figures like Song Tielin, Ren Erqi, and Jia Yunga, were known as the "Four Pillars of the Song School" (Sòng mén sì dà jīngāng, 宋门四大金刚).',
		},
		{
			id: 2,
			name: 'Li Xuzhou',
			chineseName: '李旭周',
			pinyin: 'Lǐ Xùzhōu',
			years: '1903–1962',
			description:
				'A disciple by Song Huchen. Known locally as the "Hero of Hedong" (Jīnmén Hédōng dàxiá, 津门河东大侠) or "Zhendongwa" (Zhèndōngwā, 镇东洼), reflecting his martial prowess and reputation in the community.',
		},
		{
			id: 3,
			name: 'Xu Fanzeng',
			chineseName: '许繁曾',
			pinyin: 'Xǔ Fánzēng',
			years: '1921–2004',
			description:
				'Studied Cheng-style Baguazhang under Cheng Youxin, son of Cheng Tinghua (one of Dong Haichuan\'s original students).\n\nLearned Song-style Xingyiquan directly from Li Xuzhou, and was regarded as a deeply skilled and loyal inheritor of the style. Regarded as a "Great Master of His Generation" (一代明师).\n\nHeld position of Vice President of the Beijing Xingyiquan Research Society',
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
					style={{ backgroundImage: `url(${lineage2})`, backgroundPosition: 'center 33%' }}
				/>
				<div className='absolute inset-0 bg-black/75' />

				<div className='relative h-full flex items-center justify-center'>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8 }}
						className='text-center text-white'
					>
						<h1 className='text-3xl md:text-5xl font-bold mb-4 px-4 leading-tight'>
							Song Style Xingyiquan Lineage: Song Shirong to Raphael Smith
						</h1>
						<p className='text-xl text-white/90 max-w-2xl mx-auto'>
							<em>Sòngshì Xíngyìquán</em>, <Hanzi>宋氏形意拳</Hanzi>
						</p>
					</motion.div>
				</div>
			</div>

			{/* The plain statement and the line of transmission, as text */}
			<section className='max-w-4xl mx-auto px-4 pt-12 text-lg text-gray-700 leading-relaxed'>
				<PlainStatement className='mb-6' />
				<h2 className='text-2xl font-bold text-gray-900 mb-3'>
					Transmission from <Named name={SONG_SHIRONG} />
				</h2>
				<SongChain className='mb-6' />
				<p className='text-base'>
					<Link to='/lineage/raphael-smith' className='text-secondary-700 underline hover:text-secondary-800'>
						Raphael "Ralph" Smith: biography, record and interviews
					</Link>
					{' · '}
					<Link to='/classes' className='text-secondary-700 underline hover:text-secondary-800'>
						Classes and courses
					</Link>
					{' · '}
					<Link to={CHEN_LINEAGE_PATH} className='text-secondary-700 underline hover:text-secondary-800'>
						Chen style Taijiquan Practical Method lineage
					</Link>
				</p>
			</section>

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
						<p className='text-2xl text-gray-600'>
							Ancestral Teachers (<em>zōngshī</em>)
						</p>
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
							className='text-center text-secondary-500/60'
							variants={cardVariants}
						>
							<span lang='zh' className='block font-chinese text-6xl md:text-7xl text-secondary-500/40'>
								形
							</span>
							<span className='block text-sm text-gray-500 mt-1'>
								Form (<em>xíng</em>)
							</span>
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
							className='text-center text-secondary-500/60'
							variants={cardVariants}
						>
							<span lang='zh' className='block font-chinese text-6xl md:text-7xl text-secondary-500/40'>
								意
							</span>
							<span className='block text-sm text-gray-500 mt-1'>
								Intent (<em>yì</em>)
							</span>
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
							<p className='text-lg text-gray-600'>
								Ancestral Teachers (<em>zōngshī</em>)
							</p>
						</motion.div>

						<div className='flex justify-center'>
							{/* Xingyi Column */}
							<motion.div
								variants={fadeInUp}
								className='flex flex-col items-center'
							>
								<h3 className='text-center mb-6'>
									<span lang='zh' className='block font-chinese text-3xl text-secondary-500/70'>
										形意
									</span>
									<span className='block text-sm text-gray-500'>
										Form and Intent (<em>xíngyì</em>)
									</span>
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

						</div>
					</motion.div>
				</motion.div>

				{/* Divider */}
				<div className='flex justify-center mt-16'>
					<div className='w-full max-w-6xl h-1 bg-secondary-500/30'></div>
				</div>
			</motion.div>

			{/* Transmission chart: Song Shirong to the sixth generation */}
			<div className='pb-16 px-2 sm:px-4 lg:px-6'>
				<div className='max-w-8xl mx-auto'>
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
									Jing Wu Pai's lineage in Song style Xingyiquan (<em>Sòngshì Xíngyìquán</em>, <Zh>宋氏形意拳</Zh>)
									runs unbroken from its founder, Song Shirong (<em>Sòng Shìróng</em>, <Zh>宋世荣</Zh>), to Li
									Yujie (<em>Lǐ Yǔjié</em>, <Zh>李雨洁</Zh>) of Beijing, fourth generation and lineage holder.
								</p>
								<p>
									Outside of China, the Song style Xingyiquan (<em>Sòngshì Xíngyìquán</em>, <Zh>宋氏形意拳</Zh>)
									of Li Yujie (<em>Lǐ Yǔjié</em>, <Zh>李雨洁</Zh>) is taught only in Shasta Lake, California,
									by Raphael "Ralph" Smith (<em>Shǐ Lèfēi</em>, <Zh>史乐飞</Zh>), fifth generation and lineage
									holder. He extends her lineage to the sixth generation, with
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
										<p className='text-lg text-gray-600 mb-1'>
											(<em>{image.pinyin}</em>,{' '}
											<span lang='zh' className='font-chinese text-xl'>
												{image.chineseName}
											</span>
											)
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
