import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { CHEN_LINEAGE_PATH } from '../content/songLineage';
import {
	DISCIPLE_COUNT,
	DISCIPLE_COUNT_AS_OF,
	PHOTOS,
	type Photo,
	RAPHAEL_CREDENTIALS,
	RAPHAEL_PATH,
	RAPHAEL_PORTRAIT,
	RAPHAEL_RECORD,
	RAPHAEL_TEACHERS,
	type TeacherLink,
	TRAINING_SINCE,
	YEARS_TRAINING,
} from '../content/raphaelSmith';

const lineage2 =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1797274101/lineage_bg_gnsfee.jpg';

const H2 = ({ children }: { children: React.ReactNode }) => (
	<h2 className='text-2xl md:text-3xl font-bold text-gray-900 mt-12 mb-4'>{children}</h2>
);
/** A link in the text to an outside source; opens in a new tab */
const ExternalTextLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
	<a href={href} target='_blank' rel='noopener noreferrer' className='text-secondary-600 hover:underline'>
		{children}
	</a>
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
/* Photos: phone photos laid out a little askew, each with its caption
   underneath; click one to see it full size */

type OpenPhoto = (photos: Photo[], index: number) => void;
const LightboxContext = createContext<OpenPhoto>(() => {});

// Fixed tilts and nudges, so every photo sits a little differently but
// the server and browser render the same page.
const TILTS = [-3, 2, -1.5, 3, -2, 1.5, -3, 2.5];
const NUDGES = [0, 10, -4, 8, -8, 4, 10, -2];

const photoWidth = (photo: Photo) =>
	photo.width > photo.height * 2
		? 'w-full max-w-2xl'
		: photo.width < photo.height
			? 'w-44 sm:w-52'
			: 'w-64 sm:w-72';

/** Rounded corners and a soft shadow, like a photo on a phone screen */
const PHONE_PHOTO =
	'rounded-[10px] shadow-[0_1px_2px_rgba(16,24,40,0.05),0_10px_30px_rgba(16,24,40,0.12)]';

const Print = ({
	photo,
	tilt,
	nudge = 0,
	onOpen,
	className = '',
	caption,
	crop = false,
}: {
	photo: Photo;
	tilt: number;
	nudge?: number;
	onOpen: () => void;
	className?: string;
	caption?: React.ReactNode;
	/** Fill a 4:3 frame (top kept in view), so a row of photos lines up */
	crop?: boolean;
}) => (
	<figure className={`m-0 ${className}`} style={{ transform: `translateY(${nudge}px)` }}>
		<motion.button
			type='button'
			onClick={onOpen}
			aria-label={`Enlarge photo: ${photo.caption}`}
			style={{ rotate: tilt }}
			whileHover={{ rotate: 0, scale: 1.04, zIndex: 20 }}
			whileFocus={{ rotate: 0, scale: 1.04, zIndex: 20 }}
			transition={{ type: 'spring', stiffness: 260, damping: 20 }}
			className={`relative block w-full overflow-hidden bg-gray-200 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 focus-visible:ring-offset-2 ${PHONE_PHOTO}`}
		>
			<img
				src={photo.src}
				width={photo.width}
				height={photo.height}
				alt={photo.alt}
				loading='lazy'
				decoding='async'
				className={crop ? 'block w-full aspect-[4/3] object-cover object-top' : 'block w-full h-auto'}
			/>
		</motion.button>
		<figcaption className='mt-3 text-sm text-gray-500 text-center leading-snug'>
			{caption ?? photo.caption}
		</figcaption>
	</figure>
);

/** A few photos side by side, each tilted its own way, captions clear */
const Photos = ({ photos }: { photos: Photo[] }) => {
	const open = useContext(LightboxContext);
	return (
		<div className='my-10 flex flex-wrap justify-center items-start gap-x-8 gap-y-10 px-2'>
			{photos.map((photo, i) => (
				<Print
					key={photo.src}
					photo={photo}
					tilt={TILTS[i % TILTS.length] * (photos.length === 1 ? 0.5 : 1)}
					nudge={photos.length === 1 ? 0 : NUDGES[i % NUDGES.length]}
					onOpen={() => open(photos, i)}
					className={photoWidth(photo)}
				/>
			))}
		</div>
	);
};

