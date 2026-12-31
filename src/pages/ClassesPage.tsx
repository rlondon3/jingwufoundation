import React, { useState, useEffect, useCallback } from 'react';
import { useAlignRows } from '../utils/useAlignRows';
import { AnimatePresence, motion } from 'framer-motion';
import Seo from '../components/seo/Seo';
import {
	Clock,
	MapPin,
	Users,
	Star,
	Calendar,
	BookOpen,
	Play,
	FileText,
	AlignLeft,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CLASS_DOCUMENTS, classDocumentPath } from '../utils/classDocuments';
import classService, { Class } from '../services/classService';
import { IN_PERSON_AREAS, classPriceLabel, convertToEmbedUrl } from '../utils/classes';
import RichContent from '../components/common/RichContent';
import InterestFormModal from '../components/classes/InterestFormModal';
import WaitlistFormModal from '../components/classes/WaitlistFormModal';
import PayFeeModal from '../components/classes/PayFeeModal';
import ClassDescriptionModal from '../components/classes/ClassDescriptionModal';
import ReunionCard from '../components/classes/ReunionCard';
import { REUNION_ENABLED } from '../constants/features';
import TestimonialsSlider from '../components/testimonials/TestimonialsSlider';
import OnlineCourses from '../components/courses/OnlineCourses';
import InternalArts from '../components/lineage/InternalArts';
import LearningJourney from '../components/lineage/LearningJourney';
import { safeHref } from '../utils/safeHtml';
const visionImg =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240657/visionImg_t4nyaj.png';

