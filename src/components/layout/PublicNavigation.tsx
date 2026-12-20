import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const NAV_LINKS = [
	{ to: '/', label: 'Home' },
	{ to: '/about', label: 'About' },
	{ to: '/lineage', label: 'Lineage' },
	{ to: '/classes', label: 'Courses' },
	{ to: '/publications', label: 'Publications' },
	{ to: '/articles', label: 'Articles' },
	{ to: '/media', label: 'Media' },
	{ to: '/elearning', label: 'E-Learning' },
];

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
			aria-label='Main'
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
								alt='Jing Wu Foundation logo'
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
						{NAV_LINKS.map(({ to, label }) => (
							<Link
								key={to}
								to={to}
								className='text-white/80 hover:text-white transition-colors'
							>
								{label}
							</Link>
						))}
					</div>

					{/* Mobile Menu Button */}
					<div className='md:hidden'>
						<motion.button
							type='button'
							onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
							aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
							aria-expanded={isMobileMenuOpen}
							aria-controls='mobile-menu'
							className='text-white/80 hover:text-white transition-colors p-2'
							whileTap={{ scale: 0.95 }}
						>
							{isMobileMenuOpen ? (
								<X aria-hidden='true' className='w-6 h-6' />
							) : (
								<Menu aria-hidden='true' className='w-6 h-6' />
							)}
						</motion.button>
					</div>
				</div>
			</div>

			{/* Mobile Navigation Menu: only in the page while open, so the links
			    appear once to screen readers and crawlers */}
			<AnimatePresence initial={false}>
				{isMobileMenuOpen && (
					<motion.div
						id='mobile-menu'
						className='md:hidden overflow-hidden'
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: 'auto', opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.3, ease: 'easeInOut' }}
					>
						<div className='pt-2 pb-3 space-y-1 bg-black/40 backdrop-blur-sm border-t border-white/10'>
							{NAV_LINKS.map(({ to, label }) => (
								<motion.div
									key={to}
									whileHover={{ x: 10 }}
									transition={{ duration: 0.2 }}
								>
									<Link
										to={to}
										className='block px-3 py-2 text-white/80 hover:text-white transition-colors text-center'
										onClick={() => setIsMobileMenuOpen(false)}
									>
										{label}
									</Link>
								</motion.div>
							))}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</motion.nav>
	);
};

export default PublicNavigation;