import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Facebook, Instagram, Youtube } from 'lucide-react';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const PublicFooter = () => {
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
									alt="Jing Wu Foundation Logo"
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
									to='/articles'
									className='text-white/60 hover:text-white transition-colors'
								>
									Articles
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
						<h3 className='font-semibold mb-4 text-white'>Want your own version of this platform?</h3>
						<div className='space-y-3'>
							<p className='text-white/80'>
								It was built by{' '}
								<a
									href='https://www.daviah.io'
									target='_blank'
									rel='noopener noreferrer'
									className='text-white hover:text-red-400 transition-colors font-medium underline'
								>
									Daviah IO
								</a>
								{' '}— the tech partner behind this app.
							</p>
							<p className='text-white/60 text-sm'>Serious inquiries only.</p>
						</div>
					</motion.div>
					<motion.div variants={fadeInUp}>
						<h3 className='font-semibold mb-4'>Contact</h3>
						<ul className='space-y-2'>
							<li className='text-white/60'>Email: admin@jingwupai.org</li>
							<li className='text-white/60'>Phone: (916) 707-4373</li>
							<li className='text-white/60'>Location: Shasta Lake, CA</li>
						</ul>
						
						<ul className='flex gap-3 mt-3'>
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
				</div>
				<motion.div
					className='border-t border-white/10 mt-12 pt-8 text-center text-white/60'
					variants={fadeInUp}
				>
					<p>
						&copy; {new Date().getFullYear()} Jing Wu Foundation{' '}
						<span className='whitespace-nowrap'>
							(Jing Wu Pai <span lang='zh'>京武派</span>),
						</span>{' '}
						a 501(c)(3) nonprofit. All rights reserved.
					</p>
				</motion.div>
			</div>
		</motion.footer>
	);
};

export default PublicFooter;