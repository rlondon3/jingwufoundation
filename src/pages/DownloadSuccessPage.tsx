import React, { useState, useEffect, useRef } from 'react';
import { Download, CheckCircle } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useToast } from '../contexts/ToastContext';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface Resource {
	id: number;
	title: string;
	author: string;
	type: string;
	category?: string;
	content: string;
}

const DownloadSuccessPage = () => {
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const { showToast } = useToast();
	const [resource, setResource] = useState<Resource | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [downloadStarted, setDownloadStarted] = useState(false);
	const [downloadConfirmed, setDownloadConfirmed] = useState(false);
	const hasAutoDownloaded = useRef(false);
	const hasFetched = useRef(false);

	const sessionId = searchParams.get('session_id');

	useEffect(() => {
		const fetchResource = async () => {
			if (!sessionId || hasFetched.current) {
				return;
			}

			if (!sessionId) {
				setError('Invalid download link');
				setLoading(false);
				return;
			}

			hasFetched.current = true;

			try {
				const response = await fetch(
					`${API_BASE_URL}/stripe/shop-info/${sessionId}`
				);

				if (!response.ok) {
					throw new Error('Failed to load resource');
				}

				const data = await response.json();
				setResource(data.resource);

				// Auto-download instantly (only once)
				if (!hasAutoDownloaded.current) {
					hasAutoDownloaded.current = true;
					// Start download immediately
					downloadResource(data.resource);
				}
			} catch (err) {
				setError(
					err instanceof Error ? err.message : 'Failed to load resource'
				);
			} finally {
				setLoading(false);
			}
		};

		fetchResource();
	}, [sessionId]);

	const downloadResource = (res: Resource) => {
		try {
			setDownloadStarted(true);

			// Direct PDF download from backend
			const downloadLink = document.createElement('a');
			downloadLink.href = `${API_BASE_URL}/stripe/shop-download/${sessionId}`;
			downloadLink.download = `${res.title
				.replace(/[^a-zA-Z0-9\s]/g, '')
				.replace(/\s+/g, '-')}.pdf`;
			document.body.appendChild(downloadLink);
			downloadLink.click();
			document.body.removeChild(downloadLink);

			// Reset download state after a brief delay
			setTimeout(() => {
				setDownloadStarted(false);
			}, 1000);
		} catch (error) {
			console.error('Download error:', error);
			setDownloadStarted(false);
			alert('Download failed. Please try again.');
		}
	};

	const handleDownloadConfirmed = () => {
		// Show toast with the confirmation message
		showToast(
			'Thank you for your purchase. You have confirmed your download. Need help? Contact us at admin@jingwupai.org',
			'success',
			5000
		);

		// Navigate to homepage after a brief delay
		setTimeout(() => {
			navigate('/');
		}, 1000);
	};

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='text-center'>
					<div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4'></div>
					<p className='text-gray-600'>Preparing your download...</p>
				</div>
			</div>
		);
	}

	if (error || !resource) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center'>
					<div className='text-red-500 text-5xl mb-4'>⚠️</div>
					<h2 className='text-xl font-bold text-gray-900 mb-2'>
						Download Error
					</h2>
					<p className='text-gray-600 mb-4'>{error || 'Resource not found'}</p>
					<a
						href='/'
						className='bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700'
					>
						Return Home
					</a>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
			<div className='max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center'>
				<div className='text-green-500 text-5xl mb-4'>✅</div>
				<h1 className='text-2xl font-bold text-gray-900 mb-2'>
					Payment Successful!
				</h1>
				<p className='text-gray-600 mb-4'>
					Your purchase of <strong>{resource.title}</strong> is complete.
				</p>

				{!downloadStarted && (
					<p className='text-sm text-gray-500 mb-6'>
						Your download should start automatically...
					</p>
				)}

				{downloadStarted && (
					<p className='text-sm text-green-600 mb-6'>
						✅ Download started! Check your downloads folder.
					</p>
				)}

				<div className='space-y-4'>
					<button
						onClick={() => downloadResource(resource)}
						className='w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 transition-colors'
					>
						<Download size={20} />
						Download Now
					</button>

					{/* Checkbox for download confirmation */}
					<div className='flex items-center space-x-2'>
						<input
							type='checkbox'
							id='downloadConfirmed'
							checked={downloadConfirmed}
							onChange={(e) => setDownloadConfirmed(e.target.checked)}
							className='w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500 focus:ring-2'
						/>
						<label
							htmlFor='downloadConfirmed'
							className='text-sm text-gray-700'
						>
							I confirm that I have successfully downloaded the resource
						</label>
					</div>

					<button
						onClick={handleDownloadConfirmed}
						disabled={!downloadConfirmed}
						className={`w-full px-4 py-3 rounded-lg flex items-center justify-center gap-2 transition-colors ${
							downloadConfirmed
								? 'bg-green-600 text-white hover:bg-green-700'
								: 'bg-gray-300 text-gray-500 cursor-not-allowed'
						}`}
					>
						<CheckCircle size={20} />
						I've Downloaded It
					</button>
				</div>
			</div>
		</div>
	);
};

export default DownloadSuccessPage;
