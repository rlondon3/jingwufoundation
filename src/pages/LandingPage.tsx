import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
	Scroll,
	BookOpen,
	Users,
	Brain,
	ArrowRight,
	Facebook,
	Instagram,
	Youtube,
	Menu,
	X,
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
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
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [expandedLeaderCard, setExpandedLeaderCard] = useState<number | null>(
		null
	);
	const [scrollDirection, setScrollDirection] = useState('up');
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

	// Simple scroll direction detection
	useEffect(() => {
		let lastScrollY = window.scrollY;
		let ticking = false;

		const updateScrollDirection = () => {
			const scrollY = window.scrollY;

			// Only update if we've scrolled more than 10px
			if (Math.abs(scrollY - lastScrollY) < 10) {
				ticking = false;
				return;
			}

			const direction = scrollY > lastScrollY ? 'down' : 'up';

			if (direction !== scrollDirection) {
				setScrollDirection(direction);
			}
			lastScrollY = scrollY > 0 ? scrollY : 0;
			ticking = false;
		};

		const handleScroll = () => {
			if (!ticking) {
				requestAnimationFrame(updateScrollDirection);
				ticking = true;
			}
		};

		window.addEventListener('scroll', handleScroll, { passive: true });
		return () => window.removeEventListener('scroll', handleScroll);
	}, [scrollDirection]);

	// Mobile detection
	useEffect(() => {
		const checkMobile = () => {
			setIsMobile(window.innerWidth < 768);
		};
		
		checkMobile();
		window.addEventListener('resize', checkMobile);
		return () => window.removeEventListener('resize', checkMobile);
	}, []);

	// Close mobile menu when clicking outside
	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			const target = event.target as HTMLElement;
			if (isMobileMenuOpen && !target.closest('nav')) {
				setIsMobileMenuOpen(false);
			}
		};

		const handleResize = () => {
			if (window.innerWidth >= 768) {
				setIsMobileMenuOpen(false);
				setExpandedLeaderCard(null); // Close expanded cards on desktop
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		window.addEventListener('resize', handleResize);

		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
			window.removeEventListener('resize', handleResize);
		};
	}, [isMobileMenuOpen]);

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

			{/* Navigation */}
			<motion.nav
				className='bg-black/20 backdrop-blur-sm z-50'
				initial={{ opacity: 0, y: -50 }}
				animate={{
					opacity: 1,
					y: scrollDirection === 'down' ? -64 : 0, // -64px is the height of the navbar (h-16 = 4rem = 64px)
				}}
				transition={{ duration: 0.3, ease: 'easeInOut' }}
				style={{
					position: 'fixed',
					top: 0,
					left: 0,
					right: 0,
				}}
			>
				<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
					<div className='flex items-center justify-between h-16'>
						<motion.div
							className='flex items-center'
							whileHover={{ scale: 1.05 }}
							transition={{ duration: 0.2 }}
						>
							<Link
								to='/'
								className='flex items-center gap-3'
							>
								<motion.img
									src={logo}
									alt='Jing Wu Foundation Logo'
									className='h-10 w-10 object-contain'
									whileHover={{ rotate: 360 }}
									transition={{ duration: 0.6 }}
								/>
								<motion.div>
									<span className='font-chinese text-xl font-bold text-white'>
										Jing Wu Foundation
									</span>
								</motion.div>
							</Link>
						</motion.div>

						{/* Desktop Navigation */}
						<div className='hidden md:flex items-center gap-6'>
							<a
								href='#home'
								className='text-white/80 hover:text-white transition-colors'
							>
								Home
							</a>
							<Link
								to='/about'
								className='text-white/80 hover:text-white transition-colors'
							>
								About
							</Link>
							<Link
								to='/classes'
								className='text-white/80 hover:text-white transition-colors'
							>
								Classes
							</Link>
							<Link
								to='/lineage'
								className='text-white/80 hover:text-white transition-colors'
							>
								Lineage
							</Link>
							<Link
								to='/blog'
								className='text-white/80 hover:text-white transition-colors'
							>
								Blog
							</Link>
							<motion.div
								whileHover={{ scale: 1.05 }}
								whileTap={{ scale: 0.95 }}
							>
								<Link
									to='/app'
									className='text-white/80 hover:text-white transition-colors'
								>
									E-Learning
								</Link>
							</motion.div>
						</div>

						{/* Mobile Menu Button */}
						<div className='md:hidden'>
							<motion.button
								onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
								className='text-white/80 hover:text-white transition-colors p-2'
								whileTap={{ scale: 0.95 }}
							>
								{isMobileMenuOpen ? (
									<X className='w-6 h-6' />
								) : (
									<Menu className='w-6 h-6' />
								)}
							</motion.button>
						</div>
					</div>
				</div>

				{/* Mobile Navigation Menu */}
				<motion.div
					className={`md:hidden overflow-hidden ${
						isMobileMenuOpen ? 'max-h-96' : 'max-h-0'
					}`}
					initial={false}
					animate={{
						height: isMobileMenuOpen ? 'auto' : 0,
						opacity: isMobileMenuOpen ? 1 : 0,
					}}
					transition={{ duration: 0.3, ease: 'easeInOut' }}
				>
					<div className='pt-2 pb-3 space-y-1 bg-black/40 backdrop-blur-sm border-t border-white/10'>
							<motion.a
								href='#home'
								className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
								onClick={() => setIsMobileMenuOpen(false)}
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								Home
							</motion.a>
							<motion.div
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								<Link
									to='/about'
									className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
									onClick={() => setIsMobileMenuOpen(false)}
								>
									About
								</Link>
							</motion.div>
							<motion.div
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								<Link
									to='/classes'
									className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
									onClick={() => setIsMobileMenuOpen(false)}
								>
									Classes
								</Link>
							</motion.div>
							<motion.div
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								<Link
									to='/lineage'
									className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
									onClick={() => setIsMobileMenuOpen(false)}
								>
									Lineage
								</Link>
							</motion.div>
							<motion.div
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								<Link
									to='/blog'
									className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
									onClick={() => setIsMobileMenuOpen(false)}
								>
									Blog
								</Link>
							</motion.div>
							<motion.div
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								<Link
									to='/app'
									className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
									onClick={() => setIsMobileMenuOpen(false)}
								>
									E-Learning
								</Link>
							</motion.div>
						</div>
					</motion.div>
			</motion.nav>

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
							A nonprofit dedicated to preserving authentic Chinese internal
							martial arts. Learn traditional Xingyiquan, Taijiquan, and
							cultural practices from certified instructors in a supportive,
							mission-driven environment.
						</p>

						{/* Call to Action Section */}
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.8, delay: 0.3 }}
							className='mb-8 text-center max-w-3xl mx-auto'
						>
							<h2 className='text-2xl font-bold text-white mb-3'>
								Ready to Start Your Martial Arts Journey?
							</h2>
						</motion.div>

						<div className='flex justify-center gap-4 mb-8'>
							<Link
								to='/app'
								className='bg-secondary-500 text-white px-6 py-3 rounded-lg hover:bg-secondary-600 transition-colors flex items-center gap-2'
							>
								E-Learning
								<ArrowRight className='w-5 h-5' />
							</Link>
							<Link
								to='/workshops'
								className='bg-white/10 backdrop-blur-sm text-white px-6 py-3 rounded-lg hover:bg-white/20 transition-colors'
							>
								Book Session
							</Link>
						</div>

						<div className='text-center'>
							<p className='text-white/80 text-sm'>
								First week free for in-person courses • Beginner-friendly
							</p>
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
							What are Chinese Internal Arts? These are traditional practices
							that focus on developing internal power through mind-body
							integration. Unlike external martial arts that emphasize physical
							strength and technique, internal arts cultivate qi (vital energy)
							and develop extraordinary abilities through dedicated practice.
							These time-honored methods include Xingyiquan, Taijiquan, and
							Baguazhang, each offering unique approaches to discovering human
							potential. Through careful study and authentic training,
							practitioners learn to harmonize mind and body, accessing natural
							abilities that may seem extraordinary but represent our true
							capabilities. Whether you're seeking health benefits, martial
							skills, or personal development, these profound arts offer
							transformative experiences that have quietly changed lives for
							generations.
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
									backgroundImage: xingyi,
									credentials: [
										'Based on the movements of twelve animals',
										'Emphasizes explosive power and direct linear techniques',
										'Develops internal strength through five elements theory',
										'Cultivates mind-body unity through form and intention',
									],
								},
								{
									name: 'Chen Style Taijiquan Practical Method',
									title: 'The Art of Poles',
									backgroundImage: taijiquan,
									credentials: [
										'Ancient art emphasizing the interplay of softness and hardness',
										'Combines martial application with health cultivation',
										'Develops internal energy through yin/yang theory',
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
														<span className='text-white text-xs'>ⓘ</span>
													</div>
												</div>
											</motion.div>
										</motion.div>

										{/* Card State - On Click */}
										<motion.div
											className={`absolute inset-0 rounded-lg p-6 ${
												isExpanded
													? 'opacity-100'
													: 'opacity-0 pointer-events-none'
											} ${isExpanded ? 'h-auto min-h-96' : ''}`}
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
												<h4 className='text-xl font-bold text-white mb-2'>
													{person.name}
												</h4>
												<p className='text-secondary-500 mb-4'>
													{person.title}
												</p>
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
							to="/lineage"
							className="inline-block border-2 border-secondary-500 text-secondary-500 bg-transparent px-8 py-4 rounded-lg hover:border-secondary-400 hover:text-secondary-400 transition-all duration-300 text-lg font-semibold"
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
								className='text-2xl font-chinese text-secondary-400'
								initial={{ opacity: 0, scale: 0.8 }}
								whileInView={{ opacity: 1, scale: 1 }}
								transition={{ delay: 0.5, duration: 0.8 }}
							>
								劲功之道- The Path of Internal Power Training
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
										className='bg-secondary-500 text-white px-8 py-4 rounded-lg hover:bg-secondary-600 transition-colors inline-flex items-center gap-2 text-lg'
									>
										E-learning Platform
									</Link>
								</motion.div>
								<motion.div
									whileHover={{ scale: 1.05, y: -5 }}
									whileTap={{ scale: 0.95 }}
								>
									<Link
										to='/classes'
										className='bg-primary-800 text-white px-8 py-4 rounded-lg hover:bg-primary-400 transition-colors inline-flex items-center gap-2 text-lg'
									>
										Explore Classes
									</Link>
								</motion.div>
							</div>
						</motion.div>
					</div>
				</div>
			</div>

			{/* Footer */}
			<motion.footer
				className='relative bg-black/90 backdrop-blur-sm text-white py-12 border-t border-white/10'
				initial='hidden'
				whileInView='visible'
				viewport={{ once: true, amount: 0.3 }}
				variants={staggerContainer}
			>
				<div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
					<div className='grid grid-cols-1 md:grid-cols-4 gap-y-8 md:gap-y-0 md:gap-x-16'>
						<motion.div variants={fadeInUp}>
							<div className='flex items-center gap-2 mb-4'>
								<motion.div
									whileHover={{ rotate: 360 }}
									transition={{ duration: 0.8 }}
								>
									<img
										src={logo}
										className='w-12 h-12'
									/>
								</motion.div>
								<span className='text-xl font-bold'>Jing Wu Foundation</span>
							</div>
							<p className='text-white/80'>
								Preserving tradition through scholarship, advancing
								understanding through science.
							</p>
						</motion.div>
						<motion.div
							variants={fadeInUp}
							className='md:ml-12'
						>
							<h3 className='font-semibold mb-4'>Quick Links</h3>
							<ul className='space-y-2'>
								<li>
									<Link
										to='/classes'
										className='text-white/60 hover:text-white transition-colors'
									>
										Classes
									</Link>
								</li>
								<li>
									<Link
										to='/workshops'
										className='text-white/60 hover:text-white transition-colors'
									>
										Book Session
									</Link>
								</li>
								<li>
									<Link
										to='/blog'
										className='text-white/60 hover:text-white transition-colors'
									>
										Blog
									</Link>
								</li>
								<li>
									<Link
										to='/app'
										className='text-white/60 hover:text-white transition-colors'
									>
										E-Learning
									</Link>
								</li>
							</ul>
						</motion.div>
						<motion.div variants={fadeInUp}>
							<h3 className='font-semibold mb-4'>Follow Us</h3>
							<ul className='flex gap-3'>
								<li>
									<a
										href='https://www.facebook.com/jingwupai/'
										className='text-white/60 hover:text-white transition-colors inline-block'
										target='_blank'
										rel='noopener noreferrer'
									>
										<Facebook size={24} />
									</a>
								</li>
								<li>
									<a
										href='https://www.instagram.com/jingwupai/'
										className='text-white/60 hover:text-white transition-colors inline-block'
										target='_blank'
										rel='noopener noreferrer'
									>
										<Instagram size={24} />
									</a>
								</li>
								<li>
									<a
										href='https://www.youtube.com/@jingwupai'
										className='text-white/60 hover:text-white transition-colors inline-block'
										target='_blank'
										rel='noopener noreferrer'
									>
										<Youtube size={24} />
									</a>
								</li>
							</ul>
						</motion.div>
						<motion.div variants={fadeInUp}>
							<h3 className='font-semibold mb-4'>Contact</h3>
							<ul className='space-y-2'>
								<li className='text-white/60'>Email: admin@jingwupai.org</li>
								<li className='text-white/60'>Phone: (916) 707-4373</li>
								<li className='text-white/60'>Location: Shasta Lake, CA</li>
							</ul>
						</motion.div>
					</div>
					<motion.div
						className='border-t border-white/10 mt-12 pt-8 text-center text-white/60'
						variants={fadeInUp}
					>
						<p>
							&copy; {new Date().getFullYear()} Jing Wu Foundation 501c(3). All
							rights reserved.
						</p>
					</motion.div>
				</div>
			</motion.footer>
		</div>
	);
};

export default LandingPage;
