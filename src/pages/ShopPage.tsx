import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
	ShoppingCart,
	BookOpen,
	FileText,
	Video,
	Music,
	Download,
	Star,
	Gem,
	CreditCard,
} from 'lucide-react';
import resourceService, { Resource } from '../services/resourceService';
import stripeService from '../services/stripeService';
import paypalService from '../services/paypalService';
import { useToast } from '../contexts/ToastContext';

const shopBanner =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1754526467/raychan-QtHYdJsBRFU-unsplash_vumdfa.jpg';

const ShopPage: React.FC = () => {
	const [resources, setResources] = useState<Resource[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [purchasingResource, setPurchasingResource] = useState<{resourceId: number, method: string} | null>(null);
	const navigate = useNavigate();
	const { showToast } = useToast();

	useEffect(() => {
		const fetchPaidResources = async () => {
			try {
				setLoading(true);
				const allResources = await resourceService.getResources();
				// Filter for paid resources only (price > 0)
				const paidResources = allResources.filter(
					(resource) =>
						resource.price && resource.price > 0 && resource.is_published
				);
				setResources(paidResources);
			} catch (error) {
				console.error('Error fetching paid resources:', error);
				setError('Failed to load resources');
			} finally {
				setLoading(false);
			}
		};

		fetchPaidResources();
	}, []);

	const handlePurchase = async (e: React.MouseEvent, resource: Resource, paymentMethod: 'stripe' | 'paypal' = 'stripe') => {
		e.stopPropagation(); // Prevent card click navigation
		if (!resource.price) return;

		// Set loading state for this resource and payment method
		setPurchasingResource({ resourceId: resource.id, method: paymentMethod });

		try {
			if (paymentMethod === 'paypal') {
				await paypalService.purchaseResourcePublic(resource.id, resource.price);
			} else {
				// Use public purchase method for shop (no auth required)
				await stripeService.purchaseResourcePublic(resource.id, resource.price);
			}
		} catch (error) {
			console.error(`Failed to purchase resource via ${paymentMethod}:`, error);
			showToast(`Failed to initiate ${paymentMethod.toUpperCase()} purchase. Please try again.`, 'error');
		} finally {
			// Clear loading state
			setPurchasingResource(null);
		}
	};

	const handleCardClick = (resource: Resource) => {
		navigate(`/shop/resource/${resource.id}`);
	};


	const getResourceIcon = (type: string) => {
		switch (type) {
			case 'pdf':
			case 'manual':
				return <FileText className='w-6 h-6' />;
			case 'video':
				return <Video className='w-6 h-6' />;
			case 'audio':
				return <Music className='w-6 h-6' />;
			case 'blog':
				return <BookOpen className='w-6 h-6' />;
			default:
				return <Download className='w-6 h-6' />;
		}
	};

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600'></div>
			</div>
		);
	}

	if (error) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<div className='text-center'>
					<p className='text-red-600 mb-4'>{error}</p>
					<button
						onClick={() => window.location.reload()}
						className='btn-primary'
					>
						Try Again
					</button>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen bg-gray-50'>
			{/* Hero Section */}
			<div className='relative h-96 overflow-hidden'>
				<div
					className='absolute inset-0 bg-cover bg-no-repeat'
					style={{
						backgroundImage: `url(${shopBanner})`,
						backgroundPosition: 'center 15%',
					}}
				/>
				<div className='absolute inset-0 bg-black/75' />

				<div className='relative h-full flex items-center justify-center'>
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8 }}
						className='text-center text-white'
					>
						<h1 className='text-4xl md:text-5xl font-bold mb-4'>
							Resource Library
						</h1>
						<p className='text-xl text-white/90 max-w-3xl mx-auto'>
							Access the comprehensive martial arts resources used by our
							virtual students. These authentic materials support your journey
							in traditional Chinese martial arts.
						</p>
					</motion.div>
				</div>
			</div>

			{/* Main Content */}
			<div className='max-w-screen-2xl mx-auto px-4 py-12'>
				{resources.length === 0 ? (
					<div className='text-center py-12'>
						<ShoppingCart className='w-16 h-16 text-gray-400 mx-auto mb-4' />
						<h3 className='text-xl font-semibold text-gray-900 mb-2'>
							No Resources Available
						</h3>
						<p className='text-gray-600'>Check back soon for new resources!</p>
					</div>
				) : (
					<>
						{/* Header */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.8, delay: 0.2 }}
							className='text-center mb-12'
						>
							<h2 className='text-3xl font-bold text-gray-900 mb-4'>
								Premium Training Resources
							</h2>
							<p className='text-lg text-gray-600 max-w-2xl mx-auto'>
								Carefully curated materials from authentic lineages and
								traditional sources. Each resource has been selected to deepen
								your understanding and practice.
							</p>
						</motion.div>

						{/* Resources Grid */}
						<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'>
							{resources.map((resource, index) => (
								<motion.div
									key={resource.id}
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.8, delay: 0.1 * index }}
									className='rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden cursor-pointer flex flex-col h-full relative'
									style={{
										backgroundImage: `url(${resource.thumbnail && resource.thumbnail.trim() !== '' ? resource.thumbnail : 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png'})`,
										backgroundSize: 'cover',
										backgroundPosition: 'center',
										backgroundRepeat: 'no-repeat'
									}}
									onClick={() => handleCardClick(resource)}
								>
									{/* Dark overlay for text readability */}
									<div className='absolute inset-0 bg-black/60 rounded-xl'></div>

									<div className='p-6 flex flex-col flex-grow relative z-10'>
										{/* Resource Type Badge */}
										<div className='flex items-center justify-between mb-3'>
											<span className='inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white/20 text-white backdrop-blur-sm'>
												{getResourceIcon(resource.type)}
												<span className='ml-2 capitalize'>{resource.type}</span>
											</span>
										</div>

										{/* Title */}
										<h3 className='text-xl font-bold text-white mb-2 line-clamp-2'>
											{resource.title}
										</h3>

										{/* Author */}
										<p className='text-sm text-white/80 mb-3'>
											by {resource.author}
										</p>

										{/* Description */}
										{resource.description && (
											<div className='mb-4'>
												<p className='text-white/90 line-clamp-3'>
													{resource.description}
												</p>
												<button 
													onClick={(e) => {
														e.stopPropagation();
														navigate(`/shop/resource/${resource.id}`);
													}}
													className='text-white text-sm mt-1 hover:underline'
												>
													Read more
												</button>
											</div>
										)}

										{/* Price and Action */}
										<div className='pt-4 border-t border-white/20 mt-auto'>
											<div className='flex items-center justify-center mb-4'>
												<span className='text-2xl font-bold text-white'>
													${resource.price}
												</span>
											</div>

											<div className='grid grid-cols-2 gap-2'>
												<button
													onClick={(e) => handlePurchase(e, resource, 'stripe')}
													disabled={purchasingResource !== null}
													className='flex items-center justify-center px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm'
												>
													{purchasingResource?.resourceId === resource.id && purchasingResource?.method === 'stripe' ? (
														<>
															<div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-1"></div>
															Purchasing...
														</>
													) : (
														<>
															<CreditCard className='w-4 h-4 mr-1' />
															Pay with Card
														</>
													)}
												</button>
												
												<button
													onClick={(e) => handlePurchase(e, resource, 'paypal')}
													disabled={purchasingResource !== null}
													className='flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm'
												>
													{purchasingResource?.resourceId === resource.id && purchasingResource?.method === 'paypal' ? (
														<>
															<div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-1"></div>
															Purchasing...
														</>
													) : (
														<>
															<div className='w-4 h-4 bg-white rounded mr-1 flex items-center justify-center'>
																<span className='text-blue-600 font-bold text-xs'>PP</span>
															</div>
															Pay with PayPal
														</>
													)}
												</button>
											</div>
										</div>
									</div>
								</motion.div>
							))}
						</div>
					</>
				)}

				{/* Info Section */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.8, delay: 0.4 }}
					className='bg-white rounded-xl shadow-lg p-8 mt-12'
				>
					<div className='max-w-3xl mx-auto text-center'>
						<h3 className='text-2xl font-bold text-gray-900 mb-4'>
							Why Choose Our Resources?
						</h3>
						<div className='grid grid-cols-1 md:grid-cols-3 gap-6 mt-8'>
							<div className='text-center'>
								<div className='inline-flex items-center justify-center w-12 h-12 bg-primary-100 rounded-lg mb-4'>
									<BookOpen className='w-6 h-6 text-primary-600' />
								</div>
								<h4 className='text-lg font-semibold text-gray-900 mb-2'>
									Authentic Sources
								</h4>
								<p className='text-gray-600'>
									Materials from verified lineages and traditional masters
								</p>
							</div>
							<div className='text-center'>
								<div className='inline-flex items-center justify-center w-12 h-12 bg-primary-100 rounded-lg mb-4'>
									<Star className='w-6 h-6 text-primary-600' />
								</div>
								<h4 className='text-lg font-semibold text-gray-900 mb-2'>
									Curated Quality
								</h4>
								<p className='text-gray-600'>
									Each resource is carefully selected for educational value
								</p>
							</div>
							<div className='text-center'>
								<div className='inline-flex items-center justify-center w-12 h-12 bg-primary-100 rounded-lg mb-4'>
									<Gem className='w-6 h-6 text-primary-600' />
								</div>
								<h4 className='text-lg font-semibold text-gray-900 mb-2'>
									Rare Knowledge
								</h4>
								<p className='text-gray-600'>
									Know what's not readily available elsewhere
								</p>
							</div>
						</div>
					</div>
				</motion.div>
			</div>
		</div>
	);
};

export default ShopPage;
