import React, { useState, useEffect } from 'react';
import {
	Calendar,
	Clock,
	User,
	Mail,
	Phone,
	MessageSquare,
	X,
	ChevronLeft,
	ChevronRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import bookingService, {
	Booking,
	CreateBookingData,
} from '../services/bookingService';
import classService, { Class } from '../services/classService';
import { useAuth } from '../contexts/AuthContext';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Seo from '../components/seo/Seo';
import { htmlToText } from '../seo/content';
const bannerImg =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240644/bannerImg_evpbgm.jpg';

/** Weekdays open for booking (0 = Sunday), as in the Hours box */
const OPEN_WEEKDAYS = [1, 2, 3, 4, 5];

const WorkshopsPage = () => {
	const { user } = useAuth();
	const [currentDate, setCurrentDate] = useState(new Date());
	const [selectedDate, setSelectedDate] = useState<Date | null>(null);
	const [endDate, setEndDate] = useState<Date | null>(null);
	const [bookings, setBookings] = useState<Booking[]>([]);
	const [classes, setClasses] = useState<Class[]>([]);
	const [showBookingModal, setShowBookingModal] = useState(false);
	const [showBookingDetails, setShowBookingDetails] = useState(false);
	const [selectedDayBookings, setSelectedDayBookings] = useState<Booking[]>([]);
	const [loading, setLoading] = useState(false);
	const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');
	const [bookingType, setBookingType] = useState<'workshop' | 'private_class'>(
		'workshop'
	);
	const [showSuccessDialog, setShowSuccessDialog] = useState(false);
	const [showErrorDialog, setShowErrorDialog] = useState(false);
	const [dialogMessage, setDialogMessage] = useState('');

	const [formData, setFormData] = useState({
		full_name: user?.name || '',
		email: user?.email || '',
		phone_number: '',
		notes: '',
		duration: 60,
	});

	// Calendar navigation
	const currentMonth = currentDate.getMonth();
	const currentYear = currentDate.getFullYear();
	const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
	const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
	const firstDayWeekday = firstDayOfMonth.getDay();
	const daysInMonth = lastDayOfMonth.getDate();

	const monthNames = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December',
	];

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

	const timeSlots = [
		'09:00',
		'09:30',
		'10:00',
		'10:30',
		'11:00',
		'11:30',
		'12:00',
		'12:30',
		'13:00',
		'13:30',
		'14:00',
		'14:30',
		'15:00',
		'15:30',
		'16:00',
		'16:30',
		'17:00',
		'17:30',
		'18:00',
		'18:30',
		'19:00',
		'19:30',
		'20:00',
	];

	// Fetch bookings for current month
	useEffect(() => {
		fetchBookings();
	}, [currentDate]);

	const fetchBookings = async () => {
		try {
			setLoading(true);
			const startDate = new Date(currentYear, currentMonth, 1)
				.toISOString()
				.split('T')[0];
			const endDate = new Date(currentYear, currentMonth + 1, 0)
				.toISOString()
				.split('T')[0];

			// Fetch bookings and try to fetch classes
			const monthBookings = await bookingService.getBookingsByDateRange(
				startDate,
				endDate
			);
			let publishedClasses = [];

			try {
				publishedClasses = await classService.getPublishedClasses();
			} catch (error) {
				console.error(
					'Failed to fetch classes, continuing with bookings only:',
					error
				);
				publishedClasses = [];
			}

			setBookings(monthBookings);
			setClasses(publishedClasses);
		} catch (error) {
			console.error('Error fetching bookings and classes:', error);
			// If the API call fails, continue with empty data
			setBookings([]);
			setClasses([]);
		} finally {
			setLoading(false);
		}
	};

	const navigateMonth = (direction: 'prev' | 'next') => {
		const newDate = new Date(currentDate);
		if (direction === 'prev') {
			newDate.setMonth(currentMonth - 1);
		} else {
			newDate.setMonth(currentMonth + 1);
		}
		setCurrentDate(newDate);
	};

	const handleDateClick = (day: number) => {
		const clickedDate = new Date(currentYear, currentMonth, day);
		const today = new Date();
		today.setHours(0, 0, 0, 0);

		// Don't allow booking past dates
		if (clickedDate < today) return;

		setSelectedDate(clickedDate);

		// Check if there are existing bookings for this date
		const { bookings: dayBookings, classes: dayClasses } =
			getAllEventsForDate(day);

		// Always store the day's bookings for time slot filtering
		setSelectedDayBookings(dayBookings);

		// Clear selected time slot if it's no longer available
		if (selectedTimeSlot && dayBookings.length > 0) {
			const bookedTimes = dayBookings
				.map((booking) => {
					if (!booking || !booking.start_time) return null;
					const startTime = new Date(booking.start_time);
					// Convert to local time
					const hours = startTime.getHours().toString().padStart(2, '0');
					const minutes = startTime.getMinutes().toString().padStart(2, '0');
					return `${hours}:${minutes}`;
				})
				.filter(Boolean);

			if (bookedTimes.includes(selectedTimeSlot)) {
				setSelectedTimeSlot('');
			}
		}

		if (dayBookings.length > 0 || dayClasses.length > 0) {
			// Show booking details modal with both bookings and classes
			setShowBookingDetails(true);
		} else {
			// Show booking creation modal
			setShowBookingModal(true);
		}
	};

	const getBookingsForDate = (day: number) => {
		if (!bookings || !Array.isArray(bookings)) {
			return [];
		}

		// Create the target date for comparison
		const targetDate = new Date(currentYear, currentMonth, day);
		const targetDateStr = targetDate.toLocaleDateString();

		return bookings.filter((booking) => {
			if (
				!booking ||
				!booking.start_time ||
				!booking.status ||
				!booking.appointment_type
			) {
				return false;
			}

			// Only show real scheduled appointments (exclude async consultations)
			const realScheduledTypes = [
				'workshop',
				'private_class',
				'live_consultation',
			];
			if (!realScheduledTypes.includes(booking.appointment_type)) {
				return false;
			}

			// Use the same logic as admin dashboard - create Date object and compare local date strings
			const bookingStartTime = new Date(booking.start_time);
			const bookingDateStr = bookingStartTime.toLocaleDateString();

			return bookingDateStr === targetDateStr && booking.status !== 'cancelled';
		});
	};

	const getClassesForDate = (day: number) => {
		if (!classes || !Array.isArray(classes)) {
			return [];
		}

		const targetDate = new Date(currentYear, currentMonth, day);
		const dayOfWeek = targetDate
			.toLocaleDateString('en-US', { weekday: 'long' })
			.toLowerCase();

		return classes.filter((classItem) => {
			if (!classItem || !classItem.is_published) return false;

			// Check if class has sessions (new format)
			if (
				classItem.sessions &&
				Array.isArray(classItem.sessions) &&
				classItem.sessions.length > 0
			) {
				return classItem.sessions.some(
					(session) => session && session.day_of_week === dayOfWeek
				);
			}

			// Check old format (single day_of_week)
			return classItem.day_of_week === dayOfWeek;
		});
	};

	const getAllEventsForDate = (day: number) => {
		const dayBookings = getBookingsForDate(day);
		const dayClasses = getClassesForDate(day);
		return { bookings: dayBookings, classes: dayClasses };
	};

	const getAvailableTimeSlots = () => {
		if (!selectedDayBookings || !Array.isArray(selectedDayBookings)) {
			return timeSlots;
		}

		const bookedTimes = selectedDayBookings
			.map((booking) => {
				if (!booking || !booking.start_time) return null;
				const startTime = new Date(booking.start_time);
				// Extract local time in 24-hour format to match timeSlots format
				const hours = startTime.getHours().toString().padStart(2, '0');
				const minutes = startTime.getMinutes().toString().padStart(2, '0');
				return `${hours}:${minutes}`;
			})
			.filter(Boolean);

		const availableSlots = timeSlots.filter(
			(slot) => !bookedTimes.includes(slot)
		);

		return availableSlots;
	};

	const handleInputChange = (field: string, value: string | number) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
	};

	const handleSubmitBooking = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!selectedDate || !endDate || !selectedTimeSlot) return;

		try {
			setLoading(true);

			const bookingsToCreate = [];
			const currentDate = new Date(selectedDate);
			const finalDate = new Date(endDate);

			// Create bookings for each day in the range
			while (currentDate <= finalDate) {
				const startDateTime = new Date(currentDate);
				const [hours, minutes] = selectedTimeSlot.split(':').map(Number);
				startDateTime.setUTCHours(hours, minutes, 0, 0);

				const endDateTime = new Date(startDateTime);
				endDateTime.setMinutes(endDateTime.getMinutes() + formData.duration);

				const bookingData: CreateBookingData = {
					appointment_type: bookingType,
					full_name: formData.full_name,
					email: formData.email,
					phone_number: formData.phone_number || undefined,
					start_time: startDateTime.toISOString(),
					end_time: endDateTime.toISOString(),
					notes: formData.notes || undefined,
					user_id: user?.id ? parseInt(user.id) : undefined,
				};

				bookingsToCreate.push(bookingData);
				currentDate.setDate(currentDate.getDate() + 1);
			}

			// Create all bookings
			for (const booking of bookingsToCreate) {
				await bookingService.createBooking(booking);
			}

			// Close modal first
			setShowBookingModal(false);
			setSelectedDate(null);
			setEndDate(null);
			setSelectedTimeSlot('');
			setSelectedDayBookings([]);

			// Reset form
			setFormData({
				full_name: user?.name || '',
				email: user?.email || '',
				phone_number: '',
				notes: '',
				duration: 60,
			});

			// Refresh bookings after modal is closed
			await fetchBookings();

			// Show success dialog
			const dayCount = bookingsToCreate.length;
			setDialogMessage(
				`Your ${
					dayCount === 1 ? 'booking has' : `${dayCount} bookings have`
				} been created successfully! You will receive confirmation emails shortly.`
			);
			setShowSuccessDialog(true);
		} catch (error) {
			console.error('Error creating booking:', error);
			setDialogMessage(
				'Error creating booking. Please try again or contact support if the problem persists.'
			);
			setShowErrorDialog(true);
		} finally {
			setLoading(false);
		}
	};

	const renderCalendarDays = () => {
		const days = [];
		const today = new Date();
		today.setHours(0, 0, 0, 0);

		// Empty cells for days before month starts
		for (let i = 0; i < firstDayWeekday; i++) {
			days.push(
				<div
					key={`empty-${i}`}
					className='h-16'
				></div>
			);
		}

		// Days of the month
		for (let day = 1; day <= daysInMonth; day++) {
			const date = new Date(currentYear, currentMonth, day);
			const isToday = date.toDateString() === today.toDateString();
			const isPast = date < today;
			const isOpen = !isPast && OPEN_WEEKDAYS.includes(date.getDay());
			const { bookings: dayBookings, classes: dayClasses } =
				getAllEventsForDate(day);
			const totalEvents = dayBookings.length + dayClasses.length;

			days.push(
				<motion.div
					key={day}
					whileHover={!isPast ? { scale: 1.05 } : {}}
					className={`h-16 border border-gray-200 rounded-lg cursor-pointer relative p-1 transition-all ${
						isPast
							? 'bg-gray-100 cursor-not-allowed'
							: isOpen
							? 'bg-green-50 border-green-200 hover:bg-primary-50 hover:border-primary-300'
							: 'bg-white hover:bg-primary-50 hover:border-primary-300'
					} ${isToday ? 'ring-2 ring-primary-500' : ''}`}
					aria-label={`${date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}${
						isPast ? ', past' : isOpen ? ', open for booking' : ', closed'
					}`}
					onClick={() => !isPast && handleDateClick(day)}
				>
					<div
						className={`text-sm font-medium ${
							isPast ? 'text-gray-400' : 'text-gray-900'
						}`}
					>
						{day}
					</div>
					{!isPast && totalEvents === 0 && (
						<div
							aria-hidden='true'
							className={`absolute bottom-1 left-1 text-[10px] ${
								isOpen ? 'text-green-700' : 'text-gray-400'
							}`}
						>
							{isOpen ? 'Open' : 'Closed'}
						</div>
					)}
					{totalEvents > 0 && (
						<div className='absolute bottom-1 left-1 right-1'>
							<div className='flex gap-1 flex-wrap'>
								{/* Show bookings */}
								{Array.isArray(dayBookings) &&
									dayBookings.length > 0 &&
									dayBookings.slice(0, 2).map((booking) =>
										booking &&
										booking.id &&
										booking.appointment_type &&
										booking.full_name ? (
											<div
												key={`booking-${booking.id}`}
												className={`w-2 h-2 rounded-full ${
													booking.appointment_type === 'workshop'
														? 'bg-green-500'
														: booking.appointment_type === 'private_class'
														? 'bg-purple-500'
														: booking.appointment_type === 'live_consultation'
														? 'bg-red-500'
														: 'bg-gray-500'
												}`}
												title={`Booking - ${booking.appointment_type.replace(
													'_',
													' '
												)}: ${booking.full_name}`}
											/>
										) : null
									)}
								{/* Show classes */}
								{Array.isArray(dayClasses) &&
									dayClasses.length > 0 &&
									dayClasses
										.slice(
											0,
											Math.max(
												0,
												2 -
													(Array.isArray(dayBookings) ? dayBookings.length : 0)
											)
										)
										.map((classItem) =>
											classItem && classItem.id && classItem.class_name ? (
												<div
													key={`class-${classItem.id}`}
													className='w-2 h-2 rounded-full bg-primary-500'
													title={`Class - ${classItem.class_name}: ${
														classItem.start_time || 'Schedule TBD'
													}`}
												/>
											) : null
										)}
								{totalEvents > 2 && (
									<div className='text-xs text-gray-500'>
										+{totalEvents - 2}
									</div>
								)}
							</div>
						</div>
					)}
				</motion.div>
			);
		}

		return days;
	};

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo route='/workshops' />
			{/* Hero Section */}
			<div className='relative h-80 overflow-hidden'>
				<div
					className='absolute inset-0 bg-cover bg-center'
					style={{
						backgroundImage: `url(${bannerImg})`,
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
							Book Your Training
						</h1>
						<p className='text-xl text-white/90 max-w-2xl mx-auto'>
							Schedule workshops and private classes with our experienced
							instructors
						</p>
					</motion.div>
				</div>
			</div>

			{/* Main Content */}
			<div className='max-w-7xl mx-auto px-4 py-12'>
				<div className='grid grid-cols-1 lg:grid-cols-4 gap-8'>
					{/* Calendar Section */}
					<div className='lg:col-span-3'>
						<motion.div
							initial={{ opacity: 0, y: 20 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.8, delay: 0.2 }}
							className='bg-white rounded-xl shadow-lg p-6'
						>
							{/* Calendar Header */}
							<div className='flex items-center justify-between mb-6'>
								<h2 className='text-2xl font-bold text-gray-900'>
									{monthNames[currentMonth]} {currentYear}
								</h2>
								<div className='flex gap-2'>
									<button
										onClick={() => navigateMonth('prev')}
										className='p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors'
									>
										<ChevronLeft className='w-5 h-5' />
									</button>
									<button
										onClick={() => navigateMonth('next')}
										className='p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors'
									>
										<ChevronRight className='w-5 h-5' />
									</button>
								</div>
							</div>

							{/* Calendar Grid */}
							<div className='grid grid-cols-7 gap-2 mb-4'>
								{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
									(day) => (
										<div
											key={day}
											className='h-8 flex items-center justify-center text-sm font-medium text-gray-500'
										>
											{day}
										</div>
									)
								)}
							</div>

							<div className='grid grid-cols-7 gap-2'>
								{renderCalendarDays()}
							</div>

							{/* Legend */}
							<div className='mt-6 flex flex-wrap gap-4'>
								<div className='flex items-center gap-2'>
									<div className='w-3 h-3 rounded bg-green-50 border border-green-200'></div>
									<span className='text-sm text-gray-600'>Open for booking</span>
								</div>
								<div className='flex items-center gap-2'>
									<div className='w-3 h-3 rounded-full bg-green-500'></div>
									<span className='text-sm text-gray-600'>
										Workshop Booking
									</span>
								</div>
								<div className='flex items-center gap-2'>
									<div className='w-3 h-3 rounded-full bg-purple-500'></div>
									<span className='text-sm text-gray-600'>
										Private Class Booking
									</span>
								</div>
								<div className='flex items-center gap-2'>
									<div className='w-3 h-3 rounded-full bg-red-500'></div>
									<span className='text-sm text-gray-600'>
										Live Consultation{' '}
										<span className='text-gray-400'>
											(one-on-one video Q&amp;A for E-Learning students)
										</span>
									</span>
								</div>
								<div className='flex items-center gap-2'>
									<div className='w-3 h-3 rounded-full bg-primary-500'></div>
									<span className='text-sm text-gray-600'>
										Recurring Class{' '}
										<span className='text-gray-400'>(our weekly in-person classes)</span>
									</span>
								</div>
							</div>
						</motion.div>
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
								Booking Information
							</h3>

							<div className='mb-4 p-3 bg-primary-50 rounded-lg'>
								<p className='text-sm text-primary-800'>
									<strong>How to book:</strong> pick a day marked Open, then choose
									a time. In the booking form you can change the date or book
									several days in a row. Use the arrows above the calendar to see
									other months. All times are Pacific Time.
								</p>
							</div>

							<div className='space-y-4'>
								<div>
									<h4 className='font-semibold text-gray-900 mb-2'>
										Workshop Sessions
									</h4>
									<p className='text-sm text-gray-600 mb-2'>
										Group training sessions for all skill levels
									</p>
									<ul className='text-sm text-gray-600 space-y-1'>
										<li>• Duration: Customizable</li>
										<li>• Group size: 8-12 students</li>
										<li>• All equipment provided</li>
									</ul>
								</div>

								<div>
									<h4 className='font-semibold text-gray-900 mb-2'>
										Private Classes
									</h4>
									<p className='text-sm text-gray-600 mb-2'>
										One-on-one personalized training
									</p>
									<ul className='text-sm text-gray-600 space-y-1'>
										<li>• Duration: Customizable</li>
										<li>• Specialized curriculum</li>
										<li>• Flexible scheduling</li>
									</ul>
								</div>

								<div className='pt-4 border-t border-gray-200'>
									<h4 className='font-semibold text-gray-900 mb-2'>Hours</h4>
									<div className='text-sm text-gray-600 space-y-1'>
										<div>Monday - Friday: 12PM - 8PM</div>
										<div>Saturday: Closed</div>
										<div>Sunday: Closed</div>
										<div className='text-gray-500'>All times Pacific Time</div>
									</div>
								</div>
							</div>
						</motion.div>
					</div>
				</div>
			</div>

			{/* Booking Modal */}
			<AnimatePresence>
				{showBookingModal && selectedDate && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
						onClick={(e) => {
							if (e.target === e.currentTarget) {
								setShowBookingModal(false);
								setSelectedDate(null);
								setEndDate(null);
								setSelectedDayBookings([]);
							}
						}}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className='bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto'
						>
							<div className='p-6'>
								<div className='flex items-center justify-between mb-6'>
									<h3 className='text-xl font-bold text-gray-900'>
										Book for {selectedDate.toLocaleDateString()}
									</h3>
									<button
										onClick={() => {
											setShowBookingModal(false);
											setSelectedDate(null);
											setEndDate(null);
											setSelectedDayBookings([]);
										}}
										className='text-gray-400 hover:text-gray-600'
									>
										<X className='w-6 h-6' />
									</button>
								</div>

								<form
									onSubmit={handleSubmitBooking}
									className='space-y-4'
								>
									{/* Booking Type */}
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Session Type
										</label>
										<div className='grid grid-cols-2 gap-2'>
											<label
												className={`p-3 border rounded-lg cursor-pointer transition-colors ${
													bookingType === 'workshop'
														? 'border-primary-500 bg-primary-50'
														: 'border-gray-300'
												}`}
											>
												<input
													type='radio'
													name='bookingType'
													value='workshop'
													checked={bookingType === 'workshop'}
													onChange={(e) =>
														setBookingType(
															e.target.value as 'workshop' | 'private_class'
														)
													}
													className='sr-only'
												/>
												<div className='text-center'>
													<div className='font-medium'>Workshop</div>
													<div className='text-xs text-gray-500'>
														Group session
													</div>
												</div>
											</label>
											<label
												className={`p-3 border rounded-lg cursor-pointer transition-colors ${
													bookingType === 'private_class'
														? 'border-primary-500 bg-primary-50'
														: 'border-gray-300'
												}`}
											>
												<input
													type='radio'
													name='bookingType'
													value='private_class'
													checked={bookingType === 'private_class'}
													onChange={(e) =>
														setBookingType(
															e.target.value as 'workshop' | 'private_class'
														)
													}
													className='sr-only'
												/>
												<div className='text-center'>
													<div className='font-medium'>Private</div>
													<div className='text-xs text-gray-500'>1-on-1</div>
												</div>
											</label>
										</div>
									</div>

									{/* Date Range Picker */}
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											<Calendar className='w-4 h-4 inline mr-1' />
											Select Date Range
										</label>
										<div className='grid grid-cols-2 gap-2'>
											<div>
												<label className='block text-xs text-gray-500 mb-1'>
													Start Date
												</label>
												<input
													type='date'
													value={
														selectedDate
															? selectedDate.toISOString().split('T')[0]
															: ''
													}
													onChange={(e) => {
														if (e.target.value) {
															const newDate = new Date(
																e.target.value + 'T00:00:00'
															);
															setSelectedDate(newDate);
															// Auto-set end date to same day if not set
															if (!endDate) {
																setEndDate(newDate);
															}
														}
													}}
													min={new Date().toISOString().split('T')[0]}
													className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
													required
												/>
											</div>
											<div>
												<label className='block text-xs text-gray-500 mb-1'>
													End Date
												</label>
												<input
													type='date'
													value={
														endDate ? endDate.toISOString().split('T')[0] : ''
													}
													onChange={(e) => {
														if (e.target.value) {
															const newEndDate = new Date(
																e.target.value + 'T00:00:00'
															);
															setEndDate(newEndDate);
														}
													}}
													min={
														selectedDate
															? selectedDate.toISOString().split('T')[0]
															: new Date().toISOString().split('T')[0]
													}
													className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
													required
												/>
											</div>
										</div>
										{selectedDate && endDate && selectedDate < endDate && (
											<p className='text-sm text-primary-600 mt-1'>
												📅 Multi-day booking:{' '}
												{Math.ceil(
													(endDate.getTime() - selectedDate.getTime()) /
														(1000 * 60 * 60 * 24)
												) + 1}{' '}
												days
											</p>
										)}
									</div>

									{/* Time Slot */}
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											<Clock className='w-4 h-4 inline mr-1' />
											Time Slot (Pacific Time)
										</label>
										<select
											value={selectedTimeSlot}
											onChange={(e) => setSelectedTimeSlot(e.target.value)}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
											required
										>
											<option value=''>Select a time</option>
											{getAvailableTimeSlots().map((time) => (
												<option
													key={time}
													value={time}
												>
													{formatTime(time)}
												</option>
											))}
										</select>
										{selectedDayBookings && selectedDayBookings.length > 0 && (
											<p className='text-sm text-amber-600 mt-1'>
												⚠️ Some time slots are unavailable due to existing
												bookings
											</p>
										)}
									</div>

									{/* Duration */}
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											Duration (minutes)
										</label>
										<select
											value={formData.duration}
											onChange={(e) =>
												handleInputChange('duration', parseInt(e.target.value))
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
										>
											<option value={60}>60 minutes</option>
											<option value={90}>90 minutes</option>
											<option value={120}>120 minutes (2 hours)</option>
											<option value={150}>150 minutes (2.5 hours)</option>
											<option value={180}>180 minutes (3 hours)</option>
											<option value={240}>240 minutes (4 hours)</option>
											<option value={300}>300 minutes (5 hours)</option>
											<option value={360}>360 minutes (6 hours)</option>
										</select>
									</div>

									{/* Full Name */}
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
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
											required
										/>
									</div>

									{/* Email */}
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
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
											required
										/>
									</div>

									{/* Phone Number */}
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											<Phone className='w-4 h-4 inline mr-1' />
											Phone Number (Optional)
										</label>
										<input
											type='tel'
											value={formData.phone_number}
											onChange={(e) =>
												handleInputChange('phone_number', e.target.value)
											}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
										/>
									</div>

									{/* Notes */}
									<div>
										<label className='block text-sm font-medium text-gray-700 mb-2'>
											<MessageSquare className='w-4 h-4 inline mr-1' />
											Notes (Optional)
										</label>
										<textarea
											value={formData.notes}
											onChange={(e) =>
												handleInputChange('notes', e.target.value)
											}
											rows={3}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
											placeholder='Any special requirements or questions...'
										/>
									</div>

									{/* Submit Button */}
									<div className='flex gap-3 pt-4'>
										<button
											type='button'
											onClick={() => {
												setShowBookingModal(false);
												setSelectedDate(null);
												setEndDate(null);
												setSelectedDayBookings([]);
											}}
											className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
										>
											Cancel
										</button>
										<button
											type='submit'
											disabled={loading}
											className='flex-1 px-4 py-2 btn-primary rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
										>
											{loading ? 'Booking...' : 'Book Session'}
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
				title='Booking Confirmed'
				message={dialogMessage}
				confirmText='Great!'
				cancelText=''
				onConfirm={() => setShowSuccessDialog(false)}
				onCancel={() => setShowSuccessDialog(false)}
				variant='info'
			/>

			{/* Error Dialog */}
			<ConfirmDialog
				isOpen={showErrorDialog}
				title='Booking Error'
				message={dialogMessage}
				confirmText='Try Again'
				cancelText='Close'
				onConfirm={() => setShowErrorDialog(false)}
				onCancel={() => setShowErrorDialog(false)}
				variant='danger'
			/>

			{/* Booking Details Modal */}
			<AnimatePresence>
				{showBookingDetails && selectedDate && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
						onClick={(e) => {
							if (e.target === e.currentTarget) {
								setShowBookingDetails(false);
								setSelectedDate(null);
								setSelectedDayBookings([]);
							}
						}}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className='bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto'
						>
							<div className='p-6'>
								<div className='flex items-center justify-between mb-6'>
									<h3 className='text-xl font-bold text-gray-900'>
										Schedule for {selectedDate.toLocaleDateString()}
									</h3>
									<button
										onClick={() => {
											setShowBookingDetails(false);
											setSelectedDate(null);
											setSelectedDayBookings([]);
										}}
										className='text-gray-400 hover:text-gray-600'
									>
										<X className='w-6 h-6' />
									</button>
								</div>

								{/* Recurring Classes for this day */}
								{(() => {
									const dayClasses = getClassesForDate(selectedDate.getDate());
									return Array.isArray(dayClasses) && dayClasses.length > 0;
								})() && (
									<div className='mb-6'>
										<h4 className='text-lg font-semibold text-gray-900 mb-3'>
											Recurring Classes
										</h4>
										<div className='space-y-3'>
											{(() => {
												const dayClasses = getClassesForDate(
													selectedDate.getDate()
												);
												if (
													!Array.isArray(dayClasses) ||
													dayClasses.length === 0
												) {
													return null;
												}

												return dayClasses.map((classItem) =>
													classItem && classItem.id && classItem.class_name ? (
														<div
															key={classItem.id}
															className='border border-primary-200 rounded-lg p-4 bg-primary-50'
														>
															<div className='flex items-center justify-between mb-3'>
																<div className='flex items-center gap-2'>
																	<div className='w-3 h-3 rounded-full bg-primary-500' />
																	<span className='font-medium text-gray-900'>
																		{classItem.class_name}
																	</span>
																</div>
																<span className='px-2 py-1 text-xs rounded-full bg-primary-100 text-primary-800 capitalize'>
																	{classItem.class_type?.replace('_', ' ') ||
																		'Class'}
																</span>
															</div>

															<div className='grid grid-cols-2 gap-4 text-sm'>
																<div>
																	<div className='text-gray-500'>
																		Instructor
																	</div>
																	<div className='font-medium'>
																		{classItem.instructor_name || 'TBD'}
																	</div>
																</div>
																<div>
																	<div className='text-gray-500'>Time</div>
																	<div className='font-medium'>
																		{(() => {
																			// Check if class has sessions (new format)
																			if (
																				classItem.sessions &&
																				Array.isArray(classItem.sessions) &&
																				classItem.sessions.length > 0
																			) {
																				const session = classItem.sessions[0]; // Use first session for display
																				if (
																					session &&
																					session.start_time &&
																					session.end_time
																				) {
																					return `${formatTime(
																						session.start_time
																					)} - ${formatTime(session.end_time)}`;
																				}
																			}
																			// Check old format (single start_time/end_time)
																			if (
																				classItem.start_time &&
																				classItem.end_time
																			) {
																				return `${formatTime(
																					classItem.start_time
																				)} - ${formatTime(classItem.end_time)}`;
																			}
																			return 'TBD';
																		})()}
																	</div>
																</div>
																<div>
																	<div className='text-gray-500'>Location</div>
																	<div className='font-medium'>
																		{classItem.location || 'TBD'}
																	</div>
																</div>
																<div>
																	<div className='text-gray-500'>Capacity</div>
																	<div className='font-medium'>
																		{classItem.current_enrollment || 0}/
																		{classItem.max_capacity || 'N/A'}
																	</div>
																</div>
															</div>

															<div className='mt-2 text-sm text-gray-600'>
																<strong>Focus:</strong>{' '}
																{classItem.skill_focus || 'General Training'}
															</div>

															{classItem.description && (
																<div className='mt-2 text-sm text-gray-600'>
																	{htmlToText(classItem.description)}
																</div>
															)}

															<div className='mt-3 pt-3 border-t border-gray-200'>
																<Link
																	to='/classes'
																	className='inline-flex items-center text-sm text-primary-600 hover:text-primary-700 font-medium'
																>
																	More info
																</Link>
															</div>
														</div>
													) : null
												);
											})()}
										</div>
									</div>
								)}

								{/* Existing Bookings List */}
								{Array.isArray(selectedDayBookings) &&
									selectedDayBookings.length > 0 && (
										<div className='mb-6'>
											<h4 className='text-lg font-semibold text-gray-900 mb-3'>
												Private Bookings
											</h4>
											<div className='space-y-4'>
												{selectedDayBookings.map((booking) => {
													if (
														!booking ||
														!booking.id ||
														!booking.start_time ||
														!booking.end_time
													) {
														return null;
													}

													const startTime = new Date(booking.start_time);
													const endTime = new Date(booking.end_time);

													return (
														<div
															key={booking.id}
															className='border border-gray-200 rounded-lg p-4'
														>
															<div className='flex items-center justify-between mb-3'>
																<div className='flex items-center gap-2'>
																	<div
																		className={`w-3 h-3 rounded-full ${
																			booking.appointment_type === 'workshop'
																				? 'bg-green-500'
																				: booking.appointment_type ===
																				  'private_class'
																				? 'bg-purple-500'
																				: booking.appointment_type ===
																				  'live_consultation'
																				? 'bg-red-500'
																				: 'bg-gray-500'
																		}`}
																	/>
																	<span className='font-medium text-gray-900 capitalize'>
																		{booking.appointment_type.replace('_', ' ')}
																	</span>
																</div>
																<span
																	className={`px-2 py-1 text-xs rounded-full ${
																		booking.status === 'scheduled'
																			? 'bg-primary-100 text-primary-800'
																			: booking.status === 'confirmed'
																			? 'bg-green-100 text-green-800'
																			: booking.status === 'cancelled'
																			? 'bg-red-100 text-red-800'
																			: 'bg-gray-100 text-gray-800'
																	}`}
																>
																	{booking.status}
																</span>
															</div>

															<div className='grid grid-cols-2 gap-4 text-sm'>
																<div>
																	<div className='text-gray-500'>Name</div>
																	<div className='font-medium'>
																		{booking.full_name}
																	</div>
																</div>
																<div>
																	<div className='text-gray-500'>Time</div>
																	<div className='font-medium'>
																		{startTime.toLocaleTimeString([], {
																			hour: '2-digit',
																			minute: '2-digit',
																		})}{' '}
																		-
																		{endTime.toLocaleTimeString([], {
																			hour: '2-digit',
																			minute: '2-digit',
																		})}
																	</div>
																</div>
																<div>
																	<div className='text-gray-500'>Email</div>
																	<div className='font-medium'>
																		{booking.email}
																	</div>
																</div>
																{booking.phone_number && (
																	<div>
																		<div className='text-gray-500'>Phone</div>
																		<div className='font-medium'>
																			{booking.phone_number}
																		</div>
																	</div>
																)}
															</div>

															{/* Notes are private and not displayed on public workshop calendar */}
														</div>
													);
												})}
											</div>
										</div>
									)}

								{/* Create New Booking Button */}
								<div className='flex gap-3 pt-4 border-t border-gray-200'>
									<button
										onClick={() => {
											setShowBookingDetails(false);
											setSelectedDayBookings([]);
										}}
										className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
									>
										Close
									</button>
									<button
										onClick={() => {
											setShowBookingDetails(false);
											// Don't clear selectedDayBookings - we need it for time slot filtering
											setShowBookingModal(true);
										}}
										className='flex-1 px-4 py-2 btn-primary rounded-lg transition-colors'
									>
										Create New Booking
									</button>
								</div>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
};

export default WorkshopsPage;
