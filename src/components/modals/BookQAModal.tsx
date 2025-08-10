import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
	X,
	User,
	Mail,
	MessageSquare,
	FileText,
	Video,
	Phone,
	Clock,
	CheckCircle,
	AlertCircle,
	CreditCard,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import bookingService, {
	CreateBookingData,
	Booking,
} from '../../services/bookingService';
import stripeService from '../../services/stripeService';
import paypalService from '../../services/paypalService';
import ConfirmDialog from '../ui/ConfirmDialog';

interface BookQAModalProps {
	isOpen: boolean;
	onClose: () => void;
	courseId?: string;
	onSuccess?: () => void;
}

const BookQAModal: React.FC<BookQAModalProps> = ({
	isOpen,
	onClose,
	courseId,
	onSuccess,
}) => {
	const { user } = useAuth();
	const { showToast } = useToast();
	const [selectedType, setSelectedType] = useState<
		| 'written_guidance'
		| 'video_review'
		| 'live_consultation'
		| 'intensive_mentorship'
	>('written_guidance');
	const [loading, setLoading] = useState(false);

	// Dialog states
	const [showSuccessDialog, setShowSuccessDialog] = useState(false);
	const [dialogMessage, setDialogMessage] = useState('');

	// Booking conflict detection for live consultations
	const [dayBookings, setDayBookings] = useState<Booking[]>([]);

	// Refund policy modal state
	const [showRefundPolicy, setShowRefundPolicy] = useState(false);

	const [formData, setFormData] = useState({
		full_name: user?.name || '',
		email: user?.email || '',
		phone_number: '',
		notes: '',
		video_url: '',
		consultation_date: '',
		consultation_time: '18:00',
		// Written guidance structured fields
		current_level: '',
		practice_duration: '',
		main_challenges: '',
		question_1: '',
		question_2: '',
		question_3: '',
		question_4: '',
		question_5: '',
		additional_context: '',
	});

	const sessionTypes = {
		written_guidance: {
			name: 'Written Guidance',
			price: 15,
			description:
				'Submit up to 5 written questions • 72-hour written response',
			icon: <FileText className='w-5 h-5' />,
			color: 'blue',
			idealFor: [
				'Technique clarification',
				'Theory questions about neigong principles',
				'Practice troubleshooting',
				'Form corrections (text descriptions)',
				'Progress assessment guidance',
			],
			notesPlaceholder:
				'Please write your questions clearly using this format (up to 5 questions):\n\n===== TRAINING BACKGROUND =====\n• Current level: \n• How long practicing: \n• Main challenges: \n\n===== QUESTIONS =====\n\n1. [Your first question - be specific]\n\n\n2. [Your second question - include context if needed]\n\n\n3. [Your third question]\n\n\n4. [Your fourth question]\n\n\n5. [Your fifth question]\n\n===== ADDITIONAL CONTEXT =====\n[Any other relevant information that might help provide better guidance]',
		},
		video_review: {
			name: 'Video Practice Review',
			price: 29,
			description:
				'Submit practice video + 3 questions • Video response within 72hrs',
			icon: <Video className='w-5 h-5' />,
			color: 'purple',
			idealFor: [
				'Form analysis and correction',
				'Posture assessment',
				'Movement quality evaluation',
				'Partner practice feedback',
				'Safety verification',
			],
			notesPlaceholder:
				'Please provide your video URL and write your 3 questions:\n\nVideo URL: [paste here]\n\nQuestions:\n1. \n2. \n3. ',
		},
		live_consultation: {
			name: 'Live Consultation',
			price: 59,
			description: '20-minute scheduled Zoom call',
			icon: <Phone className='w-5 h-5' />,
			color: 'green',
			idealFor: [
				'Complex technical discussions',
				'Personalized training plans',
				'Real-time form correction',
				'Advanced concept exploration',
				'Urgent safety concerns',
			],
			notesPlaceholder:
				"Please describe what you'd like to discuss during your consultation and any preferred time slots...",
		},
		intensive_mentorship: {
			name: 'Intensive Mentorship',
			price: 100,
			description:
				'Monthly subscription • Weekly 20-min calls • 3 questions/week • Advanced training',
			icon: <Phone className='w-5 h-5' />,
			color: 'indigo',
			idealFor: [
				'Continuous skill development',
				'Weekly personalized guidance',
				'Advanced technique refinement',
				'Long-term training progression',
				'Dedicated instructor relationship',
			],
			notesPlaceholder:
				'Describe your training goals and what you hope to achieve through intensive mentorship...',
		},
	};

	// Available time slots for live consultations
	const liveConsultationTimeSlots = [
		'18:00',
		'18:30',
		'19:00',
		'19:30',
		'20:00',
		'20:30',
		'21:00',
		'21:30',
		'22:00',
	];

	// Function to get available time slots for the selected date (same logic as workshops modal)
	const getAvailableTimeSlots = () => {
		if (
			selectedType !== 'live_consultation' ||
			!dayBookings ||
			!Array.isArray(dayBookings)
		) {
			return liveConsultationTimeSlots;
		}

		const bookedTimes = dayBookings
			.map((booking) => {
				if (!booking || !booking.start_time) return null;
				const startTime = new Date(booking.start_time);
				// Extract local time in 24-hour format to match timeSlots format
				const hours = startTime.getHours().toString().padStart(2, '0');
				const minutes = startTime.getMinutes().toString().padStart(2, '0');
				return `${hours}:${minutes}`;
			})
			.filter(Boolean);

		return liveConsultationTimeSlots.filter(
			(slot) => !bookedTimes.includes(slot)
		);
	};

	// Fetch bookings for the selected consultation date (expanded range to catch timezone issues)
	const fetchBookingsForDate = async (dateStr: string) => {
		if (!dateStr || selectedType !== 'live_consultation') {
			setDayBookings([]);
			return;
		}

		try {
			// Get bookings for a 3-day range around the selected date to catch timezone issues
			const selectedDate = new Date(dateStr + 'T00:00:00');
			const dayBefore = new Date(selectedDate);
			dayBefore.setDate(selectedDate.getDate() - 1);
			const dayAfter = new Date(selectedDate);
			dayAfter.setDate(selectedDate.getDate() + 1);

			const startDate = dayBefore.toISOString().split('T')[0];
			const endDate = dayAfter.toISOString().split('T')[0];

			const bookings = await bookingService.getBookingsByDateRange(
				startDate,
				endDate
			);

			// Filter to only bookings on the exact selected date
			const selectedDateStr = selectedDate.toLocaleDateString();

			const filteredBookings = bookings.filter((booking) => {
				if (!booking || !booking.start_time || !booking.status) {
					return false;
				}

				// Use the same logic as workshops modal - create Date object and compare local date strings
				const bookingStartTime = new Date(booking.start_time);
				const bookingDateStr = bookingStartTime.toLocaleDateString();

				return (
					bookingDateStr === selectedDateStr && booking.status !== 'cancelled'
				);
			});

			setDayBookings(filteredBookings);
		} catch (error) {
			console.error('Error fetching bookings for date:', error);
			setDayBookings([]);
		}
	};

	// Effect to fetch bookings when consultation date changes
	useEffect(() => {
		if (selectedType === 'live_consultation' && formData.consultation_date) {
			// Only fetch if not already triggered by handleInputChange
			if (dayBookings.length === 0) {
				fetchBookingsForDate(formData.consultation_date);
			}
		} else {
			setDayBookings([]);
		}
	}, [selectedType, formData.consultation_date]);

	// Effect to clear selected time if it becomes unavailable
	useEffect(() => {
		if (
			selectedType === 'live_consultation' &&
			formData.consultation_time &&
			dayBookings.length > 0
		) {
			const availableSlots = getAvailableTimeSlots();
			if (!availableSlots.includes(formData.consultation_time)) {
				setFormData((prev) => ({
					...prev,
					consultation_time: availableSlots[0] || '18:00',
				}));
			}
		}
	}, [dayBookings, selectedType, formData.consultation_time]);

	const handleInputChange = async (field: string, value: string) => {
		setFormData((prev) => ({ ...prev, [field]: value }));

		// If consultation date changed, immediately fetch bookings for that date
		if (field === 'consultation_date' && selectedType === 'live_consultation') {
			await fetchBookingsForDate(value);
		}
	};

	// Format structured written guidance data into a single notes string
	const formatWrittenGuidanceNotes = () => {
		let formatted = '===== TRAINING BACKGROUND =====\n';
		formatted += `• Current level: ${formData.current_level}\n`;
		formatted += `• How long practicing: ${formData.practice_duration}\n`;
		formatted += `• Main challenges: ${formData.main_challenges}\n\n`;
		
		formatted += '===== QUESTIONS =====\n\n';
		
		const questions = [
			formData.question_1,
			formData.question_2,
			formData.question_3,
			formData.question_4,
			formData.question_5
		].filter(q => q.trim()); // Only include non-empty questions
		
		questions.forEach((question, index) => {
			formatted += `${index + 1}. ${question}\n\n`;
		});
		
		if (formData.additional_context.trim()) {
			formatted += '===== ADDITIONAL CONTEXT =====\n';
			formatted += formData.additional_context;
		}
		
		return formatted;
	};

	// Format time from 24-hour to 12-hour format for display
	const formatTime = (time: string) => {
		const [hours, minutes] = time.split(':');
		const hour = parseInt(hours);
		const ampm = hour >= 12 ? 'PM' : 'AM';
		const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
		return `${displayHour}:${minutes} ${ampm} PST`;
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		// Validation
		if (selectedType === 'video_review' && !formData.notes.includes('http')) {
			showToast(
				'Video Practice Review requires a video URL. Please include your video link in the notes section.',
				'error'
			);
			return;
		}

		// Validation for written guidance structured form
		if (selectedType === 'written_guidance') {
			if (!formData.current_level.trim()) {
				showToast('Please specify your current level.', 'error');
				return;
			}
			if (!formData.practice_duration.trim()) {
				showToast('Please specify how long you have been practicing.', 'error');
				return;
			}
			if (!formData.main_challenges.trim()) {
				showToast('Please describe your main challenges.', 'error');
				return;
			}
			if (!formData.question_1.trim()) {
				showToast('Please enter at least one question.', 'error');
				return;
			}
		}

		// Validation for live consultation - ensure date is selected
		if (selectedType === 'live_consultation' && !formData.consultation_date) {
			showToast('Please select a preferred date for your session.', 'error');
			return;
		}

		// Show refund policy before proceeding to payment
		setShowRefundPolicy(true);
	};

	const proceedWithPayment = async (paymentMethod: 'stripe' | 'paypal' = 'stripe') => {
		setShowRefundPolicy(false);

		try {
			setLoading(true);

			// Step 1: Calculate times for booking
			let startTime: Date;
			let endTime: Date;

			if (selectedType === 'live_consultation') {
				// For live consultation, use the selected date and time as local time
				const dateStr = formData.consultation_date;
				const timeStr = formData.consultation_time || '18:00';
				const [hours, minutes] = timeStr.split(':').map(Number);

				// Parse date parts manually to avoid timezone interpretation issues
				const [year, month, day] = dateStr.split('-').map(Number);

				// Create date in UTC but with the values the user actually selected
				// This prevents automatic timezone conversion
				startTime = new Date(Date.UTC(year, month - 1, day, hours, minutes, 0));
				endTime = new Date(startTime.getTime() + 20 * 60 * 1000); // 20 minutes duration
			} else if (selectedType === 'intensive_mentorship') {
				// For intensive mentorship, use far past dates with unique timestamps like async consultations
				// Actual call scheduling is handled separately, so no real time slots needed
				const now = new Date();
				const userId = user?.id || Math.floor(Math.random() * 1000); // Fallback for guest users

				// Set to far past (1970) with unique timestamp based on user ID and current time
				startTime = new Date('1970-01-01T00:00:00Z');
				startTime.setHours(userId % 24);
				startTime.setMinutes(now.getMinutes());
				startTime.setSeconds(now.getSeconds());
				startTime.setMilliseconds(now.getMilliseconds());

				endTime = new Date(startTime.getTime() + 60000); // Add 1 minute
			} else {
				// For written guidance and video review: set far future dates to avoid time slot conflicts
				// Use current timestamp mapped to 2099 to ensure each booking gets unique time slots
				const now = new Date();

				// Map current time to 2099-01-01 with unique hour:minute:second from now
				startTime = new Date('2099-01-01T00:00:00Z');
				startTime.setHours(now.getHours());
				startTime.setMinutes(now.getMinutes());
				startTime.setSeconds(now.getSeconds());
				startTime.setMilliseconds(now.getMilliseconds());

				endTime = new Date(startTime.getTime() + 60000); // Add 1 minute (60000ms)
			}

			// Step 2: Prepare booking data for all session types
			const bookingData: CreateBookingData = {
				appointment_type: selectedType,
				full_name: formData.full_name,
				email: formData.email,
				phone_number: formData.phone_number || undefined,
				start_time: startTime.toISOString(),
				end_time: endTime.toISOString(),
				notes: selectedType === 'written_guidance' ? formatWrittenGuidanceNotes() : formData.notes,
				user_id: user?.id ? parseInt(user.id.toString()) : undefined,
			};

			// Step 3: Create booking first (before payment) for all session types
			let booking = null;
			try {
				booking = await bookingService.createBooking(bookingData);
			} catch (bookingError) {
				console.error('Booking creation error:', bookingError);

				// Check if it's a time slot conflict
				if (
					bookingError.message &&
					bookingError.message.includes('Time slot is already booked')
				) {
					showToast(
						'The selected time slot is no longer available. Please choose a different time and try again.',
						'error'
					);
				} else {
					showToast(
						'Unable to create booking. Please try again or contact support if the problem persists.',
						'error'
					);
				}
				return;
			}

			try {
				if (paymentMethod === 'paypal') {
					// Use PayPal Q&A checkout
					await paypalService.purchaseQAConsultation(
						selectedType,
						{
							full_name: bookingData.full_name,
							email: bookingData.email,
							phone_number: bookingData.phone_number,
							start_time: bookingData.start_time,
							end_time: bookingData.end_time,
							notes: bookingData.notes,
							user_id: bookingData.user_id,
							course_id: courseId ? parseInt(courseId) : undefined,
						},
						{
							name: sessionTypes[selectedType].name,
							price: sessionTypes[selectedType].price,
							is_subscription: selectedType === 'intensive_mentorship',
						}
					);
				} else {
					// Use direct Stripe Q&A checkout endpoint for consultations
					const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
					const response = await fetch(
						`${API_BASE_URL}/stripe/create-qa-checkout-session`,
						{
							method: 'POST',
							headers: {
								'Content-Type': 'application/json',
							},
							body: JSON.stringify({
								appointment_type: selectedType,
								full_name: bookingData.full_name,
								email: bookingData.email,
								phone_number: bookingData.phone_number,
								start_time: bookingData.start_time,
								end_time: bookingData.end_time,
								notes: bookingData.notes,
								user_id: bookingData.user_id,
								price: sessionTypes[selectedType].price,
								session_name: sessionTypes[selectedType].name,
								is_subscription: selectedType === 'intensive_mentorship',
								course_id: courseId ? parseInt(courseId) : undefined,
							}),
						}
					);

					if (!response.ok) {
						const errorData = await response.json();
						throw new Error(
							errorData.error || 'Failed to create checkout session'
						);
					}

					const checkoutResponse = await response.json();
					stripeService.redirectToCheckout(checkoutResponse.url);
				}
			} catch (paymentError) {
				// Step 4: If payment fails, delete the booking we created (if any)
				console.error('Payment failed, deleting booking:', paymentError);
				if (booking && booking.id) {
					try {
						await bookingService.deleteBooking(booking.id);
					} catch (deleteError) {
						console.error(
							'Failed to delete booking after payment failure:',
							deleteError
						);
					}
				}
				throw paymentError;
			}
		} catch (error) {
			console.error('Error creating checkout session:', error);
			showToast(
				'Failed to process payment. Please try again or contact support if the problem persists.',
				'error'
			);
		} finally {
			setLoading(false);
		}
	};

	const currentSession = sessionTypes[selectedType];
	const colorClasses = {
		blue: {
			border: 'border-blue-500',
			bg: 'bg-blue-50',
			text: 'text-blue-800',
			button: 'bg-blue-500 hover:bg-blue-600',
		},
		purple: {
			border: 'border-purple-500',
			bg: 'bg-purple-50',
			text: 'text-purple-800',
			button: 'bg-purple-500 hover:bg-purple-600',
		},
		green: {
			border: 'border-green-500',
			bg: 'bg-green-50',
			text: 'text-green-800',
			button: 'bg-green-500 hover:bg-green-600',
		},
		indigo: {
			border: 'border-indigo-500',
			bg: 'bg-indigo-50',
			text: 'text-indigo-800',
			button: 'bg-indigo-500 hover:bg-indigo-600',
		},
	};

	return (
		<>
			<AnimatePresence>
				{isOpen && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
						onClick={(e) => {
							if (e.target === e.currentTarget) {
								onClose();
							}
						}}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className='bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto'
						>
							<div className='p-6'>
								<div className='flex items-center justify-between mb-6'>
									<h3 className='text-2xl font-bold text-gray-900'>
										Book Q&A Session
									</h3>
									<button
										onClick={onClose}
										className='text-gray-400 hover:text-gray-600 transition-colors'
									>
										<X className='w-6 h-6' />
									</button>
								</div>

								<form
									onSubmit={handleSubmit}
									className='space-y-6'
								>
									{/* Session Type Selection */}
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-4'>
											Choose Your Q&A Session Type
										</label>
										<div className='grid grid-cols-1 gap-4'>
											{Object.entries(sessionTypes).map(([key, session]) => (
												<label
													key={key}
													className={`p-4 border rounded-lg cursor-pointer transition-all ${
														selectedType === key
															? `${
																	colorClasses[
																		session.color as keyof typeof colorClasses
																	].border
															  } ${
																	colorClasses[
																		session.color as keyof typeof colorClasses
																	].bg
															  }`
															: 'border-gray-300 hover:border-gray-400'
													}`}
												>
													<input
														type='radio'
														name='sessionType'
														value={key}
														checked={selectedType === key}
														onChange={(e) =>
															setSelectedType(e.target.value as any)
														}
														className='sr-only'
													/>
													<div className='flex items-start gap-4'>
														<div
															className={`p-2 rounded-lg ${
																selectedType === key
																	? colorClasses[
																			session.color as keyof typeof colorClasses
																	  ].bg
																	: 'bg-gray-100'
															}`}
														>
															{session.icon}
														</div>
														<div className='flex-1'>
															<div className='flex items-center justify-between mb-2'>
																<h4 className='font-semibold text-gray-900'>
																	{session.name}
																</h4>
																<span className='text-lg font-bold text-secondary-600'>
																	${session.price}{key === 'intensive_mentorship' ? '/month' : '/session'}
																</span>
															</div>
															<p className='text-sm text-gray-600 mb-3'>
																{session.description}
															</p>
															<div className='text-xs text-gray-500'>
																<strong>Ideal for:</strong>
																<ul className='mt-1 space-y-1'>
																	{session.idealFor.map((item, index) => (
																		<li
																			key={index}
																			className='flex items-center gap-1'
																		>
																			<CheckCircle className='w-3 h-3 text-green-500' />
																			{item}
																		</li>
																	))}
																</ul>
															</div>
														</div>
													</div>
												</label>
											))}
										</div>
									</div>

									{/* Selected Session Summary */}
									<div
										className={`p-4 rounded-lg ${
											colorClasses[
												currentSession.color as keyof typeof colorClasses
											].bg
										} ${
											colorClasses[
												currentSession.color as keyof typeof colorClasses
											].border
										} border`}
									>
										<div className='flex items-center gap-2 mb-2'>
											{currentSession.icon}
											<h4
												className={`font-semibold ${
													colorClasses[
														currentSession.color as keyof typeof colorClasses
													].text
												}`}
											>
												{currentSession.name} - ${currentSession.price}
											</h4>
										</div>
										<p
											className={`text-sm ${
												colorClasses[
													currentSession.color as keyof typeof colorClasses
												].text
											}`}
										>
											{currentSession.description}
										</p>
									</div>

									{/* Contact Information */}
									<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												<User className='w-4 h-4 inline mr-1' />
												Full Name
											</label>
											<input
												type='text'
												value={formData.full_name}
												onChange={(e) =>
													handleInputChange('full_name', e.target.value)
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												required
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												<Mail className='w-4 h-4 inline mr-1' />
												Email
											</label>
											<input
												type='email'
												value={formData.email}
												onChange={(e) =>
													handleInputChange('email', e.target.value)
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												required
											/>
										</div>
									</div>

									{/* Phone Number (Optional for Live Consultation) */}
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											<Phone className='w-4 h-4 inline mr-1' />
											Phone Number{' '}
											{selectedType === 'live_consultation'
												? '(Required for Zoom call)'
												: '(Optional)'}
										</label>
										<input
											type='tel'
											value={formData.phone_number}
											onChange={(e) =>
												handleInputChange('phone_number', e.target.value)
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
											required={selectedType === 'live_consultation'}
										/>
									</div>

									{/* Intensive Mentorship Auto-Schedule Info */}
									{selectedType === 'intensive_mentorship' && (
										<div className='p-3 border rounded-lg bg-indigo-50 border-indigo-200'>
											<div className='flex items-start gap-2'>
												<Clock className='w-4 h-4 mt-0.5 text-indigo-600' />
												<div className='text-sm text-indigo-800'>
													<strong>Subscription Period:</strong>
													Your intensive mentorship subscription will begin
													immediately upon purchase and last for exactly one
													month. We'll contact you within 24 hours to schedule
													your first session.
												</div>
											</div>
										</div>
									)}

									{/* Live Consultation Date/Time Selection */}
									{selectedType === 'live_consultation' && (
										<div className='space-y-4'>
											<div className='p-3 border rounded-lg bg-green-50 border-green-200'>
												<div className='flex items-start gap-2'>
													<Clock className='w-4 h-4 mt-0.5 text-green-600' />
													<div className='text-sm text-green-800'>
														<strong>Schedule Your Consultation:</strong>
														Please select your preferred date and time. We
														require at least 1 week advance notice.
													</div>
												</div>
											</div>

											<div className='grid grid-cols-2 gap-4'>
												<div>
													<label className='block text-sm font-medium text-gray-700 mb-2'>
														{selectedType === 'live_consultation'
															? 'Preferred Date'
															: 'First Session Date'}
													</label>
													<input
														type='date'
														value={formData.consultation_date}
														onChange={(e) =>
															handleInputChange(
																'consultation_date',
																e.target.value
															)
														}
														min={(() => {
															const oneWeekFromNow = new Date();
															oneWeekFromNow.setDate(
																oneWeekFromNow.getDate() + 7
															);
															return oneWeekFromNow.toISOString().split('T')[0];
														})()}
														className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
														required
													/>
												</div>
												<div>
													<label className='block text-sm font-medium text-gray-700 mb-2'>
														{selectedType === 'live_consultation'
															? 'Preferred Time'
															: 'Weekly Time Slot'}
													</label>
													<select
														value={formData.consultation_time}
														onChange={(e) =>
															handleInputChange(
																'consultation_time',
																e.target.value
															)
														}
														className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
														required
													>
														{getAvailableTimeSlots().map((time) => (
															<option
																key={time}
																value={time}
															>
																{formatTime(time)}
															</option>
														))}
													</select>
													{dayBookings.length > 0 && (
														<p className='text-sm text-amber-600 mt-1'>
															⚠️ Some time slots are unavailable due to existing
															bookings
														</p>
													)}
												</div>
											</div>
										</div>
									)}

									{/* Notes/Questions Section */}
									{selectedType === 'written_guidance' ? (
										<div className="space-y-4">
											<div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-lg">
												<h4 className="font-medium text-blue-900 mb-2">Structured Q&A Format</h4>
												<p className="text-sm text-blue-700">Please fill out each section below. This helps us provide you with more targeted and helpful guidance.</p>
											</div>
											
											{/* Training Background Section */}
											<div className="bg-gray-50 p-4 rounded-lg">
												<h4 className="font-medium text-gray-900 mb-3">Training Background</h4>
												<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
													<div>
														<label className="block text-sm font-medium text-gray-700 mb-1">Current Level</label>
														<input
															type="text"
															value={formData.current_level}
															onChange={(e) => handleInputChange('current_level', e.target.value)}
															placeholder="e.g., Beginner, Intermediate, Advanced"
															className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent text-sm"
															required
														/>
													</div>
													<div>
														<label className="block text-sm font-medium text-gray-700 mb-1">How long practicing?</label>
														<input
															type="text"
															value={formData.practice_duration}
															onChange={(e) => handleInputChange('practice_duration', e.target.value)}
															placeholder="e.g., 6 months, 2 years"
															className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent text-sm"
															required
														/>
													</div>
												</div>
												<div className="mt-4">
													<label className="block text-sm font-medium text-gray-700 mb-1">Main challenges</label>
													<textarea
														value={formData.main_challenges}
														onChange={(e) => handleInputChange('main_challenges', e.target.value)}
														placeholder="What are you struggling with most in your practice?"
														rows={2}
														className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent text-sm"
														required
													/>
												</div>
											</div>

											{/* Questions Section */}
											<div className="bg-gray-50 p-4 rounded-lg">
												<h4 className="font-medium text-gray-900 mb-3">Questions (up to 5)</h4>
												<div className="space-y-3">
													{[1, 2, 3, 4, 5].map((num) => (
														<div key={num}>
															<label className="block text-sm font-medium text-gray-700 mb-1">
																Question {num} {num === 1 && <span className="text-red-500">*</span>}
															</label>
															<textarea
																value={formData[`question_${num}` as keyof typeof formData] as string}
																onChange={(e) => handleInputChange(`question_${num}`, e.target.value)}
																placeholder={`Enter your ${num === 1 ? 'first' : num === 2 ? 'second' : num === 3 ? 'third' : num === 4 ? 'fourth' : 'fifth'} question...`}
																rows={2}
																className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent text-sm"
																required={num === 1}
															/>
														</div>
													))}
												</div>
											</div>

											{/* Additional Context Section */}
											<div className="bg-gray-50 p-4 rounded-lg">
												<h4 className="font-medium text-gray-900 mb-3">Additional Context (Optional)</h4>
												<textarea
													value={formData.additional_context}
													onChange={(e) => handleInputChange('additional_context', e.target.value)}
													placeholder="Any other relevant information that might help provide better guidance..."
													rows={3}
													className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent text-sm"
												/>
											</div>
										</div>
									) : (
										<div>
											<label className='block text-sm font-medium text-gray-700 mb-2'>
												<MessageSquare className='w-4 h-4 inline mr-1' />
												{selectedType === 'video_review' &&
													'Video URL + Questions (Required)'}
												{selectedType === 'live_consultation' &&
													'Discussion Topics (Required)'}
												{selectedType === 'intensive_mentorship' &&
													'Training Goals (Required)'}
											</label>
											{selectedType === 'video_review' && (
												<div className='mb-2 p-3 bg-amber-50 border border-amber-200 rounded-lg'>
													<div className='flex items-start gap-2'>
														<AlertCircle className='w-4 h-4 text-amber-600 mt-0.5' />
														<div className='text-sm text-amber-800'>
															<strong>Important:</strong> Please upload your
															practice video to a platform like YouTube, Vimeo, or
															Google Drive and paste the shareable link in the
															text area below along with your questions.
														</div>
													</div>
												</div>
											)}
											<textarea
												value={formData.notes}
												onChange={(e) =>
													handleInputChange('notes', e.target.value)
												}
												rows={selectedType === 'video_review' ? 8 : 6}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary-500 focus:border-transparent'
												placeholder={currentSession.notesPlaceholder}
												required
											/>
										</div>
									)}

									{/* Response Time Information */}
									<div className='p-4 bg-gray-50 rounded-lg'>
										<div className='flex items-center gap-2 mb-2'>
											<Clock className='w-4 h-4 text-gray-600' />
											<span className='font-medium text-gray-900'>
												Response Timeline
											</span>
										</div>
										<p className='text-sm text-gray-600'>
											{selectedType === 'live_consultation'
												? 'We will contact you within 24 hours to schedule your Zoom consultation.'
												: selectedType === 'intensive_mentorship'
												? 'You will receive Zoom details for your first session and access to our mentorship platform for weekly questions.'
												: 'You will receive your detailed response within 72 hours of submission.'}
										</p>
									</div>

									{/* Submit Buttons */}
									<div className='flex gap-3 pt-4'>
										<button
											type='button'
											onClick={onClose}
											className='flex-1 px-4 py-3 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
										>
											Cancel
										</button>
										<button
											type='submit'
											disabled={loading}
											className={`flex-1 px-4 py-3 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
												colorClasses[
													currentSession.color as keyof typeof colorClasses
												].button
											}`}
										>
											{loading
												? 'Processing...'
												: `Book ${currentSession.name} - $${
														currentSession.price
												  }${
														selectedType === 'intensive_mentorship'
															? '/month'
															: ''
												  }`}
										</button>
									</div>
								</form>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Success Dialog */}
			<ConfirmDialog
				isOpen={showSuccessDialog}
				title='Q&A Session Booked'
				message={dialogMessage}
				confirmText='Great!'
				cancelText=''
				onConfirm={() => {
					setShowSuccessDialog(false);
					if (onSuccess) {
						onSuccess();
					}
					onClose();
				}}
				onCancel={() => {
					setShowSuccessDialog(false);
					if (onSuccess) {
						onSuccess();
					}
					onClose();
				}}
				variant='info'
			/>

			{/* Refund Policy Modal */}
			<AnimatePresence>
				{showRefundPolicy && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4'
						onClick={(e) => {
							if (e.target === e.currentTarget) {
								setShowRefundPolicy(false);
							}
						}}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className='bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto'
						>
							<div className='p-6'>
								<div className='flex items-center justify-between mb-6'>
									<h3 className='text-2xl font-bold text-gray-900'>
										Refund Policy
									</h3>
									<button
										onClick={() => setShowRefundPolicy(false)}
										className='text-gray-400 hover:text-gray-600 transition-colors'
									>
										<X className='w-6 h-6' />
									</button>
								</div>

								<div className='space-y-4 text-sm text-gray-700 mb-6 max-h-96 overflow-y-auto'>
									<div className='text-center mb-4'>
										<h4 className='font-bold text-lg text-gray-900'>
											The Jing Wu Foundation Q&A Service Refund Policy
										</h4>
										<p className='text-sm text-gray-600'>
											Effective as of {new Date().toLocaleDateString()} - As a
											non-profit organization, all fees directly support our
											educational mission and instructor compensation.
										</p>
									</div>

									<div className='space-y-4'>
										<div>
											<h5 className='font-semibold text-gray-900 mb-2'>
												General Refund Principles
											</h5>
											<p>
												We stand behind our service quality and are committed to
												your learning success. Refunds are available in specific
												circumstances outlined below, but students are expected
												to take responsibility for their scheduling,
												submissions, and technical preparation.
											</p>
										</div>

										<div>
											<h5 className='font-semibold text-gray-900 mb-2'>
												Written Guidance & Video Practice Review Services
											</h5>
											<div className='mb-2'>
												<strong>REFUNDABLE CIRCUMSTANCES:</strong>
												<ul className='list-disc list-inside ml-2 mt-1'>
													<li>
														Service not delivered within 72-hour guarantee
													</li>
													<li>
														Technical failure on our platform preventing
														submission
													</li>
													<li>
														Instructor illness/emergency preventing response
														delivery
													</li>
												</ul>
											</div>
											<div className='mb-2'>
												<strong>NON-REFUNDABLE CIRCUMSTANCES:</strong>
												<ul className='list-disc list-inside ml-2 mt-1'>
													<li>
														Student fails to submit questions or video URL
														during booking process
													</li>
													<li>Student provides invalid/broken video links</li>
													<li>
														Student requests cancellation after submission is
														processed
													</li>
													<li>
														Technical issues on student's device or internet
														connection
													</li>
													<li>
														Dissatisfaction with response content or teaching
														approach
													</li>
													<li>Change of mind or scheduling conflicts</li>
												</ul>
											</div>
											<div>
												<strong>SUBMISSION REQUIREMENTS:</strong> Students must
												provide complete information during booking. Incomplete
												submissions (missing questions, invalid URLs, unclear
												requests) will be processed as-is with no refund
												available.
											</div>
										</div>

										<div>
											<h5 className='font-semibold text-gray-900 mb-2'>
												Live Consultation Services
											</h5>
											<div className='mb-2'>
												<strong>REFUNDABLE CIRCUMSTANCES:</strong>
												<ul className='list-disc list-inside ml-2 mt-1'>
													<li>
														Instructor fails to appear for scheduled session
													</li>
													<li>
														Platform-wide outage preventing connection (our
														platform)
													</li>
													<li>
														Technical failure on our end preventing session
														delivery
													</li>
												</ul>
											</div>
											<div className='mb-2'>
												<strong>NON-REFUNDABLE CIRCUMSTANCES:</strong>
												<ul className='list-disc list-inside ml-2 mt-1'>
													<li>
														Student no-show or late arrival (&gt;5 minutes)
													</li>
													<li>
														Student's internet/device technical difficulties
													</li>
													<li>
														Student's video conferencing software issues or
														inability to connect
													</li>
													<li>
														Cancellation requests within 24 hours of scheduled
														time
													</li>
													<li>
														Rescheduling requests (we offer ONE free reschedule
														only)
													</li>
												</ul>
											</div>
											<div className='mb-2'>
												<strong>RESCHEDULING POLICY:</strong>
												<ul className='list-disc list-inside ml-2 mt-1'>
													<li>
														One complimentary reschedule available with 24+
														hours notice
													</li>
													<li>
														Technical difficulties during session: One free
														reschedule offered
													</li>
													<li>
														Additional reschedules require new session purchase
													</li>
													<li>
														Repeated no-shows result in service suspension
													</li>
												</ul>
											</div>
											<p>
												<strong>IMPORTANT:</strong> All rescheduling requests
												must be submitted through the app messaging system to
												Admin. Do NOT contact instructors directly via personal
												email for scheduling changes.
											</p>
										</div>

										<div>
											<h5 className='font-semibold text-gray-900 mb-2'>
												Intensive Mentorship Program
											</h5>
											<div className='mb-2'>
												<strong>REFUNDABLE CIRCUMSTANCES:</strong>
												<ul className='list-disc list-inside ml-2 mt-1'>
													<li>
														Service failure to deliver scheduled weekly sessions
														due to instructor unavailability
													</li>
													<li>
														Technical failure on our platform preventing service
														delivery
													</li>
													<li>
														Program cancellation by The Jing Wu Foundation
													</li>
												</ul>
											</div>
											<div className='mb-2'>
												<strong>NON-REFUNDABLE CIRCUMSTANCES:</strong>
												<ul className='list-disc list-inside ml-2 mt-1'>
													<li>
														Student-initiated cancellation after first session
														has occurred
													</li>
													<li>
														Student no-shows for scheduled weekly sessions
													</li>
													<li>
														Student's technical difficulties preventing
														participation
													</li>
													<li>
														Failure to utilize unlimited written question
														benefits
													</li>
													<li>
														Dissatisfaction with mentorship approach or content
													</li>
												</ul>
											</div>
											<div className='mb-2'>
												<strong>MENTORSHIP-SPECIFIC POLICIES:</strong>
												<ul className='list-disc list-inside ml-2 mt-1'>
													<li>
														After first session: Pro-rated refunds only for
														instructor-caused cancellations
													</li>
													<li>
														Unused sessions do not roll over between billing
														periods
													</li>
													<li>
														Subscription cancellation: Students may cancel at
														any time to prevent future renewals. The Jing Wu
														Foundation will honor all scheduled consultations
														until the current subscription period ends
													</li>
												</ul>
											</div>
											<p>
												<strong>IMPORTANT:</strong> All Intensive Mentorship
												scheduling changes must be processed through the app
												messaging system to Admin. Direct contact with
												instructors outside the platform is not permitted.
											</p>
										</div>

										<div>
											<h5 className='font-semibold text-gray-900 mb-2'>
												Technology Disclaimer
											</h5>
											<p className='mb-2'>Students are responsible for:</p>
											<ul className='list-disc list-inside ml-2 mb-2'>
												<li>Ensuring stable internet connection</li>
												<li>
													Having updated video conferencing software installed
													and tested
												</li>
												<li>
													Providing working video URLs and complete submission
													information
												</li>
												<li>Testing their equipment before live sessions</li>
											</ul>
											<p>
												Technology issues on the student's end are not grounds
												for refund. We recommend testing your setup in advance
												and having backup internet options available.
											</p>
										</div>

										<div>
											<h5 className='font-semibold text-gray-900 mb-2'>
												Communication Protocol
											</h5>
											<p className='mb-2'>
												All scheduling, rescheduling, and administrative
												requests must be processed through:
											</p>
											<ul className='list-disc list-inside ml-2 mb-2'>
												<li>In-app messaging system to your instructor</li>
												<li>Support request via the app's support link</li>
											</ul>
											<p>
												Do NOT contact instructors via personal email or phone
												for any administrative matters. All communication must
												remain within the platform to ensure proper
												documentation and maintain professional boundaries.
											</p>
										</div>

										<div>
											<h5 className='font-semibold text-gray-900 mb-2'>
												Refund Process
											</h5>
											<p className='mb-2'>
												Approved refunds will be processed within 5-7 business
												days via Stripe to the original payment method.
											</p>
											<p className='mb-2'>To request a refund:</p>
											<ul className='list-disc list-inside ml-2 mb-2'>
												<li>
													Submit request via the app's support link within 7
													days of service date
												</li>
												<li>
													Include booking confirmation number and specific
													reason
												</li>
												<li>Allow 48 hours for refund decision notification</li>
											</ul>
										</div>

										<div>
											<h5 className='font-semibold text-gray-900 mb-2'>
												Our Commitment
											</h5>
											<p className='mb-2'>
												As a non-profit educational organization, we invest 100%
												of Q&A fees directly into instructor compensation and
												platform maintenance. We're committed to delivering
												exceptional value while maintaining sustainable
												operations that serve our community.
											</p>
											<p className='mb-2'>
												We encourage communication - if you're experiencing
												difficulties, please reach out through proper channels
												before your session. We're here to support your learning
												journey and will work with you to ensure success within
												our policy guidelines.
											</p>
											<p className='mb-2'>
												<strong>Questions about this policy?</strong> Submit an
												inquiry via the app's support link
											</p>
											<p>
												<strong>
													By purchasing Q&A services, students acknowledge they
													have read, understood, and agree to this refund
													policy.
												</strong>
											</p>
										</div>
									</div>
								</div>

								<div className='space-y-3 pt-4'>
									<div className='grid grid-cols-2 gap-2'>
										<button
											onClick={() => proceedWithPayment('stripe')}
											disabled={loading}
											className='flex items-center justify-center px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm'
										>
											{loading ? (
												<>
													<div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-1"></div>
													Processing...
												</>
											) : (
												<>
													<CreditCard className='w-4 h-4 mr-1' />
													Pay with Card
												</>
											)}
										</button>
										<button
											onClick={() => proceedWithPayment('paypal')}
											disabled={loading}
											className='flex items-center justify-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium text-sm'
										>
											{loading ? (
												<>
													<div className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full mr-1"></div>
													Processing...
												</>
											) : (
												<>
													<div className='w-4 h-4 bg-white rounded mr-1 flex items-center justify-center'>
														<span className='text-blue-600 font-bold text-xs'>PP</span>
													</div>
													Pay with PayPal
												</>
											)}
										</button>
									</div>
									<button
										type='button'
										onClick={() => setShowRefundPolicy(false)}
										className='w-full px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
									>
										Cancel
									</button>
								</div>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
};

export default BookQAModal;
