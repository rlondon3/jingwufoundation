import { Link } from 'react-router-dom';
import Seo from '../components/seo/Seo';
import { Hanzi, PinyinHanzi } from '../components/common/Named';
import { CHEN_LINEAGE_PATH } from '../content/songLineage';

const lineage2 = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1797274101/lineage_bg_gnsfee.jpg';

interface Teacher {
	name: string;
	py: string;
	zh: string;
	/** Korean name, for Jeong Won-il */
	ko?: string;
	years?: string;
	role: string;
	photo: string;
	bio: string[];
	video?: { src: string; title: string };
	extraImage?: { src: string; alt: string };
}

// From the Lineage page's teachers, as written there
const TEACHERS: Teacher[] = [
	{
		name: 'Chen Wangting',
		py: 'Chén Wángtíng',
		zh: '陳王廷',
		years: '1580–1660',
		role: 'Founder of Chen style Taijiquan',
		photo: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753329436/chenwangting_uvrdbl.jpg',
		bio: [],
	},
	{
		name: 'Chen Fake',
		py: 'Chén Fākē',
		zh: '陈发科',
		years: '1887–1957',
		role: 'Teacher of Hong Junsheng',
		photo: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1797273793/Chen_Fake_axanbm.png',
		bio: [
			'Introduced Chen-style Taiji outside Chenjiagou.',
			'Developed and popularized new routines like the 83-form and 71-form cannon-fist, which remain standard today.',
		],
		extraImage: {
			src: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753325777/ChenFake2_q6wjvg.jpg',
			alt: 'Chen Fake',
		},
	},
	{
		name: 'Hong Junsheng',
		py: 'Hóng Jūnshēng',
		zh: '洪均生',
		years: '1907–1996',
		role: 'Student of Chen Fake',
		photo: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1797273848/hong_eqlvx8.png',
		bio: [
			'Student of Chen Fake from 1930–1944 in Beijing.',
			"Authored Chen-style Practical Methods, documenting and preserving Chen Fake's teachings, with publication completed in 1989 after years of work.",
		],
		video: {
			src: 'https://www.youtube-nocookie.com/embed/8QWq2JbCYUk',
			title: 'Hong Junsheng',
		},
	},
	{
		name: 'Fan Dechen',
		py: 'Fàn Déchén',
		zh: '范德臣',
		years: '1942–',
		role: 'Student of Hong Junsheng',
		photo: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753241102/IMG_4579_vxt6ll.jpg',
		bio: [
			"Hong Junsheng was deeply moved by Fan's discipline and later accepted Fan into his home, making him the only student Hong ever lived with while teaching.",
		],
		video: {
			src: 'https://www.youtube-nocookie.com/embed/I9TvxFQLmHI',
			title: 'Fan Dechen',
		},
	},
	{
		name: 'Jeong Won-il',
		py: 'Zhèng Yuǎnyī',
		zh: '郑远一',
		ko: '정원일',
		role: 'Direct student of Fan Dechen, in Korea',
		photo: 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753331461/MasterJeong_pivfzu.jpg',
		bio: [
			'Maintains the Chen-style Taijiquan Practical Method in Korea. Raphael Smith trained directly under him in Seoul for over four years.',
		],
	},
];

/**
 * /lineage/chen-taijiquan-practical-method: the line through which the
 * Jing Wu Foundation was given permission to teach Chen style Taijiquan
 * Practical Method. Its own page, so /lineage is about Song style only.
 */
const ChenLineagePage = () => (
	<div className='min-h-screen bg-gray-50'>
		<Seo route={CHEN_LINEAGE_PATH} />

		<div className='relative overflow-hidden'>
			<div
				className='absolute inset-0 bg-cover bg-no-repeat'
				style={{ backgroundImage: `url(${lineage2})`, backgroundPosition: 'center 33%' }}
			/>
			<div className='absolute inset-0 bg-black/75' />
			<div className='relative max-w-4xl mx-auto px-4 py-16 md:py-20 text-white text-center'>
				<h1 className='text-3xl md:text-5xl font-bold leading-tight'>
					Chen Style Taijiquan Practical Method Lineage
				</h1>
				<p className='mt-3 text-lg md:text-xl text-white/90'>
					<em>Chénshì Tàijíquán Shíyòng Quánfǎ</em>, <Hanzi>陳式太極拳實用拳法</Hanzi>
				</p>
			</div>
		</div>

		<div className='max-w-4xl mx-auto px-4 py-12 text-lg text-gray-700 leading-relaxed'>
			<p className='mb-4'>
				The Jing Wu Foundation has been given permission to teach Chen style Taijiquan Practical Method{' '}
				<PinyinHanzi py='Chénshì Tàijíquán Shíyòng Quánfǎ' zh='陳式太極拳實用拳法' />, as passed down from Chen
				Fake <PinyinHanzi py='Chén Fākē' zh='陳發科' /> through Hong Junsheng{' '}
				<PinyinHanzi py='Hóng Jūnshēng' zh='洪均生' />, and maintained in Korea by Jeong Won-il{' '}
				<PinyinHanzi py='Zhèng Yuǎnyī' zh='郑远一' />, a direct student of Fan Dechen{' '}
				<PinyinHanzi py='Fàn Déchén' zh='范德臣' />. This system preserves the original martial mechanics and
				internal logic of classical Chen Taiji.
			</p>
			<p className='mb-10'>
				What is taught, and where: <Link to='/classes' className='text-secondary-700 underline'>classes and courses</Link>.
				For Song style Xingyiquan, see the{' '}
				<Link to='/lineage' className='text-secondary-700 underline'>
					Song style Xingyiquan lineage
				</Link>
				.
			</p>

			<div className='space-y-10'>
				{TEACHERS.map((t) => (
					<section key={t.zh} className='bg-white rounded-xl shadow-sm p-6 md:flex gap-6'>
						<img
							src={t.photo}
							alt={t.name}
							loading='lazy'
							className='w-32 h-32 rounded-full object-cover shrink-0 mx-auto md:mx-0 mb-4 md:mb-0'
						/>
						<div className='flex-1'>
							<h2 className='text-2xl font-bold text-gray-900'>
								{t.name} <PinyinHanzi py={t.py} zh={t.zh} />
								{t.ko && (
									<span lang='ko' className='ml-2 text-xl text-gray-600'>
										{t.ko}
									</span>
								)}
							</h2>
							<p className='text-gray-600 mb-3'>
								{t.role}
								{t.years && ` · ${t.years}`}
							</p>
							{t.bio.map((p) => (
								<p key={p} className='mb-3'>
									{p}
								</p>
							))}
							{t.extraImage && (
								<img src={t.extraImage.src} alt={t.extraImage.alt} loading='lazy' className='rounded-lg mt-2 max-h-96' />
							)}
							{t.video && (
								<div className='aspect-video bg-black rounded-lg overflow-hidden mt-2'>
									<iframe
										src={t.video.src}
										title={t.video.title}
										loading='lazy'
										className='w-full h-full'
										allow='accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
										allowFullScreen
									/>
								</div>
							)}
						</div>
					</section>
				))}
			</div>
		</div>
	</div>
);

export default ChenLineagePage;
