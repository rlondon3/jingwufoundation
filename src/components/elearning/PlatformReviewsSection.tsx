import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import platformReviewService, { PlatformReviews } from '../../services/platformReviewService';

export const Stars = ({ value, size = 'h-4 w-4' }: { value: number; size?: string }) => (
	<span className='inline-flex' aria-label={`${value} out of 5 stars`}>
		{[1, 2, 3, 4, 5].map((n) => (
			<Star key={n} className={`${size} ${n <= Math.round(value) ? 'fill-secondary-500 text-secondary-500' : 'text-gray-300'}`} />
		))}
	</span>
);

const when = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

/** Members' published reviews of the platform (they're asked for them; nobody writes one unasked) */
const PlatformReviewsSection = () => {
	const [data, setData] = useState<PlatformReviews | null>(null);
	useEffect(() => {
		platformReviewService
			.list()
			.then(setData)
			.catch(() => setData({ count: 0, average: null, reviews: [] }));
	}, []);
	if (!data || data.count === 0) return null;

	return (
		<div className='border-t border-gray-200 bg-white'>
		<section id='reviews' className='mx-auto max-w-6xl scroll-mt-24 px-4 py-16'>
			<h2 className='m-0 text-3xl font-bold text-gray-900'>What members say</h2>
			{data.average != null && (
				<p className='m-0 mt-2 flex items-center gap-2 text-gray-700'>
					<Stars value={data.average} size='h-5 w-5' />
					<span className='font-semibold'>{data.average.toFixed(1)}</span>
					<span className='text-gray-500'>
						from {data.count} review{data.count === 1 ? '' : 's'}
					</span>
				</p>
			)}
			<div className='mt-6 grid gap-5 md:grid-cols-2'>
				{data.reviews.map((r) => (
					<figure key={r.id} className='m-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm'>
						{r.rating ? <Stars value={r.rating} /> : null}
						<blockquote className='m-0 mt-3 whitespace-pre-line text-gray-800'>{r.text}</blockquote>
						<figcaption className='mt-4 text-sm text-gray-600'>
							<span className='font-semibold text-gray-900'>{r.name}</span>
							{r.location ? ` · ${r.location}` : ''} · {when(r.created_at)}
						</figcaption>
					</figure>
				))}
			</div>
		</section>
		</div>
	);
};

export default PlatformReviewsSection;