const ClassesPage: React.FC = () => {
	const [classes, setClasses] = useState<Class[]>([]);
	// Class cards side by side keep each section level (one class with fewer days keeps the space)
	const classGridRef = useAlignRows();
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());
	const [expandedDescriptions, setExpandedDescriptions] = useState<Set<number>>(
		new Set()
	);
	const [interestModalOpen, setInterestModalOpen] = useState(false);
	const [waitlistModalOpen, setWaitlistModalOpen] = useState(false);
	const [payFeeModalOpen, setPayFeeModalOpen] = useState(false);
	const [selectedClass, setSelectedClass] = useState<Class | null>(null);
	// Class whose description is open in the pop-up
	const [descriptionClass, setDescriptionClass] = useState<Class | null>(null);
	const closeDescription = useCallback(() => setDescriptionClass(null), []);

	useEffect(() => {
		const fetchClasses = async () => {
			try {
				setLoading(true);
				const publishedClasses = await classService.getPublishedClasses();
				setClasses(publishedClasses);
			} catch (error) {
				console.error('Error fetching classes:', error);
				setError('Failed to load classes. Please try again.');
			} finally {
				setLoading(false);
			}
		};

		fetchClasses();
	}, []);

	const formatDay = (day: string) => {
		return day.charAt(0).toUpperCase() + day.slice(1);
	};

	const formatTime = (time: string) => {
		const [hours, minutes] = time.split(':');
		const hour = parseInt(hours);
		const ampm = hour >= 12 ? 'PM' : 'AM';
		const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
		return `${displayHour}:${minutes} ${ampm}`;
	};

	const toggleCardFlip = (classId: number) => {
		setFlippedCards((prev) => {
			const newSet = new Set(prev);
			if (newSet.has(classId)) {
				newSet.delete(classId);
			} else {
				newSet.add(classId);
			}
			return newSet;
		});
	};

	const toggleDescription = (classId: number) => {
		setExpandedDescriptions((prev) => {
			const newSet = new Set(prev);
			if (newSet.has(classId)) {
				newSet.delete(classId);
			} else {
				newSet.add(classId);
			}
			return newSet;
		});
	};

	const handleInterestClick = (classItem: Class) => {
		setSelectedClass(classItem);
		setInterestModalOpen(true);
	};

	const handleWaitlistClick = (classItem: Class) => {
		setSelectedClass(classItem);
		setWaitlistModalOpen(true);
	};

	const handlePayFeeClick = (classItem: Class) => {
		setSelectedClass(classItem);
		setPayFeeModalOpen(true);
	};

	const handleInterestSubmit = async (data: {
		name: string;
		email: string;
		phone?: string;
	}) => {
		if (!selectedClass) return;

		try {
			await classService.registerInterest(selectedClass.id, data);
		} catch (error: any) {
			throw new Error(
				error.response?.data?.error || 'Failed to register interest'
			);
		}
	};

	const handleWaitlistSubmit = async (data: {
		name: string;
		email: string;
		phone?: string;
	}) => {
		if (!selectedClass) return;

		try {
			// Register interest with waitlist status - the backend will handle this appropriately
			await classService.registerInterest(selectedClass.id, data);
		} catch (error: any) {
			throw new Error(error.response?.data?.error || 'Failed to join waitlist');
		}
	};

	const getClassTypeColor = (type: string) => {
		switch (type) {
			case 'beginner':
				return 'bg-green-500 text-white';
			case 'intermediate':
				return 'bg-yellow-500 text-white';
			case 'advanced':
				return 'bg-red-500 text-white';
			case 'open_level':
				return 'bg-blue-500 text-white';
			default:
				return 'bg-gray-500 text-white';
		}
	};

	// Shown straight away, so the page opens on its dark header photo
	// (not a blank light screen) while the content below loads
	const hero = (
		<div className='relative h-96 overflow-hidden'>
			<div
				className='absolute inset-0 bg-cover bg-center bg-no-repeat'
				style={{
					backgroundImage: `url(${visionImg})`,
				}}
			/>
			<div className='absolute inset-0 bg-black/60' />

			<div className='relative h-full flex items-center justify-center'>
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.8 }}
					className='text-center text-white'
				>
					<h1 className='text-4xl md:text-5xl font-bold mb-4'>
						Classes & Courses
					</h1>
					<p className='text-xl text-white/90 max-w-2xl mx-auto'>
						Train with us in person in {IN_PERSON_AREAS}, or online from anywhere
					</p>
				</motion.div>
			</div>
		</div>
	);

	if (loading) {
		return (
			<div className='min-h-screen bg-gray-50'>
				<Seo route='/classes' />
				{hero}
				<div className='flex flex-col items-center justify-center py-24'>
					<div className='animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600'></div>
					<p className='mt-4 text-gray-600'>Loading classes...</p>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route='/classes' />
			{hero}

			{/* The two arts and their curriculum, first; the class and course cards follow */}
			<div className='pt-16 bg-white'>
				<InternalArts />
			</div>

			{/* Main Content */}
			<div className='max-w-7xl mx-auto px-4 py-12'>
				<div className='grid grid-cols-1 lg:grid-cols-4 gap-8'>
					{/* Classes Section */}
					<div className='lg:col-span-3'>
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.8, delay: 0.2 }}
							className='bg-white rounded-xl shadow-lg p-6'
						>
							<div className='flex items-center justify-between mb-6'>
								<h2 className='text-2xl font-bold text-gray-900'>
									In Person Classes
								</h2>
								<div className='flex items-center gap-2 text-sm text-gray-600'>
									<BookOpen className='w-4 h-4' />
									<span>
										{Array.isArray(classes)
											? classes.filter((classItem) => classItem && classItem.id)
													.length
											: 0}{' '}
										classes available
									</span>
								</div>
							</div>

							{/* Classes Grid */}
							{error ? (
								<div className='bg-red-50 border border-red-200 rounded-lg p-4 mb-6'>
									<p className='text-red-800 text-center'>{error}</p>
								</div>
							) : !classes ||
							  !Array.isArray(classes) ||
							  classes.length === 0 ? (
								REUNION_ENABLED ? (
									<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
										<ReunionCard />
									</div>
								) : (
									<div className='text-center py-12'>
										<Calendar className='h-16 w-16 text-gray-300 mx-auto mb-4' />
										<h3 className='text-xl font-semibold text-gray-900 mb-2'>
											No Classes Available
										</h3>
										<p className='text-gray-600'>
											Check back soon for upcoming class schedules.
										</p>
									</div>
								)
							) : (
								<div ref={classGridRef} className='grid grid-cols-1 md:grid-cols-2 gap-6'>
									{REUNION_ENABLED && <ReunionCard />}
									{classes.map((classItem) =>
										classItem && classItem.id ? (
											<div
												key={classItem.id}
												data-align-card
												className='relative'
											>
												{!flippedCards.has(classItem.id) ? (
													<motion.div
														initial={{ opacity: 0, y: 20 }}
														animate={{ opacity: 1, y: 0 }}
														exit={{ opacity: 0, rotateY: 180 }}
														transition={{ duration: 0.5 }}
														className='w-full h-full'
													>
														{/* Front Side */}
														<div className='bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden min-h-[540px] h-full flex flex-col'>
															{/* Class Header */}
															<div className='bg-gradient-to-r from-primary-800 to-secondary-500 p-4 text-white h-[120px] flex flex-col justify-center'>
																<div className='flex items-center justify-between mb-2'>
																	<span
																		className={`px-2 py-1 rounded-full text-xs font-medium ${getClassTypeColor(
																			classItem.class_type
																		)}`}
																	>
																		{classItem.class_type.replace('_', ' ')}
																	</span>
																	<span className='text-xl font-bold'>
																		{classPriceLabel(classItem.price, classItem.billing_period)}
																	</span>
																</div>
																<h3 className='text-lg font-bold mb-1'>
																	{classItem.class_name}
																</h3>
																<p className='text-blue-100 text-sm'>
																	{classItem.skill_focus}
																</p>
															</div>

															{/* Class Details */}
															<div className='p-4 flex-1 flex flex-col'>
																<div className='space-y-3'>
																	{/* Instructor */}
																	<div data-align='instructor' className='flex items-center space-x-3'>
																		<Star className='h-4 w-4 text-yellow-500' />
																		<div>
																			<p className='font-medium text-gray-900 text-sm'>
																				{classItem.instructor_name}
																			</p>
																			<p className='text-gray-500 text-xs'>
																				Instructor
																			</p>
																		</div>
																	</div>

																	{/* Sessions */}
																	<div data-align='sessions' className='flex items-start space-x-3'>
																		<Clock className='h-4 w-4 text-blue-500 mt-0.5' />
																		<div className='flex-1'>
																			{classItem.sessions &&
																			Array.isArray(classItem.sessions) &&
																			classItem.sessions.length > 0 ? (
																				<div className='space-y-1'>
																					{classItem.sessions
																						.filter(
																							(session) =>
																								session &&
																								session.day_of_week &&
																								session.start_time &&
																								session.end_time
																						)
																						.map((session, idx) => (
																							<div
																								key={idx}
																								className='text-sm'
																							>
																								<p className='font-medium text-gray-900'>
																									{formatDay(
																										session.day_of_week
																									)}
																									s
																								</p>
																								<p className='text-gray-500'>
																									{formatTime(
																										session.start_time
																									)}{' '}
																									-{' '}
																									{formatTime(session.end_time)}{' '}
																									({classItem.class_duration}{' '}
																									min)
																								</p>
																							</div>
																						))}
																				</div>
																			) : (
																				classItem.day_of_week &&
																				classItem.start_time &&
																				classItem.end_time && (
																					<div className='text-sm'>
																						<p className='font-medium text-gray-900'>
																							{formatDay(classItem.day_of_week)}
																							s
																						</p>
																						<p className='text-gray-500'>
																							{formatTime(classItem.start_time)}{' '}
																							- {formatTime(classItem.end_time)}{' '}
																							({classItem.class_duration} min)
																						</p>
																					</div>
																				)
																			)}
																		</div>
																	</div>

																	<p className='text-xs text-gray-500 -mt-2 pl-7'>
																		All times Pacific
																	</p>

																	{/* Location */}
																	<div data-align='location' className='flex items-center space-x-3'>
																		<MapPin className='h-4 w-4 text-green-500' />
																		<div>
																			<p className='font-medium text-gray-900 text-sm'>
																				{classItem.location}
																			</p>
																			<p className='text-gray-500 text-xs'>
																				Location
																			</p>
																		</div>
																	</div>

																	{/* Capacity */}
																	<div data-align='capacity' className='flex items-center space-x-3'>
																		<Users className='h-4 w-4 text-purple-500' />
																		<div>
																			<p className='font-medium text-gray-900 text-sm'>
																				{classItem.current_enrollment || 0}/
																				{classItem.max_capacity} enrolled
																			</p>
																			<p className='text-gray-500 text-xs'>
																				Class size
																			</p>
																		</div>
																	</div>
																</div>

																{/* Syllabus / grading rubric links, with the description (in a pop-up) below
																    them; a class with neither document keeps the description dropdown */}
																{CLASS_DOCUMENTS.some((d) => classItem[`has_${d.column}`]) ? (
																	<div data-align='documents' className='mt-4 pt-4 border-t border-gray-100 space-y-2'>
																		<div className='flex flex-wrap gap-x-6 gap-y-2'>
																			{CLASS_DOCUMENTS.filter((d) => classItem[`has_${d.column}`]).map((d) => (
																				<Link
																					key={d.kind}
																					to={classDocumentPath(classItem.id, d.kind)}
																					onClick={(e) => e.stopPropagation()}
																					className='inline-flex items-center gap-2 font-medium text-sm text-secondary-600 hover:text-secondary-700 underline underline-offset-2'
																				>
																					<FileText className='w-4 h-4' />
																					{d.linkText}
																				</Link>
																			))}
																		</div>
																		{classItem.description?.trim() && (
																			<button
																				type='button'
																				onClick={(e) => {
																					e.stopPropagation();
																					setDescriptionClass(classItem);
																				}}
																				className='inline-flex items-center gap-2 font-medium text-sm text-secondary-600 hover:text-secondary-700 underline underline-offset-2'
																			>
																				<AlignLeft className='w-4 h-4' />
																				Description
																			</button>
																		)}
																	</div>
																) : classItem.description && (
																	<div data-align='documents' className='mt-4 pt-4 border-t border-gray-100'>
																		<button
																			onClick={(e) => {
																				e.stopPropagation();
																				toggleDescription(classItem.id);
																			}}
																			className='flex items-center justify-between w-full text-left'
																		>
																			<span className='font-medium text-gray-900 text-sm'>
																				Description
																			</span>
																			<motion.div
																				animate={{
																					rotate: expandedDescriptions.has(
																						classItem.id
																					)
																						? 180
																						: 0,
																				}}
																				transition={{ duration: 0.2 }}
																			>
																				<svg
																					className='w-4 h-4 text-gray-500'
																					fill='none'
																					stroke='currentColor'
																					viewBox='0 0 24 24'
																				>
																					<path
																						strokeLinecap='round'
																						strokeLinejoin='round'
																						strokeWidth={2}
																						d='M19 9l-7 7-7-7'
																					/>
																				</svg>
																			</motion.div>
																		</button>
																		<motion.div
																			initial={false}
																			animate={{
																				height: expandedDescriptions.has(
																					classItem.id
																				)
																					? 'auto'
																					: 0,
																				opacity: expandedDescriptions.has(
																					classItem.id
																				)
																					? 1
																					: 0,
																			}}
																			transition={{ duration: 0.3 }}
																			className='overflow-hidden'
																		>
																			<RichContent
																				html={classItem.description}
																				className='text-sm text-gray-600 mt-2 pb-2'
																			/>
																		</motion.div>
																	</div>
																)}

																{/* Pushes Additional Info to the bottom so buttons line up across cards */}
																<div className='flex-1' />

																{/* Additional Info */}
																<div className='mt-4 pt-4 border-t border-gray-100'>
																	<div data-align='tags' className='flex flex-wrap gap-2 mb-3'>
																		{classItem.age_restrictions && (
																			<span className='px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded'>
																				{classItem.age_restrictions}
																			</span>
																		)}
																		{classItem.requires_membership && (
																			<span className='px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded'>
																				Membership Required
																			</span>
																		)}
																	</div>

																	{/* Action Buttons Row */}
																	<div data-align='actions' className='flex gap-2 mt-2'>
																		{/* Media Button */}
																		{classItem.video_embed_url && (
																			<button
																				onClick={(e) => {
																					e.stopPropagation();
																					toggleCardFlip(classItem.id);
																				}}
																				className='flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors'
																			>
																				<Play className='w-4 h-4' />
																				Media{' '}
																				{!classItem.video_embed_url && '(Test)'}
																			</button>
																		)}

																		{/* Interest/Waitlist Buttons */}
																		{classItem.waitlist_enabled && (
																			<>
																				{/* Show Interest List when class is not at capacity */}
																				{(classItem.current_enrollment || 0) <
																					classItem.max_capacity && (
																					<button
																						onClick={(e) => {
																							e.stopPropagation();
																							handleInterestClick(classItem);
																						}}
																						className='flex-1 px-4 py-2 bg-primary-800 text-white rounded-lg hover:bg-primary-400 transition-colors'
																					>
																						Free Class
																					</button>
																				)}
																				{/* Show Waitlist when class is at capacity */}
																				{(classItem.current_enrollment || 0) >=
																					classItem.max_capacity && (
																					<button
																						onClick={(e) => {
																							e.stopPropagation();
																							handleWaitlistClick(classItem);
																						}}
																						className='flex-1 px-4 py-2 bg-primary-800 text-white rounded-lg hover:bg-primary-400 transition-colors'
																					>
																						Waitlist Available
																					</button>
																				)}
																			</>
																		)}

																		{/* Pay Fee Button - only for Xingyi classes */}
																		{classItem.class_name?.toLowerCase().includes('xing') && (
																		<button
																			onClick={(e) => {
																				e.stopPropagation();
																				handlePayFeeClick(classItem);
																			}}
																			className='flex-1 px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors'
																			>
																			Pay Fee
																		</button>
																		)}
																	</div>
																</div>
															</div>
														</div>
													</motion.div>
												) : (
													<motion.div
														initial={{ opacity: 0, rotateY: -180 }}
														animate={{ opacity: 1, rotateY: 0 }}
														exit={{ opacity: 0, rotateY: -180 }}
														transition={{ duration: 0.5 }}
														className='w-full h-full'
													>
														{/* Back Side */}
														<div className='bg-gray-900 rounded-xl shadow-sm overflow-hidden'>
															<div className='relative'>
																{/* Video Container or Test Message */}
																{classItem.video_embed_url ? (
																	<div className='aspect-video w-full'>
																		<iframe
																			src={safeHref(`${convertToEmbedUrl(
																				classItem.video_embed_url
																			)}?autoplay=1&mute=1`)}
																			className='w-full h-full'
																			allowFullScreen
																			title={`${classItem.class_name} Video`}
																			allow='autoplay; encrypted-media'
																		/>
																	</div>
																) : (
																	<div className='aspect-video w-full flex items-center justify-center'>
																		<div className='text-center text-white'>
																			<Play className='w-16 h-16 mx-auto mb-4 opacity-50' />
																			<h3 className='text-lg font-bold mb-2'>
																				No Video Available
																			</h3>
																			<p className='text-gray-300 text-sm'>
																				This is a test flip animation
																			</p>
																		</div>
																	</div>
																)}

																{/* Back Button */}
																<button
																	onClick={(e) => {
																		e.stopPropagation();
																		toggleCardFlip(classItem.id);
																	}}
																	className='absolute top-4 right-4 px-3 py-2 bg-white text-gray-900 rounded-lg hover:bg-gray-100 transition-colors z-10'
																>
																	Back
																</button>

																{/* Class Title Overlay */}
																{classItem.video_embed_url && (
																	<div className='absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4'>
																		<h3 className='text-white font-bold text-lg'>
																			{classItem.class_name}
																		</h3>
																		<p className='text-gray-300 text-sm'>
																			{classItem.skill_focus}
																		</p>
																	</div>
																)}
															</div>
														</div>
													</motion.div>
												)}
											</div>
										) : null
									)}
								</div>
							)}
						</motion.div>

						<OnlineCourses />
					</div>

					{/* Info Sidebar */}
					<div className='lg:col-span-1'>
						<motion.div
							initial={{ opacity: 0, x: 20 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ duration: 0.8, delay: 0.4 }}
							className='bg-white rounded-xl shadow-lg p-6 sticky top-6'
						>
							<h3 className='text-xl font-bold text-gray-900 mb-4'>
								Class Information
							</h3>

							<div className='space-y-4'>
								<div>
									<h4 className='font-semibold text-gray-900 mb-2'>
										Weekly Classes
									</h4>
									<p className='text-sm text-gray-600 mb-2'>
										Regular training sessions for consistent skill development
									</p>
									<ul className='text-sm text-gray-600 space-y-1'>
										<li>• Weekly recurring schedule</li>
										<li>• Structured curriculum</li>
										<li>• Community environment</li>
										<li>• Progress tracking</li>
									</ul>
								</div>

								<div>
									<h4 className='font-semibold text-gray-900 mb-2'>
										Skill Levels
									</h4>
									<div className='space-y-2'>
										<div className='flex items-center gap-2'>
											<span className='w-3 h-3 bg-green-500 rounded-full'></span>
											<span className='text-sm text-gray-600'>Beginner</span>
										</div>
										<div className='flex items-center gap-2'>
											<span className='w-3 h-3 bg-yellow-500 rounded-full'></span>
											<span className='text-sm text-gray-600'>
												Intermediate
											</span>
										</div>
										<div className='flex items-center gap-2'>
											<span className='w-3 h-3 bg-red-500 rounded-full'></span>
											<span className='text-sm text-gray-600'>Advanced</span>
										</div>
										<div className='flex items-center gap-2'>
											<span className='w-3 h-3 bg-blue-500 rounded-full'></span>
											<span className='text-sm text-gray-600'>Open Level</span>
										</div>
									</div>
								</div>

								<div className='pt-4 border-t border-gray-200'>
									<h4 className='font-semibold text-gray-900 mb-2'>
										Enrollment
									</h4>
									<p className='text-sm text-gray-800 mb-3'>
										Ready to start your martial arts journey?
									</p>
									<ul className='space-y-2'>
										<li className='text-sm text-gray-600 '>
											Email: admin@jingwupai.org
										</li>
										<li className='text-sm text-gray-600 '>
											Phone: (916) 707-4373
										</li>
										<li className='text-sm text-gray-600 '>
											Locations: {IN_PERSON_AREAS}
										</li>
									</ul>
								</div>
							</div>
						</motion.div>
					</div>
				</div>

				{/* Testimonials Section */}
				<div className='mt-8'>
					<TestimonialsSlider
						limit={8}
						featuredOnly={false}
						className='max-w-none'
					/>
				</div>
			</div>

			{/* Stages of training (moved from Lineage) */}
			<LearningJourney />

			{/* Description pop-up (cards that link to a syllabus / grading rubric) */}
			<AnimatePresence>
				{descriptionClass && <ClassDescriptionModal classItem={descriptionClass} onClose={closeDescription} />}
			</AnimatePresence>

			{/* Interest Form Modal */}
			{selectedClass && (
				<InterestFormModal
					isOpen={interestModalOpen}
					onClose={() => setInterestModalOpen(false)}
					classItem={selectedClass}
					onSubmit={handleInterestSubmit}
				/>
			)}

			{/* Waitlist Form Modal */}
			{selectedClass && (
				<WaitlistFormModal
					isOpen={waitlistModalOpen}
					onClose={() => setWaitlistModalOpen(false)}
					classItem={selectedClass}
					onSubmit={handleWaitlistSubmit}
				/>
			)}

			{/* Pay Fee Modal */}
			{selectedClass && (
				<PayFeeModal
					isOpen={payFeeModalOpen}
					onClose={() => setPayFeeModalOpen(false)}
					classItem={selectedClass}
				/>
			)}
		</div>
	);
};

export default ClassesPage;
