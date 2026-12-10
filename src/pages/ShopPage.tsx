import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
	Gift,
} from 'lucide-react';
import resourceService, { Resource } from '../services/resourceService';
import ShopEmailDialog from '../components/payments/ShopEmailDialog';
import Seo from '../components/seo/Seo';
import { PUBLICATION_FORMAT, publicationCompanion, publicationPath } from '../seo/publications';
import GiftClaim, { useStoredGift } from '../components/newsletter/GiftClaim';
import newsletterService, { apiError } from '../services/newsletterService';

const shopBanner =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1754526467/raychan-QtHYdJsBRFU-unsplash_vumdfa.jpg';

const ShopPage: React.FC = () => {
	const [resources, setResources] = useState<Resource[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [checkout, setCheckout] = useState<{ resource: Resource; method: 'stripe' | 'paypal' } | null>(null);
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const gift = useStoredGift();
	const [giftError, setGiftError] = useState<string | null>(null);

	// The welcome email links here with ?gift=CODE: check it, remember it in
	// this browser, and take it out of the address bar
	useEffect(() => {
		const code = searchParams.get('gift');
		if (!code) {
			// A code remembered from an earlier visit may be used or expired
			const saved = newsletterService.storedGift();
			if (saved) newsletterService.checkGift(saved.code).catch(() => newsletterService.clearGift());
			return;
		}
		newsletterService
			.checkGift(code)
			.then((info) => {
				newsletterService.storeGift(info);
				setGiftError(null);
			})
			.catch((error) => setGiftError(apiError(error, "We couldn't check your gift code.")));
		const next = new URLSearchParams(searchParams);
		next.delete('gift');
		setSearchParams(next, { replace: true });
	}, [searchParams, setSearchParams]);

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

	// Ask for their email first; the dialog starts checkout
	const handlePurchase = (e: React.MouseEvent, resource: Resource, paymentMethod: 'stripe' | 'paypal' = 'stripe') => {
		e.stopPropagation(); // Prevent card click navigation
		if (!resource.price) return;
		setCheckout({ resource, method: paymentMethod });
	};

	const handleCardClick = (resource: Resource) => {
		navigate(publicationPath(resource.id));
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

	// Shown straight away, so the page opens on its dark header photo
	// (not a blank light screen) while the content below loads
	const hero = (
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
						Publications
					</h1>
					<p className='text-xl text-white/90 max-w-3xl mx-auto'>
						Original books and manuals by the Jing Wu Foundation on the
						theory, method and transmission of Chinese internal martial arts.
					</p>
				</motion.div>
			</div>
		</div>
	);

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50'>
				<Seo route='/publications' />
				{hero}
				<div className='flex flex-col items-center justify-center py-24'>
					<div className='animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600'></div>
					<p className='mt-4 text-gray-600'>Loading publications...</p>
				</div>
			</div>
		);
	}

	if (error) {
		return (
			<div className='min-h-screen bg-gray-50 flex items-center justify-center'>
				<Seo route='/publications' />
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
			<Seo route='/publications' />
			{hero}

			{/* Main Content */}
			<div className='max-w-screen-2xl mx-auto px-4 py-12'>
				{(gift || giftError) && (
					<div
						role='status'
						className={`max-w-3xl mx-auto mb-10 flex items-start gap-3 rounded-lg border p-4 ${
							gift
								? 'border-secondary-200 bg-secondary-50 text-gray-800'
								: 'border-red-200 bg-red-50 text-red-800'
						}`}
					>
						<Gift className='w-5 h-5 mt-0.5 shrink-0 text-secondary-600' />
						<p>
							{gift ? (
								<>
									<strong>Your free ebook is waiting.</strong> Choose any book below and
									select <em>Claim free with gift code</em>. We'll email it to {gift.email}.
								</>
							) : (
								giftError
							)}
						</p>
					</div>
				)}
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
								Books &amp; Manuals
							</h2>
							<p className='text-lg text-gray-600 max-w-2xl mx-auto'>
								Researched and published by the Jing Wu Foundation, drawn from the
								lineages we preserve and teach.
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
										backgroundSize: '70%',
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
										{/* Real links so search engines can follow them to each book */}
										<h3 className='text-xl font-bold text-white mb-2 line-clamp-2'>
											<Link
												to={publicationPath(resource.id)}
												onClick={(e) => e.stopPropagation()}
												className='hover:underline'
											>
												{resource.title}
											</Link>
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
												<Link
													to={publicationPath(resource.id)}
													onClick={(e) => e.stopPropagation()}
													className='inline-block text-white text-sm mt-1 hover:underline'
												>
													Read more
												</Link>
											</div>
										)}

										{publicationCompanion(resource.id) && (
											<p className='text-sm text-white/80 mb-4'>
												Companion to the{' '}
												<Link
													to={publicationCompanion(resource.id)!.path}
													onClick={(e) => e.stopPropagation()}
													className='underline hover:text-white'
												>
													{publicationCompanion(resource.id)!.label}
												</Link>
											</p>
										)}

										{/* Price and Action */}
										<div className='pt-4 border-t border-white/20 mt-auto'>
											<GiftClaim
												resourceId={resource.id}
												title={resource.title}
												variant='card'
											/>
											<div className='flex items-center justify-center mb-4'>
												<span className='text-2xl font-bold text-white'>
													${resource.price}
												</span>
												<span className='ml-2 text-sm text-white/70'>{PUBLICATION_FORMAT}</span>
											</div>

											<div className='grid grid-cols-2 gap-2'>
												<button
													onClick={(e) => handlePurchase(e, resource, 'stripe')}
													className='flex items-center justify-center px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm'
												>
													<CreditCard className='w-4 h-4 mr-1' />
													Pay with Card
												</button>
												
												<button
													onClick={(e) => handlePurchase(e, resource, 'paypal')}
													className='flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm'
												>
													<div className='w-4 h-4 bg-white rounded mr-1 flex items-center justify-center'>
														<span className='text-blue-600 font-bold text-xs'>PP</span>
													</div>
													Pay with PayPal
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
			{checkout && (
				<ShopEmailDialog
					resource={checkout.resource}
					method={checkout.method}
					onClose={() => setCheckout(null)}
				/>
			)}
		</div>
	);
};

export default ShopPage;
