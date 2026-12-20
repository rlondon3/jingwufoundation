import { useState } from 'react';
import { CheckCircle, Loader2, Upload, Youtube } from 'lucide-react';
import { MAX_VIDEO_SECONDS, videoDuration, videoFeedbackService, feedbackError } from '../../services/videoFeedbackService';

export type VideoSource = { youtube_url: string } | { video_id: string } | null;

/**
 * A video by YouTube link (recommended) or by uploading a file (up to 5
 * minutes, private). Reports the chosen source as it changes.
 */
const VideoSourcePicker = ({
	onChange,
	disabled = false,
	recommendYoutube = true,
}: {
	onChange: (source: VideoSource) => void;
	disabled?: boolean;
	recommendYoutube?: boolean;
}) => {
	const [mode, setMode] = useState<'youtube' | 'upload'>('youtube');
	const [link, setLink] = useState('');
	const [progress, setProgress] = useState<number | null>(null);
	const [uploaded, setUploaded] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const choose = (m: 'youtube' | 'upload') => {
		setMode(m);
		setError(null);
		onChange(m === 'youtube' ? (link.trim() ? { youtube_url: link.trim() } : null) : uploaded ? { video_id: uploaded } : null);
	};

	const pickFile = async (file: File | undefined) => {
		if (!file) return;
		setError(null);
		setUploaded(null);
		onChange(null);
		try {
			const seconds = await videoDuration(file);
			if (seconds > MAX_VIDEO_SECONDS + 1) {
				setError(`That video is ${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')} long. Please keep it to 5 minutes.`);
				return;
			}
			setProgress(0);
			const id = await videoFeedbackService.upload(file, setProgress);
			setUploaded(id);
			onChange({ video_id: id });
		} catch (err) {
			setError(feedbackError(err, 'The upload failed. Please try again.'));
		} finally {
			setProgress(null);
		}
	};

	const tab = (m: 'youtube' | 'upload', label: React.ReactNode) => (
		<button
			type='button'
			onClick={() => choose(m)}
			disabled={disabled || progress !== null}
			className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-md ${
				mode === m ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'
			}`}
		>
			{label}
		</button>
	);

	return (
		<div>
			<div className='flex gap-1 rounded-lg bg-gray-100 p-1'>
				{tab(
					'youtube',
					<>
						<Youtube className='h-4 w-4' />
						YouTube link{recommendYoutube ? ' (recommended)' : ''}
					</>
				)}
				{tab(
					'upload',
					<>
						<Upload className='h-4 w-4' />
						Upload a file
					</>
				)}
			</div>
			{mode === 'youtube' ? (
				<div className='mt-3'>
					<input
						type='url'
						value={link}
						disabled={disabled}
						onChange={(e) => {
							setLink(e.target.value);
							onChange(e.target.value.trim() ? { youtube_url: e.target.value.trim() } : null);
						}}
						placeholder='https://youtu.be/…'
						className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500'
					/>
					{recommendYoutube && (
						<p className='m-0 mt-1 text-xs text-gray-500'>
							Upload to YouTube as Unlisted, so only people with the link can see it. Up to 5 minutes.
						</p>
					)}
				</div>
			) : (
				<div className='mt-3'>
					<input
						type='file'
						accept='video/*'
						disabled={disabled || progress !== null}
						onChange={(e) => pickFile(e.target.files?.[0])}
						className='block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-50 file:px-4 file:py-2 file:font-medium file:text-primary-800 hover:file:bg-primary-100'
					/>
					<p className='m-0 mt-1 text-xs text-gray-500'>Up to 5 minutes. Only Jing Wu Pai can see it.</p>
					{progress !== null && (
						<div className='mt-2'>
							<div className='h-2 w-full overflow-hidden rounded-full bg-gray-200'>
								<div className='h-full bg-primary-600 transition-all' style={{ width: `${Math.round(progress * 100)}%` }} />
							</div>
							<p className='m-0 mt-1 flex items-center gap-1.5 text-xs text-gray-600'>
								<Loader2 className='h-3 w-3 animate-spin' />
								Uploading… {Math.round(progress * 100)}%
							</p>
						</div>
					)}
					{uploaded && progress === null && (
						<p className='m-0 mt-2 flex items-center gap-1.5 text-sm text-green-700'>
							<CheckCircle className='h-4 w-4' />
							Uploaded
						</p>
					)}
				</div>
			)}
			{error && <p className='m-0 mt-2 text-sm text-red-600'>{error}</p>}
		</div>
	);
};

export default VideoSourcePicker;
