import React, { useState, useEffect } from 'react';
import { Upload } from 'lucide-react';
import type { Lesson } from '../../types';
import Alert, { AlertProps } from '../ui/Alert';

interface VideoEditorProps {
	content: Lesson['content'];
	onChange: (content: Lesson['content']) => void;
}

const VideoEditor = ({ content, onChange }: VideoEditorProps) => {
	const [videoUrl, setVideoUrl] = useState(content.videoUrl || '');
	const [description, setDescription] = useState(content.description || '');
	const [isUploadingVideo, setIsUploadingVideo] = useState(false);
	const [alert, setAlert] = useState<AlertProps | null>(null);

	// Update local state when content prop changes (e.g., after refresh)
	useEffect(() => {
		setVideoUrl(content.videoUrl || '');
		setDescription(content.description || '');
	}, [content.videoUrl, content.description]);

	useEffect(() => {
		// Load Cloudinary upload widget script
		const script = document.createElement('script');
		script.src = 'https://upload-widget.cloudinary.com/global/all.js';
		script.async = true;
		document.head.appendChild(script);

		return () => {
			document.head.removeChild(script);
		};
	}, []);

	import { useEffect } from 'react';

	// Add this near the top of your component
	useEffect(() => {
		// Load Cloudinary upload widget script
		const script = document.createElement('script');
		script.src = 'https://upload-widget.cloudinary.com/global/all.js';
		script.async = true;
		document.head.appendChild(script);

		return () => {
			document.head.removeChild(script);
		};
	}, []);

	const handleVideoUpload = () => {
		// @ts-ignore
		if (window.cloudinary) {
			// @ts-ignore
			window.cloudinary
				.createUploadWidget(
					{
						cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,
						uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET,
						resourceType: 'video',
						maxFileSize: 2000000000, // 2GB
						sources: ['local'],
						multiple: false,
						folder: 'lesson-videos',
					},
					(error: any, result: any) => {
						if (!error && result && result.event === 'success') {
							const uploadedVideoUrl = result.info.secure_url;
							setVideoUrl(uploadedVideoUrl);
							onChange({
								...content,
								videoUrl: uploadedVideoUrl,
							});
							setAlert({
								type: 'success',
								title: 'Upload Successful',
								message: 'Video uploaded successfully!',
								onClose: () => setAlert(null),
							});
						} else if (error) {
							setAlert({
								type: 'error',
								title: 'Upload Failed',
								message: error.message || 'Upload failed',
								onClose: () => setAlert(null),
							});
						}
					}
				)
				.open();
		}
	};

	const handleVideoUrlBlur = () => {
		onChange({
			...content,
			videoUrl,
		});
	};

	const handleDescriptionBlur = () => {
		onChange({
			...content,
			description,
		});
	};

	return (
		<div className='space-y-4'>
			{alert && (
				<Alert
					type={alert.type}
					title={alert.title}
					message={alert.message}
					onClose={alert.onClose}
				/>
			)}
			<div>
				<label className='block text-sm font-medium text-gray-700 mb-1'>
					Video URL
				</label>
				<div className='flex gap-2'>
					<input
						type='url'
						value={videoUrl}
						onChange={(e) => {
							setVideoUrl(e.target.value);
						}}
						onBlur={handleVideoUrlBlur}
						className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
						placeholder='https://example.com/video.mp4 or upload video'
					/>
					<div className='relative'>
						<label
							htmlFor='video-upload'
							className={`flex items-center justify-center w-10 h-10 bg-secondary-500 text-white rounded-lg cursor-pointer hover:bg-secondary-600 transition-colors ${
								isUploadingVideo ? 'opacity-50 cursor-not-allowed' : ''
							}`}
						>
							<Upload className='w-5 h-5' />
						</label>
						<input
							type='file'
							id='video-upload'
							accept='video/*'
							onChange={handleVideoUpload}
							className='hidden'
							disabled={isUploadingVideo}
						/>
					</div>
				</div>
				{isUploadingVideo && (
					<p className='text-sm text-blue-600 mt-1'>Uploading video...</p>
				)}
			</div>
			<div>
				<label className='block text-sm font-medium text-gray-700 mb-1'>
					Description
				</label>
				<textarea
					value={description}
					onChange={(e) => {
						setDescription(e.target.value);
					}}
					onBlur={handleDescriptionBlur}
					className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
					rows={4}
					placeholder='Enter video description'
				/>
			</div>
		</div>
	);
};

export default VideoEditor;
