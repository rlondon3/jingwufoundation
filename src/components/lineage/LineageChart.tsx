import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CardName } from '../common/Named';
import { motion, MotionConfig } from 'framer-motion';
import discipleService, { type Disciple } from '../../services/discipleService';
import { DiscipleCard, DiscipleModal, DiscipleName } from './Disciples';

interface Ancestor {
	name: string;
	chineseName: string;
	pinyin: string;
	generation: string;
	photo: string;
	// imageData id on the Lineage page, opens that teacher's popup
	detailId?: number;
	// Full biography page
	href?: string;
}

const ANCESTORS: Ancestor[] = [
	{
		name: 'Song Shirong',
		chineseName: '宋世荣',
		pinyin: 'Sòng Shìróng',
		generation: 'Founder',
		photo:
			'https://res.cloudinary.com/dvao1isqe/image/upload/v1753329436/songshirong_pyl41q.jpg',
		href: '/lineage/song-shirong',
	},
	{
		name: 'Song Huchen',
		chineseName: '宋虎臣',
		pinyin: 'Sòng Hǔchén',
		generation: '1st Generation',
		photo:
			'https://res.cloudinary.com/dvao1isqe/image/upload/v1753241101/IMG_4577_hqzewf.jpg',
		detailId: 1,
	},
	{
		name: 'Li Xuzhou',
		chineseName: '李旭周',
		pinyin: 'Lǐ Xùzhōu',
		generation: '2nd Generation',
		photo:
			'https://res.cloudinary.com/dvao1isqe/image/upload/v1753241104/IMG_4575_zprimk.jpg',
		detailId: 2,
	},
	{
		name: 'Xu Fanzeng',
		chineseName: '许繁曾',
		pinyin: 'Xǔ Fánzēng',
		generation: '3rd Generation',
		photo:
			'https://res.cloudinary.com/dvao1isqe/image/upload/v1753241102/IMG_4578_wa2gql.jpg',
		detailId: 3,
	},
	{
		name: 'Li Yujie',
		chineseName: '李雨洁',
		pinyin: 'Lǐ Yǔjié',
		generation: '4th Generation',
		photo:
			'https://res.cloudinary.com/dvao1isqe/image/upload/v1753329439/liyujie_ldckn4.webp',
		href: '/lineage/li-yujie',
	},
	{
		name: 'Raphael Smith',
		chineseName: '史乐飞',
		pinyin: 'Shǐ Lèfēi',
		generation: '5th Generation',
		photo:
			'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240661/raphael_sjmirm.jpg',
		href: '/lineage/raphael-smith',
	},
];

