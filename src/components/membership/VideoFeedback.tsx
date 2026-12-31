import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle, Clock, ExternalLink, Loader2, Video, X } from 'lucide-react';
import VideoSourcePicker, { VideoSource } from './VideoSourcePicker';
import FeedbackScope from './FeedbackScope';
import { feedbackError, VideoFeedbackStatus, VideoReview, videoFeedbackService } from '../../services/videoFeedbackService';

import FeedbackNotice from '../feedbackLicense/FeedbackNotice';
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
const nextOn = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });

/** A review's video: the private upload plays inline; a YouTube link opens YouTube */
export const ReviewVideo = ({ url, youtube, label }: { url: string | null; youtube: string | null; label: string }) =>
	url ? (
		<video src={url} controls preload='metadata' className='w-full max-h-80 rounded-lg bg-black' aria-label={label} />
	) : youtube ? (
		<a href={youtube} target='_blank' rel='noopener noreferrer' className='inline-flex items-center gap-1.5 font-medium text-primary-700 hover:underline'>
			<ExternalLink className='h-4 w-4' />
			{label} on YouTube
		</a>
	) : null;

const SendModal = ({ onClose, onSent }: { onClose: () => void; onSent: (r: VideoReview) => void }) => {
	const [source, setSource] = useState<VideoSource>(null);
	const [note, setNote] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sent, setSent] = useState(false);

	const send = async () => {
		if (!source) return;
		setBusy(true);
		setError(null);
		try {
			const review = await videoFeedbackService.submit({ ...source, note });
			setSent(true);
			onSent(review);
		} catch (err) {
			setError(feedbackError(err, 'Could not send your video.'));
		} finally {
			setBusy(false);
		}
	};

	return createPortal(
		<div
			className='fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4'
			role='dialog'
			aria-modal='true'
			aria-labelledby='video-feedback-title'
			onClick={onClose}
			onKeyDown={(e) => {
				e.stopPropagation();
				if (e.key === 'Escape') onClose();
			}}
		>
			<div className='w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white shadow-xl' onClick={(e) => e.stopPropagation()}>
				<div className='flex items-start justify-between gap-4 border-b border-gray-200 p-5'>
					<div>
						<h2 id='video-feedback-title' className='m-0 text-lg font-semibold text-gray-900'>
							Send a video for review
						</h2>
						<p className='m-0 mt-1 text-sm text-gray-600'>One a month, up to 5 minutes. You'll get feedback here and in Messages.</p>
					</div>
					<button type='button' onClick={onClose} aria-label='Close' className='text-gray-400 hover:text-gray-600'>
						<X className='h-5 w-5' />
					</button>
				</div>
				{sent ? (
					<div className='p-8 text-center'>
						<CheckCircle className='mx-auto h-12 w-12 text-green-500' />
						<p className='m-0 mt-3 font-semibold text-gray-900'>Your video is sent.</p>
						<p className='m-0 mt-1 text-gray-600'>We'll let you know in Messages when your feedback is ready.</p>
						<button type='button' onClick={onClose} className='mt-5 px-5 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium'>
							Done
						</button>
					</div>
				) : (
					<div className='space-y-4 p-5'>
						<VideoSourcePicker onChange={setSource} disabled={busy} />
						<label className='block text-sm'>
							<span className='mb-1 block font-medium text-gray-700'>What should we look at? (optional)</span>
							<textarea
								rows={3}
								value={note}
								onChange={(e) => setNote(e.target.value)}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500'
							/>
							<FeedbackNotice className='mt-1' />
						</label>
						<FeedbackScope />
						{error && <p className='m-0 text-sm text-red-600'>{error}</p>}
						<div className='flex justify-end gap-2'>
							<button type='button' onClick={onClose} className='px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50'>
								Cancel
							</button>
							<button
								type='button'
								onClick={send}
								disabled={busy || !source}
								className='inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium disabled:opacity-60'
							>
								{busy && <Loader2 className='h-4 w-4 animate-spin' />}
								Send video
							</button>
						</div>
					</div>
				)}
			</div>
		</div>,
		document.body
	);
};

/**
 * Dashboard: video feedback for yearly Series Pass members. Shows this
 * month's send button and past reviews with their feedback. Nothing for others.
 */
const VideoFeedback = () => {
	const [status, setStatus] = useState<VideoFeedbackStatus | null>(null);
	const [open, setOpen] = useState(false);
	const load = useCallback(() => {
		videoFeedbackService
			.get()
			.then(setStatus)
			.catch(() => setStatus(null));
	}, []);
	useEffect(load, [load]);

	if (!status?.eligible && !status?.reviews.length) return null;

	return (
		<section id='video-feedback' aria-labelledby='video-feedback-heading' className='mb-8 rounded-xl border border-gray-200 bg-white p-5 shadow-sm'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<h2 id='video-feedback-heading' className='m-0 flex items-center gap-2 text-lg font-semibold text-gray-900'>
					<Video className='h-5 w-5 text-secondary-600' />
					Video review
				</h2>
				{status.eligible && (
					<button
						type='button'
						onClick={() => setOpen(true)}
						disabled={status.used}
						className='inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary-600 hover:bg-secondary-700 text-white text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-secondary-600'
					>
						<Video className='h-4 w-4' />
						{status.used ? `Video sent · next on ${nextOn(status.next_on)}` : 'Send a video for review'}
					</button>
				)}
			</div>
			{status.reviews.length === 0 ? (
				<p className='m-0 mt-2 text-sm text-gray-600'>Send one practice video a month, up to 5 minutes, and get feedback on it.</p>
			) : (
				<ul className='m-0 mt-4 list-none space-y-4 p-0'>
					{status.reviews.map((r) => (
						<li key={r.id} className='rounded-lg border border-gray-200 p-4'>
							<p className='m-0 text-sm text-gray-500'>Sent {day(r.created_at)}</p>
							{r.note && <p className='m-0 mt-1 text-gray-700 whitespace-pre-line'>{r.note}</p>}
							<div className='mt-2'>
								{r.video_deleted ? (
									<p className='m-0 text-sm text-gray-500'>Your video was removed after review.</p>
								) : (
									<ReviewVideo url={r.video_url} youtube={r.youtube_url} label='Your video' />
								)}
							</div>
							{r.replied_at ? (
								<div className='mt-3 rounded-lg bg-secondary-50 p-3'>
									<p className='m-0 text-sm font-semibold text-secondary-800'>Feedback · {day(r.replied_at)}</p>
									{r.reply_text && <p className='m-0 mt-1 text-gray-800 whitespace-pre-line'>{r.reply_text}</p>}
									{(r.reply_video_url || r.reply_youtube_url) && (
										<div className='mt-2'>
											<ReviewVideo url={r.reply_video_url} youtube={r.reply_youtube_url} label='Feedback video' />
										</div>
									)}
								</div>
							) : (
								<p className='m-0 mt-3 flex items-center gap-1.5 text-sm text-gray-600'>
									<Clock className='h-4 w-4' />
									Waiting for feedback
								</p>
							)}
						</li>
					))}
				</ul>
			)}
			{open && (
				<SendModal
					onClose={() => setOpen(false)}
					onSent={(review) => setStatus((s) => (s ? { ...s, used: true, reviews: [review, ...s.reviews] } : s))}
				/>
			)}
		</section>
	);
};

export default VideoFeedback;
