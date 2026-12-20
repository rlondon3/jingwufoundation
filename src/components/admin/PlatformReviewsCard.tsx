import { useEffect, useState } from 'react';
import { Eye, EyeOff, MessageSquareQuote, Star, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import platformReviewService, { AdminPlatformReview, platformReviewError } from '../../services/platformReviewService';

/** Members' reviews of the platform: publish them on /elearning, hide or delete */
const PlatformReviewsCard = () => {
	const { showToast } = useToast();
	const [reviews, setReviews] = useState<AdminPlatformReview[] | null>(null);
	const [deleting, setDeleting] = useState<AdminPlatformReview | null>(null);

	const load = () =>
		platformReviewService
			.adminList()
			.then(setReviews)
			.catch(() => setReviews([]));
	useEffect(() => {
		load();
	}, []);

	const publish = async (r: AdminPlatformReview, on: boolean) => {
		try {
			await platformReviewService.setPublished(r.id, on);
			showToast(on ? 'Shown on /elearning' : 'Hidden from /elearning', 'success');
			load();
		} catch (err) {
			showToast(platformReviewError(err, 'Could not change it.'), 'error');
		}
	};

	const waiting = reviews?.filter((r) => !r.is_published).length || 0;

	return (
		<div id='platform-reviews' className='mb-8 rounded-xl bg-white p-6 shadow-lg'>
			<div className='flex flex-wrap items-center justify-between gap-2'>
				<h2 className='m-0 flex items-center gap-2 text-xl font-bold text-gray-900'>
					<MessageSquareQuote className='h-5 w-5 text-secondary-600' />
					E-Learning Reviews
					{waiting > 0 && <span className='rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800'>{waiting} waiting</span>}
				</h2>
				<a href='/elearning#reviews' target='_blank' rel='noreferrer' className='text-sm font-medium text-primary-700 hover:underline'>
					View /elearning
				</a>
			</div>
			<p className='m-0 mt-1 text-sm text-gray-600'>Members' reviews of the platform. They show on /elearning once you publish them; a changed review waits again.</p>
			{reviews && reviews.length === 0 && <p className='m-0 mt-4 text-gray-500'>No reviews yet.</p>}
			<ul className='m-0 mt-4 list-none space-y-3 p-0'>
				{reviews?.map((r) => (
					<li key={r.id} className={`rounded-lg border p-4 ${r.is_published ? 'border-gray-200' : 'border-amber-300 bg-amber-50/50'}`}>
						<div className='flex flex-wrap items-center justify-between gap-2'>
							<p className='m-0 font-medium text-gray-900'>
								{r.name || r.username}{' '}
								<span className='inline-flex align-middle'>
									{[1, 2, 3, 4, 5].map((n) => (
										<Star key={n} className={`h-4 w-4 ${n <= r.rating ? 'fill-secondary-500 text-secondary-500' : 'text-gray-300'}`} />
									))}
								</span>
								<span className='ml-2 text-xs text-gray-500'>{new Date(r.updated_at || r.created_at).toLocaleDateString()}</span>
							</p>
							<div className='flex items-center gap-2'>
								{r.is_published ? (
									<button onClick={() => publish(r, false)} className='inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50'>
										<EyeOff className='h-4 w-4' /> Hide
									</button>
								) : (
									<button onClick={() => publish(r, true)} className='inline-flex items-center gap-1 rounded-lg bg-secondary-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-secondary-600'>
										<Eye className='h-4 w-4' /> Publish
									</button>
								)}
								<button onClick={() => setDeleting(r)} className='rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600' aria-label='Delete review'>
									<Trash2 className='h-4 w-4' />
								</button>
							</div>
						</div>
						<p className='m-0 mt-2 whitespace-pre-line text-gray-700'>{r.text}</p>
					</li>
				))}
			</ul>
			<ConfirmDialog
				isOpen={!!deleting}
				title='Delete this review?'
				message='It is removed for good. The member can write a new one.'
				confirmText='Delete review'
				variant='danger'
				onConfirm={async () => {
					if (!deleting) return;
					await platformReviewService.remove(deleting.id).catch(() => showToast('Could not delete it.', 'error'));
					setDeleting(null);
					load();
				}}
				onCancel={() => setDeleting(null)}
			/>
		</div>
	);
};

export default PlatformReviewsCard;
