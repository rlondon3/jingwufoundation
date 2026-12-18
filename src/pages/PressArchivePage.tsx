import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { pressArchiveSeo } from '../seo/routes';
import { PRESS_ARCHIVE } from '../content/pressArchive';

/**
 * /lineage/raphael-smith/press: news from China naming Raphael Smith, with
 * links to the originals and archived copies. Not indexed, not in the sitemap.
 */

const BackToProfile = () => (
	<Link
		to='/lineage/raphael-smith'
		className='inline-flex items-center gap-1 text-secondary-600 hover:text-secondary-700'
	>
		<ArrowLeft className='w-4 h-4' /> Back to Raphael Smith
	</Link>
);

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
	<a
		href={href}
		target='_blank'
		rel='noopener noreferrer'
		className='inline-flex items-center gap-1 text-secondary-600 hover:underline'
	>
		{children}
		<ExternalLink className='w-3.5 h-3.5' aria-hidden='true' />
	</a>
);

const formatDate = (iso: string) =>
	new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC',
	});

const PressArchivePage = () => {
	// Braces matter: an effect returning scrollTo's Promise crashes React on unmount
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo data={pressArchiveSeo()} />

			<article className='max-w-3xl mx-auto px-4 sm:px-6 py-12 text-gray-700 leading-relaxed text-base md:text-lg'>
				<nav aria-label='Breadcrumb' className='text-sm mb-8'>
					<BackToProfile />
				</nav>

				<h1 className='text-3xl md:text-4xl font-bold text-gray-900 mb-4'>News from China</h1>
				<p className='mb-10'>
					Reports from the Chinese press that name Raphael Smith (<em>Shǐ Lèfēi</em>,{' '}
					<span lang='zh'>史乐飞</span>). Many reports from those years are no longer online, so
					each is listed with a link to the original and to an archived copy.
				</p>

				<ol className='space-y-8'>
					{PRESS_ARCHIVE.map((item) => (
						<li key={item.original} className='bg-white rounded-xl shadow p-6'>
							<p className='text-sm text-gray-500 mb-1'>
								<time dateTime={item.date}>{formatDate(item.date)}</time> · {item.outlet} (
								{item.outletPinyin && <em>{item.outletPinyin}</em>}
								{item.outletPinyin && ', '}
								<span lang='zh'>{item.outletZh}</span>)
								{item.author && (
									<>
										{' '}
										· <span lang='zh'>{item.author}</span>
									</>
								)}
							</p>
							<h2 className='text-xl font-semibold text-gray-900' lang='zh'>
								{item.headlineZh}
							</h2>
							<p className='text-gray-600 mb-3'>{item.headline}</p>
							<p className='text-sm text-gray-500 mb-3'>{item.about}</p>
							<blockquote className='border-l-4 border-secondary-300 pl-4 mb-4'>
								<p lang='zh' className='text-gray-900'>
									“{item.quoteZh}”
								</p>
								<p className='text-base text-gray-600 mt-1'>{item.quote}</p>
							</blockquote>
							{item.note && <p className='text-sm text-gray-500 mb-3'>{item.note}</p>}
							<p className='flex flex-wrap gap-x-6 gap-y-1 text-base'>
								<Out href={item.original}>Original</Out>
								{item.archived && <Out href={item.archived}>Archived copy</Out>}
							</p>
						</li>
					))}
				</ol>

				<nav aria-label='Breadcrumb' className='text-sm mt-12'>
					<BackToProfile />
				</nav>
			</article>
		</div>
	);
};

export default PressArchivePage;
