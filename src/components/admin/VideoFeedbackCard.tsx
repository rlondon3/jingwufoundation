import { useEffect, useState } from 'react';
import { Clock, Loader2, Trash2, Video } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import VideoSourcePicker, { VideoSource } from '../membership/VideoSourcePicker';
import { ReviewVideo } from '../membership/VideoFeedback';
import { feedbackError, VideoReview, videoFeedbackService } from '../../services/videoFeedbackService';

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const length = (s: number | null) => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : null);

const ReplyForm = ({ review, onSaved }: { review: VideoReview; onSaved: (r: VideoReview) => void }) => {
	const { showToast } = useToast();
	const [text, setText] = useState(review.reply_text || '');
	const [source, setSource] = useState<VideoSource>(null);
	const [busy, setBusy] = useState(false);
	const send = async () => {
		setBusy(true);
		try {
			const saved = await videoFeedbackService.reply(review.id, { text, ...(source || {}) });
			onSaved(saved);
			showToast(`Feedback sent to ${review.name}`, 'success');
		} catch (err) {
			showToast(feedbackError(err, 'Could not send the feedback.'), 'error');
		} finally {
			setBusy(false);
		}
	};
	return (
		<div className='mt-3 space-y-3 rounded-lg bg-gray-50 p-3'>
			<label className='block text-sm'>
				<span className='mb-1 block font-medium text-gray-700'>Your feedback</span>
				<textarea
					rows={3}
					value={text}
					onChange={(e) => setText(e.target.value)}
					className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500'
				/>
			</label>
			<div>
				<p className='m-0 mb-1 text-sm font-medium text-gray-700'>Reply video (optional)</p>
				<VideoSourcePicker onChange={setSource} disabled={busy} recommendYoutube={false} />
			</div>
			<div className='flex justify-end'>
				<button
					type='button'
					onClick={send}
					disabled={busy || (!text.trim() && !source)}
					className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium disabled:opacity-50'
				>
					{busy && <Loader2 className='h-4 w-4 animate-spin' />}
					{review.replied_at ? 'Update feedback' : 'Send feedback'}
				</button>
			</div>
		</div>
	);
};

/** Admin dashboard: yearly members' practice videos, waiting ones first */
const VideoFeedbackCard = ({ className = 'mb-8' }: { className?: string }) => {
	const { showToast } = useToast();
	const [reviews, setReviews] = useState<VideoReview[] | null>(null);
	const [replying, setReplying] = useState<number | null>(null);
	const [deleting, setDeleting] = useState<VideoReview | null>(null);

	useEffect(() => {
		videoFeedbackService
			.adminList()
			.then(setReviews)
			.catch(() => setReviews([]));
	}, []);

	const replace = (r: VideoReview) => setReviews((list) => (list || []).map((x) => (x.id === r.id ? r : x)));
	const removeVideo = async () => {
		if (!deleting) return;
		try {
			replace(await videoFeedbackService.deleteVideo(deleting.id));
			showToast('Video removed', 'success');
		} catch (err) {
			showToast(feedbackError(err, 'Could not remove the video.'), 'error');
		} finally {
			setDeleting(null);
		}
	};

	if (!reviews) return null;
	const waiting = reviews.filter((r) => !r.replied_at).length;

	return (
		<div id='video-feedback' className={`bg-white rounded-xl shadow-lg p-6 ${className}`}>
			<div className='flex items-center gap-2 mb-1'>
				<Video className='w-5 h-5 text-primary-600' />
				<h3 className='text-xl font-bold text-gray-900'>Video Reviews</h3>
				{waiting > 0 && (
					<span className='ml-2 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800'>{waiting} waiting</span>
				)}
			</div>
			<p className='text-sm text-gray-600 mb-4'>Yearly Series Pass members send one practice video a month (up to 5 minutes).</p>
			{reviews.length === 0 ? (
				<p className='m-0 text-sm text-gray-500'>No videos yet.</p>
			) : (
				<ul className='m-0 list-none space-y-4 p-0'>
					{reviews.map((r) => (
						<li key={r.id} className='rounded-lg border border-gray-200 p-4'>
							<div className='flex flex-wrap items-start justify-between gap-2'>
								<div>
									<p className='m-0 font-semibold text-gray-900'>{r.name}</p>
									<p className='m-0 text-sm text-gray-500'>
										{day(r.created_at)}
										{length(r.duration_seconds) && ` · ${length(r.duration_seconds)}`}
										{r.replied_at ? ` · answered ${day(r.replied_at)}` : ''}
									</p>
								</div>
								{r.replied_at ? (
									<span className='px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800'>Answered</span>
								) : (
									<span className='inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800'>
										<Clock className='h-3 w-3' />
										Waiting
									</span>
								)}
							</div>
							{r.note && <p className='m-0 mt-2 text-gray-700 whitespace-pre-line'>{r.note}</p>}
							<div className='mt-2'>
								{r.video_deleted ? (
									<p className='m-0 text-sm text-gray-500'>Video removed.</p>
								) : (
									<div className='space-y-2'>
										<ReviewVideo url={r.video_url} youtube={r.youtube_url} label='Their video' />
										<button
											type='button'
											onClick={() => setDeleting(r)}
											className='inline-flex items-center gap-1.5 text-sm text-red-700 hover:underline'
										>
											<Trash2 className='h-4 w-4' />
											Delete video
										</button>
									</div>
								)}
							</div>
							{r.replied_at && replying !== r.id && (
								<div className='mt-3 rounded-lg bg-secondary-50 p-3'>
									{r.reply_text && <p className='m-0 text-gray-800 whitespace-pre-line'>{r.reply_text}</p>}
									{(r.reply_video_url || r.reply_youtube_url) && (
										<div className='mt-2'>
											<ReviewVideo url={r.reply_video_url} youtube={r.reply_youtube_url} label='Your reply video' />
										</div>
									)}
								</div>
							)}
							{replying === r.id ? (
								<ReplyForm
									review={r}
									onSaved={(saved) => {
										replace(saved);
										setReplying(null);
									}}
								/>
							) : (
								<button
									type='button'
									onClick={() => setReplying(r.id)}
									className='mt-3 text-sm font-medium text-primary-700 hover:underline'
								>
									{r.replied_at ? 'Edit feedback' : 'Reply'}
								</button>
							)}
						</li>
					))}
				</ul>
			)}
			<ConfirmDialog
				isOpen={!!deleting}
				title='Delete this video?'
				message={
					deleting?.video_url
						? 'The uploaded video is deleted for good. Your feedback stays.'
						: 'The YouTube link is removed from the review. Your feedback stays.'
				}
				confirmText='Delete video'
				cancelText='Keep it'
				variant='danger'
				onConfirm={removeVideo}
				onCancel={() => setDeleting(null)}
			/>
		</div>
	);
};

export default VideoFeedbackCard;
