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
import bannerImg from '../assets/bannerImg.jpeg';
import aboutImg from '../assets/aboutImg.jpeg';
import visionImg from '../assets/visionImg.png';
import raphael from '../assets/raphael.jpg';
import logo from '../assets/logo.png';
import lily from '../assets/lily.jpeg';
const backgrounds = [visionImg, bannerImg, aboutImg];

const LandingPage = () => {
	const { scrollYProgress } = useScroll();
	const [currentBg, setCurrentBg] = useState(0);
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [expandedLeaderCard, setExpandedLeaderCard] = useState<number | null>(
		null
	);
	const [scrollDirection, setScrollDirection] = useState('up');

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

	const slideInLeft = {
		hidden: {
			opacity: 0,
			x: -100,
			scale: 0.9,
		},
		visible: {
			opacity: 1,
			x: 0,
			scale: 1,
			transition: {
				duration: 1,
				ease: 'easeOut',
			},
		},
	};

	const slideInRight = {
		hidden: {
			opacity: 0,
			x: 100,
			scale: 0.9,
		},
		visible: {
			opacity: 1,
			x: 0,
			scale: 1,
			transition: {
				duration: 1,
				ease: 'easeOut',
			},
		},
	};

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
		<div className='min-h-screen overflow-x-hidden'>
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
					y: scrollDirection === 'down' ? -64 : 0  // -64px is the height of the navbar (h-16 = 4rem = 64px)
				}}
				transition={{ duration: 0.3, ease: 'easeInOut' }}
				style={{ 
					position: 'fixed',
					top: 0,
					left: 0,
					right: 0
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
							<a
								href='#about'
								className='text-white/80 hover:text-white transition-colors'
							>
								About
							</a>
							<a
								href='#research'
								className='text-white/80 hover:text-white transition-colors'
							>
								Research
							</a>
							<a
								href='#vision'
								className='text-white/80 hover:text-white transition-colors'
							>
								Vision
							</a>
							<Link
								to='/classes'
								className='text-white/80 hover:text-white transition-colors'
							>
								Classes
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
						<div className='px-2 pt-2 pb-3 space-y-1 bg-black/40 backdrop-blur-sm rounded-b-lg border-t border-white/10'>
							<motion.a
								href='#home'
								className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
								onClick={() => setIsMobileMenuOpen(false)}
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								Home
							</motion.a>
							<motion.a
								href='#about'
								className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
								onClick={() => setIsMobileMenuOpen(false)}
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								About
							</motion.a>
							<motion.a
								href='#research'
								className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
								onClick={() => setIsMobileMenuOpen(false)}
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								Research
							</motion.a>
							<motion.a
								href='#vision'
								className='block px-3 py-2 text-white/80 hover:text-white transition-colors'
								onClick={() => setIsMobileMenuOpen(false)}
								whileHover={{ x: 10 }}
								transition={{ duration: 0.2 }}
							>
								Vision
							</motion.a>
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
				</div>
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
							Discovering Human Potential through
							<span className='block text-secondary-500 mt-2'>
								Chinese Internal Martial Arts
							</span>
						</h1>
						<p className='text-xl text-white/90 mb-8 max-w-3xl mx-auto'>
							The Jing Wu Foundation is a nonprofit organization dedicated to
							preserving and advancing traditional Chinese culture through
							rigorous research into Chinese Internal Martial Arts.
						</p>
						<div className='flex justify-center gap-4'>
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
							About the Jing Wu Foundation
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
							The Jing Wu Foundation is dedicated to exploring and sharing the
							remarkable possibilities of human development through traditional
							Chinese Internal Martial Arts. We believe that extraordinary
							physical and mental abilities represent natural human potential
							waiting to be awakened through dedicated practice and proper
							guidance. Our mission is to preserve, study, and teach these
							time-honored methods while bridging ancient wisdom with modern
							understanding. Through careful research and authentic training, we
							invite practitioners to discover what becomes possible when mind
							and body work in harmony. Whether you're a curious beginner or an
							experienced practitioner, we welcome you to explore these profound
							arts that have quietly transformed lives for generations. Join us
							in rediscovering what humans are truly capable of achieving.
						</p>
					</motion.div>

					<div className='grid grid-cols-1 md:grid-cols-2 gap-12 mb-16'>
						<motion.div
							initial='hidden'
							whileInView='visible'
							viewport={{ once: true, amount: 0.3 }}
							variants={slideInLeft}
						>
							<h3 className='text-2xl font-bold text-white mb-4'>
								Our Origin Story
							</h3>
							<p className='text-white/80'>
								While officially founded in 2023, our journey began in 2014 when
								Director Raphael Smith witnessed extraordinary internal power
								from a little-known master. This encounter sparked a fundamental
								question that would shape our mission: "How does this practice
								(neigong) look for a beginner?"
							</p>
							<p className='text-white/80 mt-4'>
								After fifteen years of researching and studying with masters
								throughout Asia, Raphael recognized that access to these
								transformative arts was often hindered by unnecessary
								obstacles—inconsistent curriculum, doctrinal rigidity, and other
								barriers that prevented students from developing practical
								internal skills.
							</p>
						</motion.div>

						<motion.div
							initial='hidden'
							whileInView='visible'
							viewport={{ once: true, amount: 0.3 }}
							variants={slideInRight}
						>
							<h3 className='text-2xl font-bold text-white mb-4'>
								The Jing Wu Method
							</h3>
							<motion.div
								className='space-y-4'
								variants={staggerContainer}
							>
								{[
									{
										icon: (
											<img
												src={logo}
												className='w-12 h-12'
											/>
										),
										title: 'Questioning',
										description: 'Critical inquiry drives understanding',
									},
									{
										icon: (
											<img
												src={logo}
												className='w-12 h-12'
											/>
										),
										title: 'Scaffolding',
										description:
											'Building skills systematically and accessibly',
									},
									{
										icon: (
											<img
												src={logo}
												className='w-12 h-12'
											/>
										),
										title: 'Standardizing',
										description: 'Creating reproducible, measurable outcomes',
									},
								].map((item, index) => (
									<motion.div
										key={index}
										className='flex items-start gap-4'
										variants={fadeInUp}
										whileHover={{ x: 10, transition: { duration: 0.2 } }}
									>
										<motion.div
											className='mt-1'
											whileHover={{ scale: 1.2, rotate: 360 }}
											transition={{ duration: 0.3 }}
										>
											{item.icon}
										</motion.div>
										<div>
											<h4 className='text-lg font-semibold text-white'>
												{item.title}
											</h4>
											<p className='text-white/80'>{item.description}</p>
										</div>
									</motion.div>
								))}
							</motion.div>
						</motion.div>
					</div>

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
							Our Leadership Team
						</motion.h3>
						<div className='grid grid-cols-1 md:grid-cols-2 gap-12 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8'>
							{[
								{
									name: 'Raphael Smith',
									title: 'Director & Head Instructor',
									backgroundImage: raphael,
									credentials: [
										'5th Generation Song Family Boxing Lineage Holder',
										"5th Duan, China's Wushu Association",
										'Certified Coach, Beijing Xingyiquan Research Association',
										'Multi Champion, International Wushu Competitions(China)',
									],
								},
								{
									name: 'Chang Linglin',
									title: 'Chief Financial Officer & Chinese Culture Director',
									backgroundImage: lily,
									credentials: [
										'BA, University of Colorado Denver',
										'BA, China Agricultural University',
										'Experienced Translator',
										'Artist in Chinese Brush Painting and Calligraphy',
									],
								},
							].map((person, index) => {
								const isExpanded = expandedLeaderCard === index;

								return (
									<motion.div
										key={index}
										className='relative group h-64 cursor-pointer overflow-hidden'
										variants={cardVariants}
										onClick={() => handleLeaderCardClick(index)}
									>
										{/* Circle State - Default */}
										<motion.div
											className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${
												isExpanded ? 'opacity-0' : 'opacity-100'
											}`}
											initial={{ opacity: 1 }}
											transition={{ duration: 0.3 }}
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
												<div className='absolute inset-0 flex items-end justify-center pb-8'>
													<h4 className='text-xl font-bold text-white text-center px-4'>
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
											className={`absolute inset-0 rounded-lg p-6 transition-opacity duration-300 ${
												isExpanded ? 'opacity-100' : 'opacity-0'
											}`}
											style={{
												backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.85), rgba(0,0,0,0.95)), url(${person.backgroundImage})`,
												backgroundSize: 'cover',
												backgroundPosition: 'center',
											}}
											initial={{
												opacity: 0,
												scale: 0.8,
												borderRadius: '50%',
												width: '256px',
												height: '256px',
												left: '50%',
												top: '50%',
												x: '-50%',
												y: '-50%',
											}}
											animate={
												isExpanded
													? {
															opacity: 1,
															scale: 1,
															borderRadius: '8px',
															width: '100%',
															height: '100%',
															left: '0%',
															top: '0%',
															x: '0%',
															y: '0%',
													  }
													: {}
											}
											transition={{
												duration: 0.3,
												ease: 'easeOut',
												borderRadius: { duration: 0.3 },
											}}
										>
											<div
												className={`transition-opacity duration-300 delay-200 ${
													isExpanded ? 'opacity-100' : 'opacity-0'
												}`}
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
												<ul className='text-white/80 space-y-2'>
													{person.credentials.map((credential, credIndex) => (
														<li
															key={credIndex}
															className={`text-sm transition-opacity duration-200 ${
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
											</div>
										</motion.div>
									</motion.div>
								);
							})}
						</div>
					</motion.div>
				</div>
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
						Our Research Approach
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
								title: 'Linguistic Analysis & Classical Context',
								description:
									'We examine historical texts and classical terminology to understand the authentic foundations of internal martial arts practices.',
							},
							{
								icon: <Users className='w-8 h-8 text-secondary-500' />,
								title: 'Lineage Documentation & Oral Transmission',
								description:
									'Through comprehensive interviews and study of established lineages, we document the clear transmission of neigong.',
							},
							{
								icon: <Brain className='w-8 h-8 text-secondary-500' />,
								title: 'Objective Measurement & Translation',
								description:
									'We work to demystify neigong by developing measurable, reproducible methods for modern practitioners.',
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
							variants={slideInLeft}
						>
							<h2 className='text-3xl font-bold mb-6'>Our Vision</h2>
							<p className='text-xl text-white/80 mb-8'>
								To bridge the gap between ancient wisdom and contemporary
								understanding, making the profound benefits of Chinese Internal
								Martial Arts accessible through evidence-based research and
								clear transmission of authentic practices.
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
							variants={slideInRight}
						>
							<h2 className='text-3xl font-bold mb-6'>Start Your Journey</h2>
							<p className='text-xl text-white/80 mb-8'>
								Access our comprehensive e-learning platform and begin your
								journey into Chinese Internal Martial Arts with expert guidance
								and structured curriculum.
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
										Workshops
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
