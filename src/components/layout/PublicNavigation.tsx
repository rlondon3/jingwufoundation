import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { motion } from 'framer-motion';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const PublicNavigation = () => {
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [scrollDirection, setScrollDirection] = useState('up');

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
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		window.addEventListener('resize', handleResize);

		return () => {
			document.removeEventListener('mousedown', handleClickOutside);
			window.removeEventListener('resize', handleResize);
		};
	}, [isMobileMenuOpen]);

	return (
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
								style={{ filter: 'none', boxShadow: 'none' }}
								whileHover={{ rotate: 360 }}
								transition={{ duration: 0.6 }}
							/>
							<motion.div>
								<span className='font-chinese text-xl font-bold text-white' style={{ textShadow: 'none', boxShadow: 'none' }}>
									Jing Wu Foundation
								</span>
							</motion.div>
						</Link>
					</motion.div>

					{/* Desktop Navigation */}
					<div className='hidden md:flex items-center gap-6'>
						<Link
							to='/'
							className='text-white/80 hover:text-white transition-colors'
						>
							Home
						</Link>
						<Link
							to='/about'
							className='text-white/80 hover:text-white transition-colors'
						>
							About
						</Link>
						<Link
							to='/lineage'
							className='text-white/80 hover:text-white transition-colors'
						>
							Lineage
						</Link>
						<Link
							to='/classes'
							className='text-white/80 hover:text-white transition-colors'
						>
							Schedule
						</Link>
						<Link
							to='/publications'
							className='text-white/80 hover:text-white transition-colors'
						>
							Publications
						</Link>
						<Link
							to='/articles'
							className='text-white/80 hover:text-white transition-colors'
						>
							Articles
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
					<motion.div
						whileHover={{ x: 10 }}
						transition={{ duration: 0.2 }}
					>
						<Link
							to='/'
							className='block px-3 py-2 text-white/80 hover:text-white transition-colors text-center'
							onClick={() => setIsMobileMenuOpen(false)}
						>
							Home
						</Link>
					</motion.div>
					<motion.div
						whileHover={{ x: 10 }}
						transition={{ duration: 0.2 }}
					>
						<Link
							to='/about'
							className='block px-3 py-2 text-white/80 hover:text-white transition-colors text-center'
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
							to='/lineage'
							className='block px-3 py-2 text-white/80 hover:text-white transition-colors text-center'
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
							to='/classes'
							className='block px-3 py-2 text-white/80 hover:text-white transition-colors text-center'
							onClick={() => setIsMobileMenuOpen(false)}
						>
							Schedule
						</Link>
					</motion.div>
					<motion.div
						whileHover={{ x: 10 }}
						transition={{ duration: 0.2 }}
					>
						<Link
							to='/publications'
							className='block px-3 py-2 text-white/80 hover:text-white transition-colors text-center'
							onClick={() => setIsMobileMenuOpen(false)}
						>
							Publications
						</Link>
					</motion.div>
					<motion.div
						whileHover={{ x: 10 }}
						transition={{ duration: 0.2 }}
					>
						<Link
							to='/articles'
							className='block px-3 py-2 text-white/80 hover:text-white transition-colors text-center'
							onClick={() => setIsMobileMenuOpen(false)}
						>
							Articles
						</Link>
					</motion.div>
					<motion.div
						whileHover={{ x: 10 }}
						transition={{ duration: 0.2 }}
					>
						<Link
							to='/app'
							className='block px-3 py-2 text-white/80 hover:text-white transition-colors text-center'
							onClick={() => setIsMobileMenuOpen(false)}
						>
							E-Learning
						</Link>
					</motion.div>
				</div>
			</motion.div>
		</motion.nav>
	);
};

export default PublicNavigation;