const fadeInUp = {
	hidden: { opacity: 0, y: 20 },
	visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

// Each generation draws its line down from the one above, then appears
const generation = {
	hidden: {},
	visible: { transition: { staggerChildren: 0.25 } },
};

const drawDown = {
	hidden: { scaleY: 0 },
	visible: { scaleY: 1, transition: { duration: 0.3, ease: 'easeOut' } },
};

const drawAcross = {
	hidden: { scaleX: 0 },
	visible: { scaleX: 1, transition: { duration: 0.5, ease: 'easeOut' } },
};

const appear = {
	hidden: { opacity: 0, y: 16 },
	visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const sixthGeneration = {
	hidden: {},
	visible: { transition: { staggerChildren: 0.08, delayChildren: 0.3 } },
};

const Connector = () => (
	<motion.div
		className='w-px h-8 bg-secondary-300 mx-auto origin-top'
		variants={drawDown}
	/>
);

// Starts each part of the chart as it scrolls into view
const inView = {
	initial: 'hidden',
	whileInView: 'visible',
	// Plays again each time it comes back into view
	viewport: { once: false, amount: 0.8 },
} as const;

interface LineageChartProps {
	onSelect: (detailId: number) => void;
}

/**
 * Song Style Xingyiquan line of transmission, founder to 6th generation.
 */
const LineageChart: React.FC<LineageChartProps> = ({ onSelect }) => {
	// Index of the generation card being hovered or focused, if any
	const [active, setActive] = useState<number | null>(null);
	// The 6th generation (managed on the disciples' page); null until loaded
	const [disciples, setDisciples] = useState<Disciple[] | null>(null);
	const [open, setOpen] = useState<Disciple | null>(null);

	useEffect(() => {
		discipleService
			.list()
			.then(setDisciples)
			.catch(() => setDisciples([]));
	}, []);

	return (
		<MotionConfig reducedMotion='user'>
			<motion.div
				className='max-w-7xl mx-auto mt-16'
				initial='hidden'
				whileInView='visible'
				viewport={{ once: false, amount: 0.05 }}
				variants={fadeInUp}
			>
				{/* Inheritors: styled like 宗师 (Ancestral Teachers) above */}
				<div className='text-center mb-8'>
					<h2 lang='zh' className='font-chinese text-4xl md:text-8xl lg:text-9xl text-secondary-600 mb-2 md:mb-3'>
						传人
					</h2>
					<p className='text-lg md:text-2xl text-gray-600'>Inheritors</p>
				</div>
				<p className='max-w-6xl mx-auto px-4 mb-12 text-lg text-gray-700 leading-relaxed'>
					Our school is one of only a few in the United States teaching Song style Xingyiquan in a
					direct line of transmission from Song Shirong, and the only school outside Beijing carrying
					on the line of Li Yujie. Jing Wu Pai does not teach a blend of Hebei and Shanxi styles. It
					teaches the Song family art as it was handed down, from Song Shirong through Song Huchen to
					Li Yujie, and from her to Raphael Smith, her fifth-generation disciple, in Shasta Lake,
					California. The{' '}
					<Link to='/classes/1/syllabus' className='text-secondary-700 underline hover:text-secondary-800'>
						curriculum
					</Link>{' '}
					is the one she transmitted: the five fists, the twelve shapes, and the internal training of
					the Four Classics of Internal Training (<em>Nèigōng Sì Jīng</em>,{' '}
					<span lang='zh'>内功四经</span>), taught in the order and to the standard of the Beijing line.
				</p>

				<div className='text-center mb-8'>
					<h3 className='text-2xl md:text-3xl font-semibold text-gray-900'>
						Lineage of Transmission
					</h3>
					<p className='text-secondary-600 text-sm mt-1'>
						<Link to='/articles/song-style-xingyiquan' className='hover:underline'>
							Song Style Xingyiquan
						</Link>
					</p>
					<div className='w-12 h-0.5 bg-secondary-500 mx-auto mt-3' />
				</div>

				{/* Founder to 5th generation */}
				<div className='max-w-xl mx-auto'>
					{ANCESTORS.map((a, i) => {
						const isCurrent = i === ANCESTORS.length - 1;
						// The current generation is outlined by default; the outline moves
						// to whichever card is hovered or focused, and comes back after
						const outlined = isCurrent && (active === null || active === i);
						const content = (
							<>
								<img
									src={a.photo}
									alt={a.name}
									loading='lazy'
									className={`w-16 h-16 sm:w-24 sm:h-24 rounded-full object-cover shrink-0 border-2 ${
										isCurrent ? 'border-secondary-500' : 'border-secondary-200'
									}`}
								/>
								<div className='text-left min-w-0'>
									<CardName
										en={a.name}
										py={a.pinyin}
										zh={a.chineseName}
										nameClass='text-lg sm:text-xl font-semibold text-gray-900 leading-tight'
										subClass='text-sm sm:text-base text-gray-700 leading-tight'
										zhClass='text-xl sm:text-2xl'
									/>
									<p className='text-xs sm:text-sm uppercase tracking-wide text-secondary-600'>
										{a.generation}
									</p>
								</div>
							</>
						);
						const boxClass = `w-full flex items-center gap-4 sm:gap-6 p-3 sm:p-4 rounded-lg border bg-white transition-[border-color,box-shadow] duration-300 ${
							outlined
								? 'border-secondary-500 shadow-md'
								: 'border-gray-200 shadow-sm'
						}`;
						return (
							<motion.div
								key={a.name}
								variants={generation}
								{...inView}
								onMouseEnter={() => setActive(i)}
								onMouseLeave={() =>
									setActive((cur) => (cur === i ? null : cur))
								}
								onFocus={() => setActive(i)}
								onBlur={() => setActive((cur) => (cur === i ? null : cur))}
							>
								{i > 0 && <Connector />}
								{a.href ? (
									<motion.div variants={appear}>
										<Link
											to={a.href}
											className={`${boxClass} hover:border-secondary-500 hover:shadow-md focus-visible:border-secondary-500 focus-visible:shadow-md`}
										>
											{content}
										</Link>
									</motion.div>
								) : a.detailId ? (
									<motion.button
										type='button'
										variants={appear}
										onClick={() => onSelect(a.detailId!)}
										className={`${boxClass} hover:border-secondary-500 hover:shadow-md focus-visible:border-secondary-500 focus-visible:shadow-md`}
									>
										{content}
									</motion.button>
								) : (
									<motion.div variants={appear} className={boxClass}>
										{content}
									</motion.div>
								)}
							</motion.div>
						);
					})}
				</div>

				{/* 6th generation */}
				<motion.div
					variants={generation}
					{...inView}
					viewport={{ once: false, amount: 0.3 }}
				>
					<div className='max-w-xl mx-auto'>
						<Connector />
					</div>
					<motion.div
						className='h-0.5 bg-secondary-300 origin-center'
						variants={drawAcross}
					/>
					<motion.p
						variants={appear}
						className='text-center text-xs uppercase tracking-[0.3em] text-secondary-600 mt-6'
					>
						6th Generation
					</motion.p>
					{disciples === null ? (
						// In the build-time page, the server fills this with the disciples (server/index.ts)
						<div id='disciples-ssr' />
					) : (
						// Up to four square cards a row; a part-filled last row is centered
						<motion.div
							className='max-w-4xl mx-auto flex flex-wrap justify-center gap-3 pt-6'
							variants={sixthGeneration}
							// Its own trigger: the cards arrive from the API, often after the
							// section is already in view, and would otherwise stay hidden
							initial='hidden'
							whileInView='visible'
							viewport={{ once: false, amount: 0.1 }}
						>
							{disciples.filter((d) => d.rank !== 'jiming').map((d) => (
								<motion.div
									key={d.id}
									variants={appear}
									className='w-[calc(50%-0.375rem)] sm:w-[calc((100%-1.5rem)/3)] md:w-[calc((100%-2.25rem)/4)]'
								>
									<DiscipleCard d={d} onOpen={setOpen} />
								</motion.div>
							))}
						</motion.div>
					)}
					{/* Jìmíng dìzǐ: names only, under the cards */}
					{disciples && disciples.some((d) => d.rank === 'jiming') && (
						<motion.div
							variants={appear}
							initial='hidden'
							whileInView='visible'
							viewport={{ once: false, amount: 0.3 }}
							className='mt-12 text-center'
						>
							<h4 lang='zh' className='font-chinese text-3xl md:text-5xl text-secondary-600 mb-1'>
								记名弟子
							</h4>
							<p className='text-base md:text-lg text-gray-600'>Registered Disciples</p>
							<div className='max-w-3xl mx-auto mt-5 flex flex-wrap justify-center gap-x-8 gap-y-3 px-4'>
								{disciples
									.filter((d) => d.rank === 'jiming')
									.map((d) => (
										<DiscipleName key={d.id} d={d} onOpen={setOpen} />
									))}
							</div>
						</motion.div>
					)}
				</motion.div>
			</motion.div>
			{open && <DiscipleModal d={open} onClose={() => setOpen(null)} />}
		</MotionConfig>
	);
};

export default LineageChart;
