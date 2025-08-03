import React, { useEffect, useState } from 'react';
import { X, Star, Calendar, Users, Award, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CourseCompletionModalProps {
	isOpen: boolean;
	onClose: () => void;
	courseTitle: string;
	studentName: string;
	onBookConsultation?: () => void;
}

const CourseCompletionModal = ({ 
	isOpen, 
	onClose, 
	courseTitle, 
	studentName,
	onBookConsultation 
}: CourseCompletionModalProps) => {
	const [showAnimation, setShowAnimation] = useState(false);

	useEffect(() => {
		if (isOpen) {
			// Trigger animation after modal opens
			const timer = setTimeout(() => setShowAnimation(true), 300);
			return () => clearTimeout(timer);
		} else {
			setShowAnimation(false);
		}
	}, [isOpen]);

	const handleConsultationClick = () => {
		if (onBookConsultation) {
			onBookConsultation();
		}
		onClose();
	};

	const handleContinueClick = () => {
		// Navigate to dashboard
		window.location.href = '/app';
		onClose();
	};

	const containerVariants = {
		hidden: { 
			opacity: 0,
			scale: 0.8,
			y: 50
		},
		visible: { 
			opacity: 1,
			scale: 1,
			y: 0,
			transition: {
				duration: 0.6,
				ease: "easeOut",
				staggerChildren: 0.2
			}
		}
	};

	const itemVariants = {
		hidden: { opacity: 0, y: 20 },
		visible: { 
			opacity: 1, 
			y: 0,
			transition: { duration: 0.5, ease: "easeOut" }
		}
	};

	const sparkleVariants = {
		animate: {
			scale: [1, 1.2, 1],
			opacity: [0.5, 1, 0.5],
			rotate: [0, 180, 360],
			transition: {
				duration: 2,
				repeat: Infinity,
				ease: "easeInOut"
			}
		}
	};

	const celebrationVariants = {
		animate: {
			y: [0, -10, 0],
			transition: {
				duration: 2,
				repeat: Infinity,
				ease: "easeInOut"
			}
		}
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<div className='fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4'>
					<motion.div
						className='bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative'
						variants={containerVariants}
						initial="hidden"
						animate="visible"
						exit="hidden"
					>
						{/* Animated Background Elements */}
						<div className='absolute inset-0 overflow-hidden rounded-2xl'>
							{showAnimation && (
								<>
									{/* Floating Sparkles */}
									{[...Array(8)].map((_, i) => (
										<motion.div
											key={i}
											className='absolute'
											style={{
												left: `${20 + (i * 10)}%`,
												top: `${15 + (i % 3) * 25}%`,
											}}
											variants={sparkleVariants}
											animate="animate"
											transition={{ delay: i * 0.2 }}
										>
											<Sparkles className='w-4 h-4 text-yellow-400 opacity-60' />
										</motion.div>
									))}
									
									{/* Gradient Overlay */}
									<div className='absolute inset-0 bg-gradient-to-br from-red-50/30 via-transparent to-yellow-50/20' />
								</>
							)}
						</div>

						{/* Close Button */}
						<button
							onClick={onClose}
							className='absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors z-10'
						>
							<X className='w-6 h-6' />
						</button>

						{/* Content */}
						<div className='relative z-10 p-8 text-center'>
							{/* Award Icon with Animation */}
							<motion.div
								className='mb-6'
								variants={celebrationVariants}
								animate={showAnimation ? "animate" : ""}
							>
								<div className='mx-auto w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mb-4'>
									<Award className='w-10 h-10 text-white' />
								</div>
								<div className='flex justify-center gap-1'>
									{[...Array(5)].map((_, i) => (
										<motion.div
											key={i}
											initial={{ opacity: 0, scale: 0 }}
											animate={showAnimation ? { 
												opacity: 1, 
												scale: 1,
												transition: { delay: 0.5 + (i * 0.1) }
											} : {}}
										>
											<Star className='w-5 h-5 text-yellow-400 fill-current' />
										</motion.div>
									))}
								</div>
							</motion.div>

							{/* Congratulatory Message */}
							<motion.div variants={itemVariants} className='mb-8'>
								<h1 className='text-3xl font-bold text-gray-800 mb-4'>
									🎉 Congratulations, {studentName}!
								</h1>
								<h2 className='text-xl text-blue-600 font-semibold mb-6'>
									You've completed "{courseTitle}"
								</h2>
								
								<div className='bg-gray-50 rounded-lg p-6 text-left max-w-xl mx-auto'>
									<p className='text-gray-700 leading-relaxed mb-4'>
										Your dedication to this profound journey deserves recognition. Internal martial arts 
										demand exceptional commitment—the subtle work of dissolving ingrained external habits 
										while cultivating deep internal awareness is among the most challenging aspects of practice.
									</p>
									<p className='text-gray-700 leading-relaxed mb-4'>
										You've taken significant steps in understanding the nuanced interplay between mind, 
										body, and energy. This foundation will serve you well as you continue to refine 
										your internal cultivation.
									</p>
									<p className='text-blue-600 font-medium'>
										Remember: true mastery emerges through consistent practice, not just study.
									</p>
								</div>
							</motion.div>

							{/* Next Steps Section */}
							<motion.div variants={itemVariants} className='mb-8'>
								<div className='bg-blue-50 rounded-lg p-6 border-l-4 border-blue-500'>
									<h3 className='text-lg font-semibold text-blue-800 mb-3 flex items-center gap-2'>
										<Users className='w-5 h-5' />
										Continue Your Journey
									</h3>
									<p className='text-blue-700 mb-4'>
										Course completion is just the beginning. The real transformation happens through 
										personalized guidance and consistent practice. Our instructors can help you:
									</p>
									<ul className='text-blue-700 text-sm space-y-2 mb-4 text-left'>
										<li>• Refine your form and internal alignment</li>
										<li>• Address specific challenges in your practice</li>
										<li>• Develop advanced techniques and principles</li>
										<li>• Maintain motivation and consistent progress</li>
									</ul>
									
									<button
										onClick={handleConsultationClick}
										className='bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2 mx-auto'
									>
										<Calendar className='w-4 h-4' />
										Book Q&A Session
									</button>
									<p className='text-xs text-blue-600 mt-2'>
										Take your practice to the next level with personalized guidance
									</p>
								</div>
							</motion.div>

							{/* Action Buttons */}
							<motion.div variants={itemVariants} className='flex gap-4 justify-center'>
								<button
									onClick={onClose}
									className='px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors font-medium'
								>
									Review Course
								</button>
								<button
									onClick={handleContinueClick}
									className='px-6 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium'
								>
									Go to Dashboard
								</button>
							</motion.div>
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>
	);
};

export default CourseCompletionModal;