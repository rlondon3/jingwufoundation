import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { CHEN_LINEAGE_PATH } from '../content/songLineage';

/**
 * /lineage/chen-taijiquan-practical-method: the line of the Practical Method
 * the Jing Wu Foundation teaches. Laid out like the Song Shirong and Li Yujie
 * pages. Jeong Won-il represents Fan Dechen's line; he is not presented as a
 * lineage holder.
 */

const BANNER_IMAGE =
	'https://res.cloudinary.com/dvao1isqe/image/upload/f_auto,q_auto,w_2000/v1797553150/SAM_1672_fhr91j.jpg';
const FAN_DECHEN_IMAGE =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753241102/IMG_4579_vxt6ll.jpg';

const P = ({ children }: { children: React.ReactNode }) => <p className='mb-4'>{children}</p>;

const BackToLineage = () => (
	<Link to='/lineage' className='inline-flex items-center gap-1 text-secondary-600 hover:text-secondary-700'>
		<ArrowLeft className='w-4 h-4' /> Back to Lineage
	</Link>
);

const ChenLineagePage = () => {
	// Opened from deep in another page: start at the top. (Braces matter: an
	// effect returning scrollTo's Promise crashes React when the page closes.)
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route={CHEN_LINEAGE_PATH} />

			{/* Hero */}
			<div className='relative overflow-hidden'>
				<div
					className='absolute inset-0 bg-cover bg-no-repeat'
					style={{ backgroundImage: `url(${BANNER_IMAGE})`, backgroundPosition: 'center 35%' }}
				/>
				<div className='absolute inset-0 bg-black/70' />
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.8 }}
					className='relative max-w-5xl mx-auto px-4 py-16 md:py-20 flex flex-col md:flex-row items-center gap-8 md:gap-12 text-white'
				>
					<img
						src={FAN_DECHEN_IMAGE}
						alt='Fan Dechen (范德臣)'
						className='w-40 h-40 md:w-56 md:h-56 rounded-full object-cover object-top border-4 border-white/80 shadow-xl shrink-0'
					/>
					<div className='text-center md:text-left'>
						<h1 className='text-4xl md:text-5xl font-bold mb-2'>Chen Style Taijiquan Practical Method</h1>
						<p className='text-lg md:text-xl text-white/90'>
							<span lang='zh' className='font-chinese'>
								陈式太极拳实用拳法
							</span>
							<span className='hidden md:inline'> | </span>
							<br className='md:hidden' />
							The line of Fan Dechen
						</p>
					</div>
				</motion.div>
			</div>

			<article className='max-w-3xl mx-auto px-4 sm:px-6 py-12 text-gray-700 leading-relaxed text-base md:text-lg'>
				<nav aria-label='Breadcrumb' className='text-sm mb-8'>
					<BackToLineage />
				</nav>

				<P>
					The Jing Wu Foundation has been given permission to teach Chen style Taijiquan Practical
					Method (<em>Chénshì Tàijíquán Shíyòng Quánfǎ</em>, <span lang='zh'>陈式太极拳实用拳法</span>).
					This line of the Practical Method comes through Fan Dechen (<em>Fàn Déchén</em>,{' '}
					<span lang='zh'>范德臣</span>), who has instructed Jeong Won-il (<span lang='ko'>정원일</span>;{' '}
					<em>Zhèng Yuǎnyī</em>, <span lang='zh'>郑远一</span>) for decades.
				</P>
				<P>
					See{' '}
					<Link to='/classes' className='text-secondary-600 hover:underline'>
						classes and courses
					</Link>{' '}
					for what is taught and where, and the{' '}
					<Link to='/lineage' className='text-secondary-600 hover:underline'>
						Song style Xingyiquan lineage
					</Link>{' '}
					for the school's Xingyiquan line.
				</P>

				<nav aria-label='Breadcrumb' className='text-sm mt-12'>
					<BackToLineage />
				</nav>
			</article>
		</div>
	);
};

export default ChenLineagePage;
