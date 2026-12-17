import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cardVariants, fadeInUp, staggerContainer } from './motionVariants';

// A real link (crawlable) with the button's motion
const MotionLink = motion.create(Link);
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

/** The four stages of training, with the ways to start. On Classes & Courses. */
const LearningJourney = () => (
		<div className='py-16 px-2 sm:px-4 lg:px-6'>
			<div className='max-w-6xl mx-auto'>
				<motion.div
					className='text-center mb-16'
					initial='hidden'
					whileInView='visible'
					viewport={{ once: true, amount: 0.3 }}
					variants={fadeInUp}
				>
					<h2 className='text-3xl md:text-4xl font-bold mb-4 text-gray-900'>
						Your Learning Journey
					</h2>
					<p className='text-xl text-gray-600 max-w-3xl mx-auto'>
						A structured approach to mastering internal arts, from
						foundational principles to advanced applications
					</p>
				</motion.div>

				<motion.div
					className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12'
					initial='hidden'
					whileInView='visible'
					viewport={{ once: true, amount: 0.3 }}
					variants={staggerContainer}
				>
					{[
						{
							step: '1',
							title: 'Foundation',
							description:
								'Internal power training, movement patterns, stances, and conditioning',
						},
						{
							step: '2',
							title: 'Traditional Drills',
							description: 'Technical drills and their applications',
						},
						{
							step: '3',
							title: 'Internal Development',
							description: 'Cultivating internal energy and understanding',
						},
						{
							step: '4',
							title: 'Advanced Study',
							description: 'Self-defense, weapons, and supplementary arts',
						},
					].map((stage, index) => (
						<motion.div
							key={index}
							className='relative bg-white rounded-lg shadow-lg p-6 text-center'
							variants={cardVariants}
							whileHover='hover'
						>
							{/* Number badge */}
							<div className='absolute -top-4 left-1/2 transform -translate-x-1/2 w-8 h-8 bg-secondary-500 rounded-full flex items-center justify-center text-white font-bold text-sm z-20'>
								{stage.step}
							</div>
							<div className='relative h-full flex flex-col items-center justify-center'>
								{/* Large centered logo */}
								<div className='absolute inset-0 flex items-center justify-center'>
									<img
										src={logo}
										alt='Jing Wu Foundation Logo'
										className='w-24 h-24 object-contain opacity-10'
									/>
								</div>
								{/* Text overlaid on top */}
								<div className='relative z-20 text-center mt-4'>
									<h3 className='text-lg font-semibold mb-2 text-gray-900'>
										{stage.title}
									</h3>
									<p className='text-gray-600 text-sm'>{stage.description}</p>
								</div>
							</div>
						</motion.div>
					))}
				</motion.div>

				{/* Learning Options Buttons */}
				<motion.div
					className='flex flex-col sm:flex-row gap-6 justify-center max-w-lg mx-auto mt-12'
					initial='hidden'
					whileInView='visible'
					viewport={{ once: true, amount: 0.3 }}
					variants={staggerContainer}
				>
					<MotionLink
						to='/classes'
						className='text-center bg-black/10 backdrop-blur-sm text-gray-800 px-8 py-4 rounded-lg hover:bg-black/20 hover:text-gray-900 transition-all duration-300 text-lg font-semibold flex-1 border border-gray-200'
						variants={cardVariants}
						whileHover={{ scale: 1.05 }}
						whileTap={{ scale: 0.95 }}
					>
						Class Schedule
					</MotionLink>
					<MotionLink
						to='/app/login'
						className='text-center bg-secondary-500/10 text-secondary-700 px-8 py-4 rounded-lg hover:bg-secondary-500/20 hover:text-secondary-800 transition-all duration-300 text-lg font-semibold flex-1 border border-secondary-200'
						variants={cardVariants}
						whileHover={{ scale: 1.05 }}
						whileTap={{ scale: 0.95 }}
					>
						Online
					</MotionLink>
				</motion.div>
			</div>
		</div>
);

export default LearningJourney;
