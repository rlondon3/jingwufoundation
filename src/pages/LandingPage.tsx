import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import NewsletterSignup from '../components/newsletter/NewsletterSignup';
import Seo from '../components/seo/Seo';
import {
	Scroll,
	BookOpen,
	Users,
	Brain,
	ArrowRight,
	Info,
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
import PublicNavigation from '../components/layout/PublicNavigation';
import PublicFooter from '../components/layout/PublicFooter';
import { trackEvent } from '../utils/analytics';
const bannerImg = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240644/bannerImg_evpbgm.jpg';
const aboutImg = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240646/aboutImg_rhshqt.jpg';
const visionImg = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240657/visionImg_t4nyaj.png';
const raphael = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240661/raphael_sjmirm.jpg';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';
const lily = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240652/lily_yvxeok.jpg';
const xingyi = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240654/xingyi_n5wj01.jpg';
const taijiquan = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240651/taijiquan_ic2qtd.jpg';
const backgrounds = [visionImg, bannerImg, aboutImg];

const LandingPage = () => {
	const { scrollYProgress } = useScroll();
	const [currentBg, setCurrentBg] = useState(0);
	const [expandedLeaderCard, setExpandedLeaderCard] = useState<number | null>(
		null
	);
	const [isMobile, setIsMobile] = useState(false);

	const leadershipVariants = {
		hidden: {
			opacity: 0,
			scale: 0.8,
			y: 50,
		},
		visible: {
			opacity: 1,
			scale: 1,
			y: 0,
			transition: {
				duration: 0.8,
				ease: 'easeOut',
			},
		},
	};

	useEffect(() => {
		const unsubscribe = scrollYProgress.onChange((latest) => {
			const index = Math.min(
				Math.floor(latest * backgrounds.length),
				backgrounds.length - 1
			);
			setCurrentBg(index);
		});

		return () => unsubscribe();
	}, [scrollYProgress]);


	// Mobile detection
	useEffect(() => {
		const checkMobile = () => {
			setIsMobile(window.innerWidth < 768);
		};
		
		checkMobile();
		window.addEventListener('resize', checkMobile);
		return () => window.removeEventListener('resize', checkMobile);
	}, []);

	// Handle window resize for expanded cards
	useEffect(() => {
		const handleResize = () => {
			if (window.innerWidth >= 768) {
				setExpandedLeaderCard(null); // Close expanded cards on desktop
			}
		};

		window.addEventListener('resize', handleResize);

		return () => {
			window.removeEventListener('resize', handleResize);
		};
	}, []);

	// Handle leadership card interactions
	const handleLeaderCardClick = (index: number) => {
		setExpandedLeaderCard(expandedLeaderCard === index ? null : index);
	};

	const opacity = useTransform(scrollYProgress, [0, 1], [1, 0]);
	const y = useTransform(scrollYProgress, [0, 1], [0, -100]);

	// Animation variants
	const cardVariants = {
		hidden: {
			opacity: 0,
			scale: 0.8,
			y: 50,
		},
		visible: {
			opacity: 1,
			scale: 1,
			y: 0,
			transition: {
				duration: 0.8,
				ease: 'easeOut',
			},
		},
		hover: {
			scale: 1.05,
			y: -10,
			transition: {
				duration: 0.3,
				ease: 'easeInOut',
			},
		},
	};

	const getSlideInLeft = () => ({
		hidden: {
			opacity: 0,
			x: 0,
			y: 60,
			scale: 0.9,
		},
		visible: {
			opacity: 1,
			x: 0,
			y: 0,
			scale: 1,
			transition: {
				duration: 1,
				ease: 'easeOut',
			},
		},
	});

	const getSlideInRight = () => ({
		hidden: {
			opacity: 0,
			x: 0,
			y: 60,
			scale: 0.9,
		},
		visible: {
			opacity: 1,
			x: 0,
			y: 0,
			scale: 1,
			transition: {
				duration: 1,
				ease: 'easeOut',
			},
		},
	});

	const fadeInUp = {
		hidden: {
			opacity: 0,
			y: 60,
			scale: 0.95,
		},
		visible: {
			opacity: 1,
			y: 0,
			scale: 1,
			transition: {
				duration: 0.8,
				ease: 'easeOut',
			},
		},
	};

	const staggerContainer = {
		hidden: { opacity: 0 },
		visible: {
			opacity: 1,
			transition: {
				staggerChildren: 0.2,
				delayChildren: 0.1,
			},
		},
	};

	return (
		<div className='min-h-screen'>
			<Seo route='/' />
			{/* Fixed background images */}
			<div className='fixed inset-0 -z-10'>
				{backgrounds.map((bg, index) => (
					<div
						key={bg}
						className='absolute inset-0 transition-opacity duration-1000'
						style={{
							opacity: currentBg === index ? 1 : 0,
							backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.5), rgba(0,0,0,0.7)), url(${bg})`,
							backgroundSize: 'cover',
							backgroundPosition: 'center',
						}}
					/>
				))}
			</div>

			<PublicNavigation />

			{/* Hero Section */}
			<motion.div
				className='relative min-h-screen flex items-center overflow-hidden pt-16'
				style={{ opacity, y }}
			>
				<div
					id='home'
					className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24'
				>
					<motion.div
						className='text-center'
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.8 }}
					>
						<h1 className='text-5xl font-bold text-white mb-6'>
							Discovering Human{' '}
							<span className='text-secondary-500 mt-2'>Potential</span>
						</h1>
						<p className='text-xl text-white/90 mb-8 max-w-3xl mx-auto'>
							Jing Wu Pai (<em>Jīng Wǔ Pài</em>, <span lang='zh'>京武派</span>) is a nonprofit
							dedicated to the preservation, research and transmission of
							traditional Chinese internal martial arts, including Song-style
							Xingyiquan, Taijiquan and Neigong.
						</p>

						{/* Call to Action Section */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.8, delay: 0.3 }}
							className='mb-8 text-center max-w-3xl mx-auto'
						>
							<p className='text-2xl font-bold text-white mb-3'>
								Study with Us
							</p>
						</motion.div>

						<div className='flex justify-center gap-4 mb-8'>
							<Link
								to='/elearning'
								className='bg-secondary-500 text-white px-6 py-3 rounded-lg hover:bg-secondary-600 transition-colors flex items-center gap-2'
								onClick={() => trackEvent('e_learning_click', { location: 'hero_section' })}
							>
								E-Learning
								<ArrowRight className='w-5 h-5' />
							</Link>
							<Link
								to='/classes'
								className='bg-primary-800 text-white px-6 py-3 rounded-lg hover:bg-primary-400 transition-colors'
								onClick={() => trackEvent('explore_classes_click', { location: 'hero_section' })}
							>
								Explore Classes
							</Link>
						</div>

						<div className='text-center'>
							<p className='text-white/80 text-sm'>
								First week free for in-person courses • Beginner-friendly
							</p>
						</div>

						<div className='mt-12'>
							<NewsletterSignup variant='hero' />
						</div>
					</motion.div>
				</div>
			</motion.div>

			{/* About Section */}
			<div
				id='about'
				className='relative bg-black/80 backdrop-blur-sm py-24'
			>
				<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
					<motion.div
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={fadeInUp}
						className='text-center mb-16'
					>
						<h2 className='text-3xl font-bold text-white mb-4'>
							What are Chinese Internal Arts?
						</h2>
						<p className='text-xl text-white/80 max-w-3xl mx-auto'>
							Exploring Human Potential through Authentic Practice and Rigorous
							Research
						</p>
					</motion.div>

					<motion.div
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={fadeInUp}
						className='prose prose-lg prose-invert mx-auto mb-16'
					>
						<p className='text-white/80 text-center'>
							Chinese internal martial arts are traditional fighting arts that
							train the whole body to move as one, guided by intention, rather
							than relying on muscular strength alone. They include Xingyiquan,
							Taijiquan and Baguazhang, each with its own methods, forms and
							theory. Our work is to practise them as they were handed down,
							study their history and classical texts, and examine their methods
							through careful research. Students come to us for the martial
							skill, the discipline of regular practice and the cultural
							tradition behind it.
						</p>
					</motion.div>

					{/* Leadership Team */}
					<motion.div
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={staggerContainer}
						className='mb-4'
					>
						<motion.h3
							className='text-2xl font-bold text-white text-center mb-8'
							variants={fadeInUp}
						>
							The Internal Arts We Specialize In
						</motion.h3>
						<div className='grid grid-cols-1 md:grid-cols-2 gap-12 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
							{[
								{
									name: 'Song Style Xingyiquan',
									title: 'The Art of Form and Intent',
									description:
										'Form and Intention Boxing is an internal fighting strategy that looks for the straight line of force an opponent presents, breaks that line, and continuously issues force through the opponent until his root is severed, his force conquered, and his spirit broken.',
									backgroundImage: xingyi,
									credentials: [
										'Based on the movements of twelve animals',
										'Emphasizes short, direct, linear techniques',
										'Built on five fundamental fists linked to the five elements',
										'Trains the coordination of form (xing) and intent (yi)',
									],
								},
								{
									name: 'Chen Style Taijiquan Practical Method',
									title: 'The Art of Poles',
									backgroundImage: taijiquan,
									credentials: [
										'A traditional art built on the interplay of softness and hardness',
										'Teaches every movement through its martial application',
										'Organized around yin and yang as complementary opposites',
										'Cultivates one\'s natural ability to be "according to" the nature of things',
									],
								},
							].map((person, index) => {
								const isExpanded = expandedLeaderCard === index;

								return (
									<motion.div
										key={index}
										className={`relative group cursor-pointer overflow-hidden ${
											isExpanded ? 'h-auto min-h-96' : 'h-64'
										}`}
										variants={cardVariants}
										onClick={() => handleLeaderCardClick(index)}
									>
										{/* Circle State - Default */}
										<motion.div
											className={`absolute inset-0 flex items-center justify-center ${
												isExpanded
													? 'opacity-0 pointer-events-none'
													: 'opacity-100'
											}`}
											animate={{ opacity: isExpanded ? 0 : 1 }}
											transition={{ duration: 0.4, ease: 'easeInOut' }}
										>
											<motion.div
												className='w-48 h-48 sm:w-56 sm:h-56 md:w-64 md:h-64 rounded-full overflow-hidden relative mx-auto'
												style={{
													backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.7)), url(${person.backgroundImage})`,
													backgroundSize: 'cover',
													backgroundPosition: 'center',
												}}
												whileTap={{ scale: 0.95 }}
												transition={{ duration: 0.3 }}
											>
												{/* Name overlay on circle */}
												<div className='absolute inset-0 flex items-center justify-center p-6'>
													<h4 className='text-lg font-bold text-white text-center leading-tight'>
														{person.name}
													</h4>
												</div>
												{/* Tap indicator for all devices */}
												<div className='absolute top-4 right-4'>
													<div className='w-6 h-6 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm'>
														<Info aria-hidden='true' className='w-4 h-4 text-white' />
													</div>
												</div>
											</motion.div>
										</motion.div>

										{/* Card State - On Click */}
										<motion.div
											// In the flow while open, so the card grows to fit its text
											className={`rounded-lg p-6 ${
												isExpanded
													? 'relative min-h-96 opacity-100'
													: 'absolute inset-0 opacity-0 pointer-events-none'
											}`}
											style={{
												backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.85), rgba(0,0,0,0.95)), url(${person.backgroundImage})`,
												backgroundSize: 'cover',
												backgroundPosition: 'center',
											}}
											initial={{
												opacity: 0,
												scale: 0.9,
												borderRadius: '50%',
											}}
											animate={
												isExpanded
													? {
															opacity: 1,
															scale: 1,
															borderRadius: '8px',
													  }
													: {
															opacity: 0,
															scale: 0.9,
															borderRadius: '50%',
													  }
											}
											transition={{
												duration: 0.4,
												ease: 'easeInOut',
											}}
										>
											<motion.div
												animate={{ opacity: isExpanded ? 1 : 0 }}
												transition={{
													duration: 0.3,
													delay: isExpanded ? 0.2 : 0,
													ease: 'easeInOut',
												}}
											>
												{/* Close button */}
												{isExpanded && (
													<button
														onClick={(e) => {
															e.stopPropagation();
															setExpandedLeaderCard(null);
														}}
														className='absolute top-4 right-4 w-8 h-8 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm hover:bg-white/30 transition-colors'
													>
														<span className='text-white text-lg'>×</span>
													</button>
												)}
												{/* Not a heading: the circle above already gives this art its heading */}
												<p aria-hidden='true' className='text-xl font-bold text-white mb-2'>
													{person.name}
												</p>
												<p className='text-secondary-500 mb-4'>
													{person.title}
												</p>
												{'description' in person && (
													<p className='text-white/90 text-sm leading-relaxed mb-4'>
														{person.description}
													</p>
												)}
												<ul className='text-white/80 space-y-2 pb-4'>
													{person.credentials.map((credential, credIndex) => (
														<li
															key={credIndex}
															className={`text-sm leading-relaxed transition-opacity duration-200 ${
																isExpanded ? 'opacity-100' : 'opacity-0'
															}`}
															style={{
																transitionDelay: isExpanded
																	? `${credIndex * 50}ms`
																	: `${300 + credIndex * 50}ms`,
															}}
														>
															{credential}
														</li>
													))}
												</ul>
											</motion.div>
										</motion.div>
									</motion.div>
								);
							})}
						</div>
					</motion.div>
				</div>

				{/* Study with us button */}
				<motion.div
					className="text-center mt-16"
					initial="hidden"
					whileInView="visible"
					viewport={{ once: true, amount: 0.3 }}
					variants={fadeInUp}
				>
					<motion.div
						whileHover={{ scale: 1.05 }}
						whileTap={{ scale: 0.95 }}
					>
						<Link
							to="/classes"
							className="inline-block bg-white/10 backdrop-blur-sm text-white px-8 py-4 rounded-lg hover:bg-white/20 transition-all duration-300 text-lg font-semibold"
							onClick={() => trackEvent('study_with_us_click', { location: 'about_section' })}
						>
							Study with us
						</Link>
					</motion.div>
				</motion.div>
			</div>

			{/* Research Approach Section */}
			<div
				id='research'
				className='relative bg-black py-24 border-t border-white/10'
			>
				<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
					<motion.h2
						className='text-3xl font-bold text-white text-center mb-16'
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true }}
						variants={fadeInUp}
					>
						Why lineage is important for preservation of traditional Chinese
						arts?
					</motion.h2>
					<motion.div
						className='grid grid-cols-1 md:grid-cols-3 gap-12'
						initial='hidden'
						whileInView='visible'
						viewport={{ once: true, amount: 0.3 }}
						variants={staggerContainer}
					>
						{[
							{
								icon: <Scroll className='w-8 h-8 text-secondary-500' />,
								title: 'Authentic Transmission',
								description:
									'Lineage ensures that techniques and principles are passed down accurately from master to student, maintaining the integrity of the original teachings.',
							},
							{
								icon: <Users className='w-8 h-8 text-secondary-500' />,
								title: 'Living Tradition',
								description:
									'Direct teacher-student relationships preserve subtle nuances and corrections that cannot be captured in books or videos alone.',
							},
							{
								icon: <Brain className='w-8 h-8 text-secondary-500' />,
								title: 'Cultural Context',
								description:
									'Proper lineage maintains the philosophical and cultural foundations that give these arts their depth and meaning.',
							},
						].map((item, index) => (
							<motion.div
								key={index}
								className='text-center'
								variants={cardVariants}
								whileHover='hover'
							>
								<motion.div
									className='bg-white/10 backdrop-blur-sm w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6'
									whileHover={{
										scale: 1.1,
										backgroundColor: 'rgba(255, 255, 255, 0.2)',
										transition: { duration: 0.3 },
									}}
								>
									<motion.div>{item.icon}</motion.div>
								</motion.div>
								<h3 className='text-xl font-semibold text-white mb-4'>
									{item.title}
								</h3>
								<p className='text-white/80'>{item.description}</p>
							</motion.div>
						))}
					</motion.div>
				</div>
			</div>

			{/* Vision & Learning Section */}
			<div
				id='vision'
				className='relative bg-black/40 backdrop-blur-sm text-white py-24 border-t border-white/10'
			>
				<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
					<div className='grid grid-cols-1 md:grid-cols-2 gap-12 items-center'>
						<motion.div
							className='text-left'
							initial='hidden'
							whileInView='visible'
							viewport={{ once: true, amount: 0.3 }}
							variants={getSlideInLeft()}
						>
							<h2 className='text-3xl font-bold mb-6'>
								Try in person or online
							</h2>
							<p className='text-xl text-white/80 mb-8'>
								Join our classes whether you're a complete beginner or
								experienced practitioner.
							</p>
							<motion.p
								className='border-l-2 border-secondary-500 pl-4'
								initial={{ opacity: 0, scale: 0.8 }}
								whileInView={{ opacity: 1, scale: 1 }}
								transition={{ delay: 0.5, duration: 0.8 }}
							>
								<span lang='zh' className='block font-chinese text-secondary-400'>
									劲功之道
								</span>
								<span className='block text-sm text-white/60 mt-1'>
									<span lang='zh-Latn-pinyin' className='italic'>
										jìn gōng zhī dào
									</span>
									{' '}— The Path of Internal Power Training
								</span>
							</motion.p>
						</motion.div>

						<motion.div
							className='text-left'
							initial='hidden'
							whileInView='visible'
							viewport={{ once: true, amount: 0.3 }}
							variants={getSlideInRight()}
						>
							<h2 className='text-3xl font-bold mb-6'>
								Flexible Learning Options
							</h2>
							<p className='text-xl text-white/80 mb-8'>
								Choose from in-person classes in Shasta County, California, or
								join our online sessions from anywhere in the world. Our
								structured curriculum accommodates all skill levels with expert
								guidance and community support.
							</p>
							<div className='flex flex-col sm:flex-row gap-4'>
								<motion.div
									whileHover={{ scale: 1.05, y: -5 }}
									whileTap={{ scale: 0.95 }}
								>
									<Link
										to='/app'
										className='bg-secondary-500 text-white px-8 py-4 rounded-lg hover:bg-secondary-600 transition-colors inline-flex items-center justify-center gap-2 text-lg w-60'
										onClick={() => trackEvent('e_learning_click', { location: 'vision_section' })}
									>
										E-learning Platform
									</Link>
								</motion.div>
								<motion.div
									whileHover={{ scale: 1.05, y: -5 }}
									whileTap={{ scale: 0.95 }}
								>
									<Link
										to='/workshops'
										className='bg-white/10 backdrop-blur-sm text-white px-8 py-4 rounded-lg hover:bg-white/20 transition-colors inline-flex items-center justify-center gap-2 text-lg w-60'
										onClick={() => trackEvent('book_session_click', { location: 'vision_section' })}
									>
										Workshops
									</Link>
								</motion.div>
							</div>
						</motion.div>
					</div>
				</div>
			</div>

			<PublicFooter />
		</div>
	);
};

export default LandingPage;