const Lightbox = ({
	photos,
	index,
	onIndex,
	onClose,
}: {
	photos: Photo[];
	index: number;
	onIndex: (i: number) => void;
	onClose: () => void;
}) => {
	const closeRef = useRef<HTMLButtonElement>(null);
	const photo = photos[index];
	const many = photos.length > 1;
	const step = useCallback(
		(d: number) => onIndex((index + d + photos.length) % photos.length),
		[index, onIndex, photos.length]
	);

	useEffect(() => {
		closeRef.current?.focus();
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
			else if (many && e.key === 'ArrowRight') step(1);
			else if (many && e.key === 'ArrowLeft') step(-1);
		};
		window.addEventListener('keydown', onKey);
		return () => {
			document.body.style.overflow = prev;
			window.removeEventListener('keydown', onKey);
		};
	}, [many, onClose, step]);

	return (
		<motion.div
			role='dialog'
			aria-modal='true'
			aria-label={photo.caption}
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			className='fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4'
			onClick={onClose}
		>
			<motion.figure
				key={photo.src}
				initial={{ scale: 0.9, rotate: -3, opacity: 0 }}
				animate={{ scale: 1, rotate: 0, opacity: 1 }}
				transition={{ type: 'spring', stiffness: 260, damping: 24 }}
				className='flex flex-col items-center'
				onClick={(e) => e.stopPropagation()}
			>
				<img
					src={photo.src.replace('w_900', 'w_1800')}
					width={photo.width}
					height={photo.height}
					alt={photo.alt}
					className='block w-auto h-auto max-h-[75vh] max-w-[calc(100vw-5rem)] sm:max-w-[80vw] mx-auto rounded-[12px] shadow-2xl'
				/>
				<figcaption className='mt-4 max-w-2xl text-sm sm:text-base text-white/90 text-center'>
					{photo.caption}
					{many && (
						<span className='text-white/50'>
							{' '}
							· {index + 1} / {photos.length}
						</span>
					)}
				</figcaption>
			</motion.figure>

			<button
				ref={closeRef}
				type='button'
				onClick={onClose}
				aria-label='Close photo'
				className='absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/25'
			>
				<X className='w-6 h-6' />
			</button>
			{many && (
				<>
					<button
						type='button'
						onClick={(e) => {
							e.stopPropagation();
							step(-1);
						}}
						aria-label='Previous photo'
						className='absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 text-white hover:bg-white/25'
					>
						<ChevronLeft className='w-7 h-7' />
					</button>
					<button
						type='button'
						onClick={(e) => {
							e.stopPropagation();
							step(1);
						}}
						aria-label='Next photo'
						className='absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 text-white hover:bg-white/25'
					>
						<ChevronRight className='w-7 h-7' />
					</button>
				</>
			)}
		</motion.div>
	);
};

const Zh = ({ children }: { children: React.ReactNode }) => <span lang='zh'>{children}</span>;

/** Photos shown under a heading of his record */
const RECORD_PHOTOS: Record<string, Photo[]> = {
	'Media and Publications': [PHOTOS.feiyue],
};

// In the enlarged view each teacher's photo carries his story
const TEACHER_PHOTOS: Photo[] = RAPHAEL_TEACHERS.map(({ name, art, text, photo }) => ({
	...photo,
	caption: `${name} (${art}): ${text}`,
}));

/** A teacher's source: on-site paths stay in the app, others open in a new tab */
const TeacherLinkTo = ({
	link,
	className,
	children,
}: {
	link: TeacherLink;
	className?: string;
	children: React.ReactNode;
}) =>
	link.href.startsWith('/') ? (
		<Link to={link.href} className={className}>
			{children}
		</Link>
	) : (
		<a href={link.href} target='_blank' rel='noopener noreferrer' className={className}>
			{children}
		</a>
	);

type Teacher = (typeof RAPHAEL_TEACHERS)[number];

