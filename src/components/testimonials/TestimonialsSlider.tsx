import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Quote, Check } from 'lucide-react';
import testimonialService, { Testimonial } from '../../services/testimonialService';

interface TestimonialsSliderProps {
	limit?: number;
	featuredOnly?: boolean;
	className?: string;
}

const TestimonialsSlider: React.FC<TestimonialsSliderProps> = ({
	limit = 6,
	featuredOnly = true,
	className = '',
}) => {
	const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
	const [loading, setLoading] = useState(true);
	const [currentIndex, setCurrentIndex] = useState(0);
	const [error, setError] = useState<string | null>(null);
	const [expandedTestimonials, setExpandedTestimonials] = useState<Set<number>>(new Set());
	const [isHovered, setIsHovered] = useState(false);

	useEffect(() => {
		const fetchTestimonials = async () => {
			try {
				setLoading(true);
				const data = await testimonialService.getPublicTestimonials(limit, featuredOnly);
				setTestimonials(data);
				setError(null);
			} catch (err) {
				console.error('Error fetching testimonials:', err);
				setError('Failed to load testimonials');
			} finally {
				setLoading(false);
			}
		};

		fetchTestimonials();
	}, [limit, featuredOnly]);

	// Auto-advance slider (only when not hovered)
	useEffect(() => {
		if (testimonials.length <= 1 || isHovered) return;

		const timer = setInterval(() => {
			setCurrentIndex((prev) => (prev + 1) % testimonials.length);
		}, 6000); // Change slide every 6 seconds

		return () => clearInterval(timer);
	}, [testimonials.length, isHovered]);

	const nextSlide = () => {
		setCurrentIndex((prev) => (prev + 1) % testimonials.length);
	};

	const prevSlide = () => {
		setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
	};

	const goToSlide = (index: number) => {
		setCurrentIndex(index);
	};

	const toggleExpanded = (testimonialId: number) => {
		setExpandedTestimonials((prev) => {
			const newSet = new Set(prev);
			if (newSet.has(testimonialId)) {
				newSet.delete(testimonialId);
			} else {
				newSet.add(testimonialId);
			}
			return newSet;
		});
	};

	const shouldTruncate = (text: string, maxLength: number = 280) => {
		return text.length > maxLength;
	};

	const getTruncatedText = (text: string, maxLength: number = 280) => {
		if (text.length <= maxLength) return text;
		return text.substr(0, maxLength).trim() + '...';
	};

	if (loading) {
		return (
			<div className={`bg-white rounded-xl shadow-lg p-6 ${className}`}>
				<div className="animate-pulse">
					<div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
					<div className="space-y-3">
						<div className="h-4 bg-gray-200 rounded"></div>
						<div className="h-4 bg-gray-200 rounded w-5/6"></div>
						<div className="h-4 bg-gray-200 rounded w-4/6"></div>
					</div>
				</div>
			</div>
		);
	}

	if (error) {
		return (
			<div className={`bg-white rounded-xl shadow-lg p-6 ${className}`}>
				<div className="text-center py-8">
					<Quote className="w-8 h-8 text-gray-300 mx-auto mb-4" />
					<p className="text-gray-500">Unable to load testimonials at this time.</p>
				</div>
			</div>
		);
	}

	if (testimonials.length === 0 && !loading) {
		return (
			<div className={`bg-white rounded-xl shadow-lg overflow-hidden ${className}`}>
				<div className="px-6 py-4 border-b border-gray-100">
					<h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
						<Quote className="w-5 h-5 text-primary-600" />
						Student Testimonials
					</h3>
					<p className="text-sm text-gray-600 mt-1">
						Hear from our martial arts community
					</p>
				</div>
				<div className="p-6 text-center py-12">
					<Quote className="w-12 h-12 text-gray-300 mx-auto mb-4" />
					<h4 className="text-lg font-medium text-gray-900 mb-2">
						No Testimonials Yet
					</h4>
					<p className="text-gray-500">
						Be the first to share your experience with our martial arts community!
					</p>
				</div>
			</div>
		);
	}

	return (
		<div 
			className={`bg-white rounded-xl shadow-lg overflow-hidden ${className}`}
			onMouseEnter={() => setIsHovered(true)}
			onMouseLeave={() => setIsHovered(false)}
		>
			<div className="px-6 py-4 border-b border-gray-100">
				<h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
					<Quote className="w-5 h-5 text-primary-600" />
					Student Testimonials
				</h3>
				<p className="text-sm text-gray-600 mt-1">
					Hear from our martial arts community
				</p>
			</div>

			<div className="relative">
				{/* Main slider */}
				<div className="relative overflow-hidden" style={{height: '360px'}}>
					<AnimatePresence mode="wait">
						<motion.div
							key={currentIndex}
							initial={{ opacity: 0, x: 50 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: -50 }}
							transition={{ duration: 0.3 }}
							className="absolute inset-0 p-6"
						>
							<div className="h-full flex flex-col">
								{/* Testimonial content */}
								<div className="flex-1 overflow-y-auto pr-2">
									<div className="flex items-start gap-4 mb-4">
										{testimonials[currentIndex].photo_url && (
											<img
												src={testimonials[currentIndex].photo_url}
												alt={testimonials[currentIndex].student_name}
												className="w-12 h-12 rounded-full object-cover border-2 border-primary-200"
											/>
										)}
										<div className="flex-1 min-w-0">
											<h4 className="font-semibold text-gray-900 truncate">
												{testimonials[currentIndex].student_name}
											</h4>
											{testimonials[currentIndex].student_location && (
												<p className="text-sm text-gray-500">
													{testimonials[currentIndex].student_location}
												</p>
											)}
											<div className="flex items-center gap-1 mt-1">
												<div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
													<Check className="w-3 h-3 text-white" />
												</div>
												<span className="text-sm text-blue-600 font-medium">Impressed</span>
											</div>
										</div>
									</div>

									<div className="space-y-3">
										<div className="bg-gray-50 p-3 rounded-lg">
											<p className="text-sm font-medium text-gray-700 mb-1">
												Training Context:
											</p>
											<p className="text-sm text-gray-600">
												{testimonials[currentIndex].instructor_context}
											</p>
										</div>

										<div className="space-y-2">
											<blockquote className="text-gray-700 leading-relaxed text-sm">
												<Quote className="w-4 h-4 text-primary-400 inline mr-1 rotate-180" />
												{expandedTestimonials.has(testimonials[currentIndex].id)
													? testimonials[currentIndex].testimonial_text
													: shouldTruncate(testimonials[currentIndex].testimonial_text)
													? getTruncatedText(testimonials[currentIndex].testimonial_text)
													: testimonials[currentIndex].testimonial_text
												}
												<Quote className="w-4 h-4 text-primary-400 inline ml-1" />
											</blockquote>
											
											{shouldTruncate(testimonials[currentIndex].testimonial_text) && (
												<button
													onClick={() => toggleExpanded(testimonials[currentIndex].id)}
													className="text-primary-600 hover:text-primary-800 text-sm font-medium transition-colors"
												>
													{expandedTestimonials.has(testimonials[currentIndex].id) 
														? 'Read less' 
														: 'Read more'
													}
												</button>
											)}
										</div>
									</div>
								</div>

								{/* Navigation Footer */}
								<div className="mt-4 pt-3 border-t border-gray-100">
									<div className="flex items-center justify-center gap-4">
										{testimonials.length > 1 && (
											<>
												<button
													onClick={prevSlide}
													className="flex items-center justify-center w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
													aria-label="Previous testimonial"
												>
													<ChevronLeft className="w-4 h-4 text-gray-600" />
												</button>

												<div className="flex space-x-1">
													{testimonials.map((_, index) => (
														<button
															key={index}
															onClick={() => goToSlide(index)}
															className={`w-2 h-2 rounded-full transition-all duration-200 ${
																index === currentIndex
																	? 'bg-primary-600 w-4'
																	: 'bg-gray-300 hover:bg-gray-400'
															}`}
															aria-label={`Go to testimonial ${index + 1}`}
														/>
													))}
												</div>

												<button
													onClick={nextSlide}
													className="flex items-center justify-center w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
													aria-label="Next testimonial"
												>
													<ChevronRight className="w-4 h-4 text-gray-600" />
												</button>
											</>
										)}
									</div>
								</div>
							</div>
						</motion.div>
					</AnimatePresence>
				</div>

			</div>
		</div>
	);
};

export default TestimonialsSlider;