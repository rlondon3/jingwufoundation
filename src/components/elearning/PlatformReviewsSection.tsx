import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import platformReviewService, { MyPlatformReview, PlatformReviews, platformReviewError } from '../../services/platformReviewService';

const Stars = ({ value, size = 'h-4 w-4' }: { value: number; size?: string }) => (
	<span className='inline-flex' aria-label={`${value} out of 5 stars`}>
		{[1, 2, 3, 4, 5].map((n) => (
			<Star key={n} className={`${size} ${n <= Math.round(value) ? 'fill-secondary-500 text-secondary-500' : 'text-gray-300'}`} />
		))}
	</span>
);

const when = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

/** Members' reviews of the platform, and a form for a signed-in member to write theirs */
const ReviewForm = ({ mine, onSaved }: { mine: MyPlatformReview; onSaved: (r: MyPlatformReview) => void }) => {
	const [rating, setRating] = useState(mine?.rating || 0);
	const [text, setText] = useState(mine?.text || '');
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');

	const save = async (e: React.FormEvent) => {
		e.preventDefault();
		setSaving(true);
		setError('');
		try {
			onSaved(await platformReviewService.save(rating, text));
		} catch (err) {
			setError(platformReviewError(err, 'Could not save your review.'));
		} finally {
			setSaving(false);
		}
	};

	return (
		<form onSubmit={save} className='rounded-2xl border border-gray-200 bg-white p-5'>
			<p className='m-0 font-semibold text-gray-900'>{mine ? 'Your review' : 'Write a review'}</p>
			<div className='mt-2 flex gap-1' role='radiogroup' aria-label='Your rating'>
				{[1, 2, 3, 4, 5].map((n) => (
					<button
						key={n}
						type='button'
						role='radio'
						aria-checked={rating === n}
						aria-label={`${n} star${n === 1 ? '' : 's'}`}
						onClick={() => setRating(n)}
						className='p-0.5'
					>
						<Star className={`h-7 w-7 ${n <= rating ? 'fill-secondary-500 text-secondary-500' : 'text-gray-300 hover:text-secondary-300'}`} />
					</button>
				))}
			</div>
			<textarea
				value={text}
				onChange={(e) => setText(e.target.value)}
				rows={4}
				maxLength={2000}
				placeholder='What has training with Jing Wu Pai E-Learning been like for you?'
				className='mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-secondary-500 focus:ring-secondary-500'
			/>
			{error && <p className='m-0 mt-2 text-sm text-red-700'>{error}</p>}
			<div className='mt-3 flex flex-wrap items-center gap-3'>
				<button
					type='submit'
					disabled={saving || !rating || text.trim().length < 10}
					className='rounded-lg bg-secondary-500 px-4 py-2 font-medium text-white hover:bg-secondary-600 disabled:opacity-50'
				>
					{saving ? 'Saving…' : mine ? 'Update review' : 'Send review'}
				</button>
				{mine && (
					<span className='text-sm text-gray-600'>
						{mine.is_published ? 'Shown below.' : 'Thank you! It will appear here once it has been approved.'}
					</span>
				)}
			</div>
		</form>
	);
};

const PlatformReviewsSection = () => {
	const { isAuthenticated } = useAuth();
	const [data, setData] = useState<PlatformReviews | null>(null);
	const [mine, setMine] = useState<MyPlatformReview | undefined>(undefined);
	const [writing, setWriting] = useState(false);

	useEffect(() => {
		platformReviewService
			.list()
			.then(setData)
			.catch(() => setData({ count: 0, average: null, reviews: [] }));
	}, []);
	useEffect(() => {
		if (!isAuthenticated) return setMine(undefined);
		platformReviewService
			.mine()
			.then(setMine)
			.catch(() => setMine(null));
	}, [isAuthenticated]);

	return (
		<section id='reviews' className='scroll-mt-24'>
			<div className='flex flex-wrap items-end justify-between gap-4'>
				<div>
					<h2 className='m-0 text-3xl font-bold text-gray-900'>What members say</h2>
					{data && data.count > 0 && data.average != null && (
						<p className='m-0 mt-2 flex items-center gap-2 text-gray-700'>
							<Stars value={data.average} size='h-5 w-5' />
							<span className='font-semibold'>{data.average.toFixed(1)}</span>
							<span className='text-gray-500'>
								from {data.count} review{data.count === 1 ? '' : 's'}
							</span>
						</p>
					)}
				</div>
				{isAuthenticated && mine !== undefined && !writing && (
					<button
						onClick={() => setWriting(true)}
						className='rounded-lg border border-secondary-500 px-4 py-2 font-medium text-secondary-700 hover:bg-secondary-50'
					>
						{mine ? 'Edit your review' : 'Write a review'}
					</button>
				)}
				{!isAuthenticated && (
					<Link to='/app/login' className='text-sm font-medium text-secondary-700 hover:underline'>
						Members: sign in to write a review
					</Link>
				)}
			</div>

			{isAuthenticated && mine !== undefined && (writing || (mine && !mine.is_published)) && (
				<div className='mt-5'>
					<ReviewForm
						mine={mine}
						onSaved={(r) => {
							setMine(r);
							setWriting(false);
						}}
					/>
				</div>
			)}

			{data && data.reviews.length === 0 && <p className='m-0 mt-6 text-gray-600'>No reviews yet. Members can be the first to share theirs.</p>}
			<div className='mt-6 grid gap-5 md:grid-cols-2'>
				{data?.reviews.map((r) => (
					<figure key={r.id} className='m-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm'>
						<Stars value={r.rating} />
						<blockquote className='m-0 mt-3 whitespace-pre-line text-gray-800'>{r.text}</blockquote>
						<figcaption className='mt-4 text-sm text-gray-600'>
							<span className='font-semibold text-gray-900'>{r.name}</span>
							{r.location ? ` · ${r.location}` : ''} · {when(r.created_at)}
						</figcaption>
					</figure>
				))}
			</div>
		</section>
	);
};

export default PlatformReviewsSection;