/** A teacher's Chinese name in the site's Chinese font */
/** "(pinyin, 汉字)" after a teacher's name */
const TeacherChineseName = ({
	children,
	pinyin,
	className = '',
}: {
	children: string;
	pinyin?: string;
	className?: string;
}) => (
	<span className={`font-normal text-gray-700 whitespace-nowrap ${className}`}>
		(
		{pinyin && (
			<>
				<em className='text-[0.6em]'>{pinyin}</em>,{' '}
			</>
		)}
		<span lang='zh' className='font-chinese'>
			{children}
		</span>
		)
	</span>
);

/** A teacher's source links, external ones marked */
const TeacherLinks = ({ links, className = '' }: { links: TeacherLink[]; className?: string }) => (
	<span className={`flex flex-wrap gap-x-4 gap-y-1 ${className}`}>
		{links.map((link) => (
			<TeacherLinkTo
				key={link.href}
				link={link}
				className='inline-flex items-center gap-1 text-sm font-medium text-secondary-600 hover:text-secondary-700 hover:underline'
			>
				{link.label}
				{!link.href.startsWith('/') && <ExternalLink className='w-3.5 h-3.5' aria-hidden='true' />}
			</TeacherLinkTo>
		))}
	</span>
);

/** A teacher's card in a modal: photo, art, who they are, story, sources */
const TeacherModal = ({
	index,
	onIndex,
	onClose,
}: {
	index: number;
	onIndex: (i: number) => void;
	onClose: () => void;
}) => {
	const closeRef = useRef<HTMLButtonElement>(null);
	const { name, chineseName, pinyin, art, known, text, photo, links }: Teacher = RAPHAEL_TEACHERS[index];
	const count = RAPHAEL_TEACHERS.length;
	const step = useCallback((d: number) => onIndex((index + d + count) % count), [index, onIndex, count]);
	const titleId = `teacher-modal-${index}`;

	useEffect(() => {
		closeRef.current?.focus();
	}, [index]);

	useEffect(() => {
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
			else if (e.key === 'ArrowRight') step(1);
			else if (e.key === 'ArrowLeft') step(-1);
		};
		window.addEventListener('keydown', onKey);
		return () => {
			document.body.style.overflow = prev;
			window.removeEventListener('keydown', onKey);
		};
	}, [onClose, step]);

	return (
		<motion.div
			role='dialog'
			aria-modal='true'
			aria-labelledby={titleId}
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4'
			onClick={onClose}
		>
			<motion.div
				key={name}
				initial={{ scale: 0.95, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				transition={{ type: 'spring', stiffness: 260, damping: 24 }}
				className='relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl'
				onClick={(e) => e.stopPropagation()}
			>
				<button
					ref={closeRef}
					type='button'
					onClick={onClose}
					aria-label='Close'
					className='absolute top-3 right-3 z-10 p-2 rounded-full bg-black/40 text-white hover:bg-black/60 md:bg-black/5 md:text-gray-700 md:hover:bg-black/10'
				>
					<X className='w-5 h-5' />
				</button>
				<div className='md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]'>
					<img
						src={photo.src}
						width={photo.width}
						height={photo.height}
						alt={photo.alt}
						className='block w-full h-64 md:h-full md:min-h-[24rem] object-cover object-top bg-gray-200'
					/>
					<div className='p-6 md:p-8'>
						<h3 id={titleId} className='m-0 pr-10 text-2xl md:text-3xl font-bold text-gray-900 leading-tight'>
							{name}
							{chineseName && (
								<TeacherChineseName pinyin={pinyin} className='ml-3 text-3xl md:text-4xl'>
									{chineseName}
								</TeacherChineseName>
							)}
						</h3>
						<span className='inline-block mt-3 px-2.5 py-0.5 rounded-full bg-secondary-100 text-secondary-800 text-xs font-semibold uppercase tracking-wide'>
							{art}
						</span>
						{known && (
							<p className='mt-4 mb-0 text-gray-900 font-medium leading-relaxed'>{known}</p>
						)}
						<p className='mt-3 mb-0 text-gray-700 leading-relaxed'>{text}</p>
						{links && links.length > 0 && (
							<div className='mt-5 pt-4 border-t border-gray-100'>
								<p className='m-0 mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500'>
									Learn more
								</p>
								<TeacherLinks links={links} />
							</div>
						)}
						<div className='mt-6 flex items-center justify-between text-sm text-gray-500'>
							<button
								type='button'
								onClick={() => step(-1)}
								className='inline-flex items-center gap-1 px-2 py-1 -ml-2 rounded hover:text-gray-900 hover:bg-gray-100'
							>
								<ChevronLeft className='w-4 h-4' aria-hidden='true' />
								{RAPHAEL_TEACHERS[(index - 1 + count) % count].name}
							</button>
							<button
								type='button'
								onClick={() => step(1)}
								className='inline-flex items-center gap-1 px-2 py-1 -mr-2 rounded hover:text-gray-900 hover:bg-gray-100 text-right'
							>
								{RAPHAEL_TEACHERS[(index + 1) % count].name}
								<ChevronRight className='w-4 h-4' aria-hidden='true' />
							</button>
						</div>
					</div>
				</div>
			</motion.div>
		</motion.div>
	);
};

/** The teachers: name (opens their card), art, who they are, the story and sources */
const TeacherPrints = () => {
	const open = useContext(LightboxContext);
	const [card, setCard] = useState<number | null>(null);
	// Back to the name that opened the card when it closes
	const opener = useRef<HTMLElement | null>(null);
	const closeCard = useCallback(() => {
		setCard(null);
		opener.current?.focus();
	}, []);
	return (
		<>
		<div className='my-10 grid gap-x-10 gap-y-12 sm:grid-cols-2'>
			{RAPHAEL_TEACHERS.map(({ name, chineseName, pinyin, art, known, text, photo, links }, i) => (
				<Print
					key={name}
					photo={photo}
					tilt={TILTS[i % TILTS.length] * 0.6}
					onOpen={() => open(TEACHER_PHOTOS, i)}
					className='w-full max-w-xs mx-auto'
					crop
					caption={
						<span className='block text-left'>
							<span className='block font-bold text-gray-900 text-xl leading-tight'>
								<button
									type='button'
									onClick={(e) => {
										opener.current = e.currentTarget;
										setCard(i);
									}}
									aria-haspopup='dialog'
									className='p-0 m-0 bg-transparent border-0 font-bold text-left text-inherit underline decoration-secondary-300 decoration-2 underline-offset-4 hover:text-secondary-600 hover:decoration-secondary-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 rounded-sm cursor-pointer'
								>
									{name}
								</button>
								{chineseName && (
									<TeacherChineseName pinyin={pinyin} className='ml-2 text-2xl'>
										{chineseName}
									</TeacherChineseName>
								)}
							</span>
							{/* The art as a badge, so it reads at a glance */}
							<span className='inline-block mt-2 px-2.5 py-0.5 rounded-full bg-secondary-100 text-secondary-800 text-xs font-semibold uppercase tracking-wide'>
								{art}
							</span>
							{/* Who they are: their standing in their art */}
							{known && (
								<span className='block mt-2.5 text-gray-900 text-sm font-medium leading-snug'>
									{known}
								</span>
							)}
							<span className='block mt-2 text-gray-700 text-base'>{text}</span>
							{links && links.length > 0 && <TeacherLinks links={links} className='mt-2' />}
						</span>
					}
				/>
			))}
		</div>
		<AnimatePresence>
			{card !== null && <TeacherModal index={card} onIndex={setCard} onClose={closeCard} />}
		</AnimatePresence>
		</>
	);
};

const RaphaelSmithPage = () => {
	// Opened from deep in /lineage or /about: start at the top.
	// Braces matter: an effect that returns anything but a function crashes React.
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	const [lightbox, setLightbox] = useState<{ photos: Photo[]; index: number } | null>(null);
	const openPhoto = useCallback<OpenPhoto>((photos, index) => setLightbox({ photos, index }), []);
	const closePhoto = useCallback(() => setLightbox(null), []);
	const setIndex = useCallback(
		(index: number) => setLightbox((lb) => (lb ? { ...lb, index } : lb)),
		[]
	);

	return (
		<LightboxContext.Provider value={openPhoto}>
		<div className='min-h-screen bg-gray-50'>
			<Seo route={RAPHAEL_PATH} />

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
						src={RAPHAEL_PORTRAIT}
						alt='Raphael "Ralph" Smith (史乐飞)'
						className='w-40 h-40 md:w-56 md:h-56 rounded-full object-cover object-top border-4 border-white/80 shadow-xl shrink-0'
					/>
					<div className='text-center md:text-left'>
						<h1 className='text-4xl md:text-5xl font-bold mb-2'>
							Raphael "Ralph" Smith{' '}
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
					Raphael "Ralph" Smith, known in Chinese as Shi Lefei (<em>Shǐ Lèfēi</em>, <Zh>史乐飞</Zh>), is
					the founder and director of the Jing Wu Foundation (<em>Jīng Wǔ Pài</em>, <Zh>京武派</Zh>) and
					a fifth-generation lineage holder of Song style Xingyiquan (<em>Sòngshì Xíngyìquán</em>,{' '}
					<Zh>宋氏形意拳</Zh>). His lineage runs unbroken to the style's founder, Song Shirong (
					<em>Sòng Shìróng</em>, <Zh>宋世荣</Zh>), through his teacher Li Yujie (<em>Lǐ Yǔjié</em>,{' '}
					<Zh>李雨洁</Zh>), her teacher Xu Fanzeng (<em>Xǔ Fánzēng</em>, <Zh>许繁曾</Zh>), Li Xuzhou (
					<em>Lǐ Xùzhōu</em>, <Zh>李旭周</Zh>) and Song Huchen (<em>Sòng Hǔchén</em>, <Zh>宋虎臣</Zh>). He
					began his formal martial arts training in {TRAINING_SINCE}, and his path since then spans{' '}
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
							Chen-style Taijiquan (<em>Chénshì Tàijíquán</em>, <Zh>陈氏太极拳</Zh>)
						</>,
						<>
							Dongbei Mizong Quan (<em>Dōngběi Mízōng Quán</em>, <Zh>东北秘踪拳</Zh>)
						</>,
						<>
							Xingyiquan (<em>Xíngyìquán</em>, <Zh>形意拳</Zh>)
						</>,
					]}
				/>
				<P>
					From 2006 to 2009 he took gold medals at the Dalian City Wushu Festival in Mizong
					Quan, Taijiquan and Taiji weapons, and in 2009 at the Shenyang Provincial Wushu
					Championship. He was asked to perform at the opening ceremony of the{' '}
					{/* Tianjian Net, 1 Oct 2009 (Dalian Library archive), naming 史乐飞 among the performers */}
					<ExternalTextLink href='https://www.dl-library.net.cn/wenxian/dlnet/content.php?id=123296'>
						4th Dalian International Wushu Culture Festival
					</ExternalTextLink>
					, on 30 September 2009, before city officials. In 2010 he competed for Team USA at the Cangzhou International Wushu
					Festival, taking silver in Chen-style Taijiquan. His full record is listed below.
				</P>
				<P>
					In these years he also wrote for <em>Kung Fu Tai Chi</em> magazine on both Xingyiquan
					and Taijiquan, including{' '}
					<ExternalTextLink href='https://martialartsmart.com/products/kung-fu-tai-chi-2009-may-june'>
						"Stance Work and Footwork Zhanfa and Bufa"
					</ExternalTextLink>{' '}
					(May/June 2009) and{' '}
					<ExternalTextLink href='https://martialartsmart.com/products/kung-fu-tai-chi-2010-july-aug'>
						"Taiji versus Xingyi: The Power Behind Two Internal Martial Arts"
					</ExternalTextLink>{' '}
					(July/August 2010).
				</P>
				<Photos photos={[PHOTOS.dalian2009, PHOTOS.cangzhou]} />

				<H2>The Beijing Xingyiquan Team</H2>
				<P>
					In 2010 he qualified for the Beijing Xingyiquan team at the Beijing All-City
					Xingyiquan Cup. Competing with the team, he took silver at the Hong Kong
					International Wushu Championship in 2011 and two golds at the Beijing International
					Wushu Cup in 2012.
				</P>
				<Photos photos={[PHOTOS.allCity, PHOTOS.beijingMedals, PHOTOS.bjTeam]} />

				<H2>Discipleship under Master Li Yujie</H2>
				<P>
					In 2011, after years of committed training, he was formally accepted as the third
					disciple (<em>lǎo sān</em>, <Zh>老三</Zh>) of{' '}
					<Link to='/lineage/li-yujie' className='text-secondary-600 hover:underline'>
						Master Li Yujie (<em>Lǐ Yǔjié</em>, <Zh>李雨洁</Zh>)
					</Link>{' '}
					in Beijing. This direct transmission placed him in the unbroken lineage of Song-style
					Xingyiquan (<em>Sòngshì Xíngyìquán</em>, <Zh>宋氏形意拳</Zh>), founded by Song Shirong (
					<em>Sòng Shìróng</em>, <Zh>宋世荣</Zh>, 1849–1927) in Taigu (<em>Tàigǔ</em>, <Zh>太谷</Zh>),
					Shanxi, and
					known for pairing its boxing with the Four Classics of Internal Work.
				</P>
				<Photos photos={[PHOTOS.baishi]} />

				<H2>Teaching at China Agricultural University</H2>
				<P>
					From 2011 to 2013 he taught Chen-style Taijiquan and Mizong Quan at China
					Agricultural University in Beijing, preparing students to compete in wushu
					tournaments and point karate tournaments.
				</P>
				<Photos photos={[PHOTOS.agUni]} />

				<H2>Teachers and Coaches</H2>
				<P>
					Alongside his Shifu, Raphael has trained with many accomplished coaches and masters
					in both internal arts and combat sports. These are some of them.
				</P>
				<TeacherPrints />

				<H2>Combat Sports</H2>
				<P>
					From 2011 to 2015, Raphael expanded his training into combat sports, studying
					submission wrestling, Brazilian Jiu-Jitsu, Muay Thai and boxing. In 2013, after a
					six-week Muay Thai camp at Tiger Muay Thai in Phuket, Thailand, he briefly joined China Top Team, China's
					premier MMA organization. Although circumstances kept him from competing in
					MMA, this phase sharpened his understanding of applied
					martial strategy and body mechanics.
				</P>
				<Photos photos={[PHOTOS.naga]} />

				{/* Global Kung Fu Network's report of the founding meeting (held 1 May 2013,
				    published 2 May), naming 史乐飞 as Li Yujie's American disciple */}
				<H2>
					<a
						href='http://www.qqgfw.com/News_1Info.aspx?News_1TypeID=22&News_1ID=17750'
						target='_blank'
						rel='noopener noreferrer'
						className='inline-flex items-center gap-2 hover:text-secondary-700 underline decoration-secondary-300 underline-offset-4 hover:decoration-secondary-600'
						title='Global Kung Fu Network (全球功夫网): report of the founding meeting, 2 May 2013 (Chinese)'
					>
						Tianjin Xingyiquan Research Association
						<ExternalLink className='w-5 h-5 shrink-0' aria-hidden='true' />
					</a>
				</H2>
				<P>
					In 2013 Raphael was invited as a distinguished guest to the founding of the Tianjin
					Xingyiquan Research Association. Its members, impressed by his gold and silver
					medals with the Beijing Xingyiquan team, introduced him to the new association and
					asked him to give a demonstration. He was afterwards interviewed by a Tianjin
					newspaper.
				</P>
				<Photos photos={[PHOTOS.tianjinPresented, PHOTOS.tianjinInterview]} />
				<Photos photos={[PHOTOS.tianjinGroup]} />

				<H2>Chen-style Taijiquan Practical Method in Korea</H2>
				<P>
					In 2014, Raphael relocated to Jeju Island, South Korea, where he recommitted himself
					to internal practice. He frequently traveled to Seoul and trained directly under
					Jeong Won-il (<span lang='ko'>정원일</span>; <em>Zhèng Yuǎnyī</em>, <Zh>郑远一</Zh>) in the Chen-style
					Taijiquan Practical Method (<em>shíyòng quánfǎ</em>, <Zh>实用拳法</Zh>) for over four years, setting aside
					combat sports to pursue deeper internal development.
				</P>

				<H2>Return to Beijing</H2>
				<P>
					From 2018 to 2021, he returned to China to continue his studies with Master Li,
					going deep into Song-style Xingyiquan's internal system, Pan Gen (<em>pán gēn</em>, <Zh>盘根</Zh>), and
					weapon training in the Big Spear (<em>dà qiāng</em>, <Zh>大枪</Zh>) and Lin-horn Sabers (
					<em>línjiǎo dāo</em>, <Zh>麟角刀</Zh>).
				</P>
				<P>
					During this time he began visiting prominent masters of Xingyiquan and Taijiquan to
					understand the oral traditions and handed-down curricula of lineages that preserved
					practical neigong (<em>nèigōng</em>, <Zh>内功</Zh>): the internal training methods that teach the body
					to stay connected under pressure and to receive and redirect an opponent's force.
				</P>

				<H2>Lineage and Disciples</H2>
				<P>
					In 2017, Raphael presented the Jing Wu Method to Master Li as a pedagogical approach
					to the instruction and transmission of Song-style Xingyiquan. Master Li approved
					the methodology and agreed to affix her personal seal (<em>yìnzhāng</em>, <Zh>印章</Zh>) to certificates
					issued by Jing Wu Pai.
				</P>
				<P>
					In 2019, Master Li granted him permission to open his own door and accept disciples
					(<em>kāi mén shōu tú</em>, <Zh>开门收徒</Zh>). In 2020 he formally accepted his first disciple in Beijing,
					extending the Song-style Xingyiquan lineage under Li Yujie to the sixth generation.
					As of {DISCIPLE_COUNT_AS_OF}, {DISCIPLE_COUNT} disciples have entered his gate (
					<em>rùmén</em>, <Zh>入门</Zh>).
				</P>

				<H2>Teaching</H2>
				<P>He teaches through the Jing Wu Foundation, offering instruction in:</P>
				<List
					items={[
						<>
							Song-style Xingyiquan (<em>Sòngshì Xíngyìquán</em>, <Zh>宋氏形意拳</Zh>)
						</>,
						<>
							Chen-style Practical Method Taijiquan (<em>shíyòng quánfǎ</em>, <Zh>实用拳法</Zh>):{' '}
							<Link to={CHEN_LINEAGE_PATH} className='text-secondary-600 hover:underline'>
								its lineage
							</Link>
						</>,
						'Neigong and traditional weapons',
						'Internal striking methods',
					]}
				/>
				<P>
					<Link to='/classes' className='text-secondary-600 hover:underline'>
						Classes
					</Link>{' '}
					are available in person in Shasta Lake and Sacramento, California, and online
					through the E-Learning platform. His books are listed under{' '}
					<Link to='/publications' className='text-secondary-600 hover:underline'>
						Publications
					</Link>
					.
				</P>
				<P>
					In addition to teaching courses at the Jing Wu Foundation, he periodically hosts
					Chinese language and Xingyiquan classes at Shasta College.
				</P>

				{RAPHAEL_RECORD.map(({ heading, id, entries, quote }) => (
					<section key={heading} id={id} className='scroll-mt-24'>
						<H2>{heading}</H2>
						<ul className='mb-4 space-y-2'>
							{entries.map(({ year, text, links }) => (
								<li key={text} className='flex gap-4'>
									{/* The hidden ": " and trailing space keep text-only readers
									    from running the year into the entry ("20125th Duan") */}
									<span className='w-24 shrink-0 text-gray-500 tabular-nums'>
										{year ?? ''}
										{year && <span className='sr-only'>: </span>}
									</span>
									<span>
										{text}
										{links && <TeacherLinks links={links} className='mt-1' />}
									</span>{' '}
								</li>
							))}
						</ul>
						{quote && (
							<figure className='my-6 border-l-4 border-secondary-500 bg-secondary-50/60 rounded-r-lg px-5 py-4'>
								<blockquote className='text-gray-900'>“{quote.text}”</blockquote>
								<figcaption className='mt-3 text-sm text-gray-600'>
									<span className='font-semibold text-gray-900'>{quote.by}</span>, {quote.about}
									{quote.links && <TeacherLinks links={quote.links} className='mt-1' />}
								</figcaption>
							</figure>
						)}
						{RECORD_PHOTOS[heading] && <Photos photos={RECORD_PHOTOS[heading]} />}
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
			<AnimatePresence>
				{lightbox && (
					<Lightbox
						photos={lightbox.photos}
						index={lightbox.index}
						onIndex={setIndex}
						onClose={closePhoto}
					/>
				)}
			</AnimatePresence>
		</div>
		</LightboxContext.Provider>
	);
};

export default RaphaelSmithPage;
