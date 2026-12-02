import React, { useState, useEffect, useRef, useCallback } from 'react';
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
	const [downloadComplete, setDownloadComplete] = useState(false);
	const [downloadConfirmed, setDownloadConfirmed] = useState(false);
	const hasAutoDownloaded = useRef(false);
	const hasFetched = useRef(false);

	const sessionId = searchParams.get('session_id');
	const orderId = searchParams.get('order_id');
	const isPayPal = searchParams.get('paypal') === 'true';

	// PayPal sends token parameter for order identification
	const paypalToken = searchParams.get('token');

	const downloadResource = useCallback(async (res: Resource) => {
		try {
			setDownloadStarted(true);
			setDownloadComplete(false);

			// Determine download URL
			const paypalId = orderId || paypalToken;
			let downloadUrl: string;
			if (isPayPal && paypalId) {
				downloadUrl = `${API_BASE_URL}/paypal/shop-download/${paypalId}`;
			} else if (sessionId) {
				downloadUrl = `${API_BASE_URL}/stripe/shop-download/${sessionId}`;
			} else {
				throw new Error('Missing payment information for download');
			}

			// Fetch the PDF (waits for backend to finish processing)
			const response = await fetch(downloadUrl);

			if (!response.ok) {
				throw new Error('Download failed');
			}

			// Get the blob and trigger download
			const blob = await response.blob();
			const url = window.URL.createObjectURL(blob);
			const downloadLink = document.createElement('a');
			downloadLink.href = url;
			downloadLink.download = `${res.title
				.replace(/[^a-zA-Z0-9\s]/g, '')
				.replace(/\s+/g, '-')}.pdf`;
			document.body.appendChild(downloadLink);
			downloadLink.click();
			document.body.removeChild(downloadLink);
			window.URL.revokeObjectURL(url);

			// Download is complete once blob is received
			setDownloadComplete(true);
		} catch (error) {
			console.error('Download error:', error);
			setDownloadStarted(false);
			setDownloadComplete(false);
			alert('Download failed. Please try again.');
		}
	}, [isPayPal, orderId, sessionId, paypalToken]);

	useEffect(() => {
		const fetchResource = async () => {
			// Check if we have either sessionId (Stripe) or PayPal parameters
			const paypalId = orderId || paypalToken;
			if ((!sessionId && !paypalId) || hasFetched.current) {
				return;
			}

			if (!sessionId && !paypalId) {
				setError('Invalid download link');
				setLoading(false);
				return;
			}

			hasFetched.current = true;

			try {
				let response;
				if (isPayPal && paypalId) {
					// PayPal order - first capture the order, then get info
					const captureResponse = await fetch(`${API_BASE_URL}/paypal/capture/${paypalId}`, {
						method: 'POST'
					});

					if (!captureResponse.ok) {
						throw new Error('Failed to capture PayPal order');
					}

					// Now get the shop info
					response = await fetch(`${API_BASE_URL}/paypal/shop-info/${paypalId}`);
				} else if (sessionId) {
					// Stripe session
					response = await fetch(`${API_BASE_URL}/stripe/shop-info/${sessionId}`);
				} else {
					throw new Error('Missing payment information');
				}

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
	}, [sessionId, orderId, isPayPal, paypalToken, downloadResource]);

	const handleDownloadConfirmed = () => {
		// Show toast with the confirmation message
		showToast(
			'Thank you for your purchase. You have confirmed your download. Need help? Contact us at admin@jingwupai.org',
			'success',
			5000
		);

		// Navigate back to shop after a brief delay (since this is a shop purchase)
		setTimeout(() => {
			navigate('/publications');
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
						href='/publications'
						className='bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700'
					>
						Return to Publications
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

				{downloadStarted && !downloadComplete && (
					<div className='mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg'>
						<div className='flex items-center justify-center gap-2 mb-2'>
							<div className='animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600'></div>
							<p className='text-sm font-semibold text-blue-800'>
								Processing your download...
							</p>
						</div>
						<p className='text-xs text-blue-600'>
							Large files may take 3-5 minutes to process. Please be patient and keep this window open.
						</p>
						<p className='text-xs text-blue-600 mt-1'>
							Your download will start automatically when ready.
						</p>
					</div>
				)}

				{downloadComplete && (
					<div className='mb-6 p-4 bg-green-50 border border-green-200 rounded-lg'>
						<div className='flex items-center justify-center gap-2 mb-2'>
							<CheckCircle className='w-5 h-5 text-green-600' />
							<p className='text-sm font-semibold text-green-800'>
								Download complete!
							</p>
						</div>
						<p className='text-xs text-green-600'>
							Check your downloads folder. If you didn't receive it, click "Download Now" below.
						</p>
					</div>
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
