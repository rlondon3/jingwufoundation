import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import {
	ShoppingCart,
	ArrowLeft,
	FileText,
	Video,
	Music,
	BookOpen,
	Download,
	CreditCard,
	Share2,
} from 'lucide-react';
import resourceService, { Resource } from '../services/resourceService';
import stripeService from '../services/stripeService';
import paypalService from '../services/paypalService';
import { useToast } from '../contexts/ToastContext';

const ShopResourcePage: React.FC = () => {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const { showToast } = useToast();
	const [resource, setResource] = useState<Resource | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const fetchResource = async () => {
			if (!id) {
				setError('Invalid resource ID');
				setLoading(false);
				return;
			}

			try {
				setLoading(true);
				const foundResource = await resourceService.getResource(parseInt(id));
				
				// Verify it's a shop resource (has price and is published)
				if (!foundResource || !foundResource.price || foundResource.price <= 0 || !foundResource.is_published) {
					setError('Resource not found');
				} else {
					setResource(foundResource);
				}
			} catch (error) {
				console.error('Error fetching resource:', error);
				setError('Failed to load resource');
			} finally {
				setLoading(false);
			}
		};

		fetchResource();
	}, [id]);

	const handlePurchase = async (paymentMethod: 'stripe' | 'paypal' = 'stripe') => {
		if (!resource || !resource.price) return;

		try {
			if (paymentMethod === 'paypal') {
				await paypalService.purchaseResourcePublic(resource.id, resource.price);
			} else {
				await stripeService.purchaseResourcePublic(resource.id, resource.price);
			}
		} catch (error) {
			console.error(`Failed to purchase resource via ${paymentMethod}:`, error);
			showToast(`Failed to initiate ${paymentMethod.toUpperCase()} purchase. Please try again.`, 'error');
		}
	};

	const getResourceIcon = (type: string) => {
		switch (type) {
			case 'pdf':
			case 'manual':
				return <FileText className='w-8 h-8' />;
			case 'video':
				return <Video className='w-8 h-8' />;
			case 'audio':
				return <Music className='w-8 h-8' />;
			case 'blog':
				return <BookOpen className='w-8 h-8' />;
			default:
				return <Download className='w-8 h-8' />;
		}
	};

	const getShareUrl = () => {
		if (!resource) return window.location.href;
		// Use the backend API URL for meta tag injection
		const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002';
		return `${apiBaseUrl}/api/meta/resource/${resource.id}`;
	};

	const handleShare = async () => {
		if (!resource) return;

		const shareUrl = getShareUrl();

		if (navigator.share) {
			try {
				await navigator.share({
					title: resource.title,
					text: resource.description || `${resource.title} by ${resource.author} - Premium martial arts resource`,
					url: shareUrl,
				});
				showToast('Resource shared successfully!', 'success');
			} catch (error) {
				// Fallback to copying URL if share fails or is cancelled
				if ((error as Error).name !== 'AbortError') {
					copyToClipboard();
				}
			}
		} else {
			copyToClipboard();
		}
	};

	const copyToClipboard = async () => {
		try {
			const shareUrl = getShareUrl();
			await navigator.clipboard.writeText(shareUrl);
			showToast('URL copied to clipboard!', 'success');
		} catch (error) {
			console.error('Failed to copy to clipboard:', error);
			showToast('Failed to copy link. Please try again.', 'error');
		}
	};

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600'></div>
			</div>
		);
	}

	if (error || !resource) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='text-center'>
					<p className='text-red-600 mb-4'>{error || 'Resource not found'}</p>
					<button
						onClick={() => navigate('/shop')}
						className='btn-primary'
					>
						Back to Shop
					</button>
				</div>
			</div>
		);
	}

	const metaDescription = resource.description || `${resource.title} by ${resource.author} - Premium martial arts resource`;

	return (
		<>
			<Helmet>
				<title>{`${resource.title} - Jing Wu Foundation Shop`}</title>
				<meta name="description" content={metaDescription} />
				<meta property="og:title" content={resource.title} />
				<meta property="og:description" content={metaDescription} />
				<meta property="og:type" content={resource.is_add_on ? "product" : "article"} />
				<meta property="og:url" content={getShareUrl()} />
				{resource.thumbnail && (
					<meta property="og:image" content={resource.thumbnail} />
				)}
				{resource.is_add_on && resource.price && (
					<>
						<meta property="product:price:amount" content={resource.price.toString()} />
						<meta property="product:price:currency" content="USD" />
					</>
				)}
				<meta name="twitter:card" content="summary_large_image" />
				<meta name="twitter:title" content={resource.title} />
				<meta name="twitter:description" content={metaDescription} />
				{resource.thumbnail && (
					<meta name="twitter:image" content={resource.thumbnail} />
				)}
				<link rel="canonical" href={getShareUrl()} />
			</Helmet>

			<div className='min-h-screen bg-gray-50'>
				{/* Header */}
				<div className='bg-white border-b border-gray-200 sticky top-0 z-10'>
					<div className='max-w-screen-2xl mx-auto px-4 py-4'>
						<button
							onClick={() => navigate('/shop')}
							className='flex items-center text-gray-600 hover:text-gray-900 transition-colors'
						>
							<ArrowLeft className='w-5 h-5 mr-2' />
							Back to Shop
						</button>
					</div>
				</div>

				{/* Main Content */}
				<div className='max-w-screen-xl mx-auto px-4 py-12'>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8 }}
						className='space-y-8'
					>
						{/* Header Section with Avatar and Title */}
						<div className='flex items-start gap-6'>
							{/* Resource Avatar Image */}
							{resource.thumbnail && resource.thumbnail.trim() !== '' ? (
								<img
									src={resource.thumbnail}
									alt={resource.title}
									className='w-24 h-24 object-cover rounded-xl shadow-lg bg-white flex-shrink-0'
									onError={(e) => {
										const target = e.target as HTMLImageElement;
										target.src = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';
									}}
								/>
							) : (
								<img
									src='https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png'
									alt={resource.title}
									className='w-24 h-24 object-cover rounded-xl shadow-lg bg-white flex-shrink-0'
								/>
							)}

							{/* Title and Meta Info */}
							<div className='flex-1 space-y-3'>
								{/* Type Badge */}
								<div className='flex items-center'>
									<span className='inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-800'>
										<span className='mr-2'>{getResourceIcon(resource.type)}</span>
										<span className='capitalize'>{resource.type}</span>
									</span>
								</div>

								{/* Title */}
								<h1 className='text-4xl font-bold text-gray-900'>
									{resource.title}
								</h1>

								{/* Author */}
								<p className='text-xl text-gray-600'>
									by {resource.author}
								</p>
							</div>
						</div>

						{/* Description */}
						{resource.description && resource.description.trim() !== '' ? (
							<div className='prose prose-lg max-w-none'>
								<p className='text-gray-700 leading-relaxed text-lg'>
									{resource.description}
								</p>
							</div>
						) : (
							<div className='bg-gray-50 border border-gray-200 rounded-lg p-6'>
								<p className='text-gray-600 text-base italic'>
									No description available for this resource.
								</p>
							</div>
						)}

						{/* Purchase and Share Section */}
						<div className='grid grid-cols-1 lg:grid-cols-2 gap-8'>
							{/* Price and Purchase */}
							<div className='bg-white rounded-lg p-6 shadow-lg border border-gray-200'>
								<div className='text-center space-y-4'>
									<div>
										<span className='text-4xl font-bold text-primary-600'>
											${resource.price}
										</span>
										<p className='text-sm text-gray-500 mt-1'>
											One-time purchase
										</p>
									</div>

									<div className='grid grid-cols-2 gap-3'>
										<button
											onClick={() => handlePurchase('stripe')}
											className='flex items-center justify-center px-4 py-4 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-semibold'
										>
											<CreditCard className='w-5 h-5 mr-2' />
											Pay with Card
										</button>

										<button
											onClick={() => handlePurchase('paypal')}
											className='flex items-center justify-center px-4 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold'
										>
											<div className='w-5 h-5 bg-white rounded mr-2 flex items-center justify-center'>
												<span className='text-blue-600 font-bold text-xs'>PP</span>
											</div>
											Pay with PayPal
										</button>
									</div>

									<p className='text-xs text-gray-500'>
										Secure payment processed by Stripe or PayPal
									</p>
								</div>
							</div>

							{/* Share Section */}
							<div className='bg-gray-50 rounded-lg p-6 border border-gray-200'>
								<h3 className='font-semibold text-gray-900 mb-4'>
									Share this resource:
								</h3>
								<div className='space-y-3'>
									<input
										type='text'
										value={getShareUrl()}
										readOnly
										className='w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white'
									/>
									<div className='grid grid-cols-2 gap-3'>
										<button
											onClick={copyToClipboard}
											className='px-3 py-2 bg-gray-800 text-white rounded-md text-sm hover:bg-gray-700 transition-colors'
										>
											Copy Link
										</button>
										{'share' in navigator && (
											<button
												onClick={handleShare}
												className='flex items-center justify-center px-3 py-2 bg-primary-600 text-white rounded-md text-sm hover:bg-primary-700 transition-colors'
											>
												<Share2 className='w-4 h-4 mr-2' />
												Share
											</button>
										)}
									</div>
								</div>
							</div>
						</div>
					</motion.div>

					{/* About Section */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8, delay: 0.2 }}
						className='mt-16 bg-white rounded-xl shadow-lg p-8'
					>
						<h2 className='text-2xl font-bold text-gray-900 mb-6 text-center'>
							About Our Resources
						</h2>
						<div className='max-w-3xl mx-auto text-center text-gray-600'>
							<p>
								Our premium resources are carefully curated materials from authentic 
								lineages and traditional masters. Each resource has been selected to 
								deepen your understanding and practice of traditional Chinese martial arts.
							</p>
						</div>
					</motion.div>
				</div>
			</div>
		</>
	);
};

export default ShopResourcePage;