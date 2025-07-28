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

	const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// File validation
		if (file.size > 2 * 1024 * 1024 * 1024) {
			// 2GB limit for videos
			setAlert({
				type: 'error',
				title: 'File Too Large',
				message: 'Please choose a video smaller than 2GB',
				onClose: () => setAlert(null),
			});
			return;
		}

		if (!file.type.startsWith('video/')) {
			setAlert({
				type: 'error',
				title: 'Invalid File Type',
				message: 'Please choose a video file',
				onClose: () => setAlert(null),
			});
			return;
		}

		try {
			setIsUploadingVideo(true);

			// Prepare FormData for Cloudinary
			const uploadData = new FormData();
			uploadData.append('file', file);
			uploadData.append(
				'upload_preset',
				import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
			);
			uploadData.append('resource_type', 'video');

			// Use the chunked upload endpoint for large files
			const response = await fetch(
				`https://api.cloudinary.com/v1_1/${
					import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
				}/upload`,
				{
					method: 'POST',
					body: uploadData,
				}
			);

			if (!response.ok) {
				throw new Error('Upload failed');
			}

			const data = await response.json();

			// Update with Cloudinary URL
			const uploadedVideoUrl = data.secure_url;
			setVideoUrl(uploadedVideoUrl);

			// Immediately update parent component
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
		} catch (error) {
			console.error('Upload error:', error);
			setAlert({
				type: 'error',
				title: 'Upload Failed',
				message: 'Failed to upload video. Please try again.',
				onClose: () => setAlert(null),
			});
		} finally {
			setIsUploadingVideo(false);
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
