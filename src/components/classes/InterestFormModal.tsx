import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Class } from '../../services/classService';
import bookingService from '../../services/bookingService';
import type { CreateBookingData } from '../../services/bookingService';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';

interface InterestFormModalProps {
	isOpen: boolean;
	onClose: () => void;
	classItem: Class;
	onSubmit: (data: {
		name: string;
		email: string;
		phone?: string;
	}) => Promise<void>;
}

const InterestFormModal: React.FC<InterestFormModalProps> = ({
	isOpen,
	onClose,
	classItem,
	onSubmit,
}) => {
	const { user } = useAuth();
	const [formData, setFormData] = useState({
		name: user?.name || '',
		email: user?.email || '',
		phone: '',
	});
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [isSuccess, setIsSuccess] = useState(false);
	const [currentDate, setCurrentDate] = useState(new Date());
	const [selectedDate, setSelectedDate] = useState<Date | null>(null);

	// Calendar navigation
	const currentMonth = currentDate.getMonth();
	const currentYear = currentDate.getFullYear();
	const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
	const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
	const firstDayWeekday = firstDayOfMonth.getDay();
	const daysInMonth = lastDayOfMonth.getDate();
	const today = new Date();
	today.setHours(0, 0, 0, 0);

	const monthNames = [
		'January', 'February', 'March', 'April', 'May', 'June',
		'July', 'August', 'September', 'October', 'November', 'December',
	];

	// Check if a specific date has the class
	const hasClassOnDate = (day: number) => {
		if (!classItem) return false;
		
		const targetDate = new Date(currentYear, currentMonth, day);
		const dayOfWeek = targetDate
			.toLocaleDateString('en-US', { weekday: 'long' })
			.toLowerCase();

		// Check if class has sessions (new format)
		if (classItem.sessions && Array.isArray(classItem.sessions) && classItem.sessions.length > 0) {
			return classItem.sessions.some(
				(session) => session && session.day_of_week === dayOfWeek
			);
		}

		// Check old format (single day_of_week)
		return classItem.day_of_week === dayOfWeek;
	};

	/** The class's times on a given date: that day's session, else the class's one time */
	const timesOn = (date: Date) => {
		const weekday = date.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
		const session = classItem?.sessions?.find((x) => x && x.day_of_week === weekday);
		return {
			start: session?.start_time || classItem?.start_time || null,
			end: session?.end_time || classItem?.end_time || null,
		};
	};
	/** "18:30:00" → "6:30 PM" */
	const clock = (time: string) => {
		const [h, m] = time.split(':').map(Number);
		return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
	};

	// Choosing a date only selects it; the Book button sends the form
	const handleDateClick = (day: number) => {
		if (!classItem || isSubmitting) return;
		const date = new Date(currentYear, currentMonth, day);
		if (date < today || !hasClassOnDate(day)) return;
		setSelectedDate(date);
		setError(null);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!classItem || isSubmitting) return;
		setError(null);
		if (!selectedDate) {
			setError('Choose a date for your free class on the calendar.');
			return;
		}

		setIsSubmitting(true);
		try {
			// Check if user has already booked a free class
			try {
				const { hasFreeClass } = await bookingService.checkFreeClassExists(formData.email);
				if (hasFreeClass) {
					setError("You've previously booked a free class. Were you looking to sign up for regular classes instead?");
					return;
				}
			} catch (checkError) {
				console.warn('Could not check existing free class, proceeding with booking:', checkError);
			}

			// That day's class time; 10:00 for an hour if the class has none
			const { start, end } = timesOn(selectedDate);
			const at = (time: string) => {
				const [h, m] = time.split(':');
				const d = new Date(selectedDate);
				d.setHours(parseInt(h), parseInt(m), 0, 0);
				return d;
			};
			const startDateTime = at(start || '10:00');
			let endDateTime = end ? at(end) : new Date(startDateTime.getTime() + 60 * 60 * 1000);
			if (endDateTime <= startDateTime) endDateTime = new Date(startDateTime.getTime() + 60 * 60 * 1000);

			const bookingData: CreateBookingData = {
				appointment_type: 'free_class',
				full_name: formData.name,
				email: formData.email,
				phone_number: formData.phone || undefined,
				start_time: startDateTime.toISOString(),
				end_time: endDateTime.toISOString(),
				notes: `Free week trial for ${classItem.class_name}`,
				user_id: undefined,
			};

			await bookingService.createBooking(bookingData);

			setIsSuccess(true);
			setTimeout(() => {
				onClose();
				setIsSuccess(false);
				setSelectedDate(null);
				setFormData({ name: user?.name || '', email: user?.email || '', phone: '' });
			}, 2000);
		} catch (error: any) {
			console.error('Error creating booking:', error);
			setError(error.response?.data?.error || error.message || 'Failed to book class. Please try again.');
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleClose = () => {
		onClose();
		setFormData({ name: user?.name || '', email: user?.email || '', phone: '' });
		setError(null);
		setIsSuccess(false);
		setSelectedDate(null);
	};

	// Calendar navigation functions
	const navigateMonth = (direction: 'prev' | 'next') => {
		setCurrentDate(prev => {
			const newDate = new Date(prev);
			if (direction === 'prev') {
				newDate.setMonth(newDate.getMonth() - 1);
			} else {
				newDate.setMonth(newDate.getMonth() + 1);
			}
			return newDate;
		});
	};

	// Render calendar days
	const renderCalendarDays = () => {
		const days = [];

		// Empty days for proper alignment
		for (let i = 0; i < firstDayWeekday; i++) {
			days.push(<div key={`empty-${i}`} className="h-12"></div>);
		}

		// Days of the month
		for (let day = 1; day <= daysInMonth; day++) {
			const date = new Date(currentYear, currentMonth, day);
			const isToday = date.toDateString() === today.toDateString();
			const isPast = date < today;
			const hasClass = hasClassOnDate(day);
			const isClickable = !isPast && hasClass;
			const isSelected = !!selectedDate && date.toDateString() === selectedDate.toDateString();

			days.push(
				<motion.div
					key={day}
					whileHover={isClickable ? { scale: 1.05 } : {}}
					role={isClickable ? 'button' : undefined}
					aria-pressed={isClickable ? isSelected : undefined}
					className={`h-12 border border-gray-200 rounded-lg cursor-pointer relative p-1 transition-all flex items-center justify-center ${
						isPast
							? 'bg-gray-100 cursor-not-allowed'
							: isSelected
							? 'bg-primary-600 border-primary-700 [&_*]:!text-white'
							: hasClass
							? 'bg-primary-50 hover:bg-primary-100 border-primary-300'
							: 'bg-gray-50 cursor-not-allowed'
					} ${isToday ? 'ring-2 ring-primary-500' : ''}`}
					onClick={() => isClickable && handleDateClick(day)}
				>
					<div
						className={`text-sm font-medium ${
							isPast 
								? 'text-gray-400' 
								: hasClass 
								? 'text-primary-800' 
								: 'text-gray-400'
						}`}
					>
						{day}
					</div>
					{hasClass && !isPast && (
						<div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
							<div className="w-2 h-2 rounded-full bg-primary-500" />
						</div>
					)}
				</motion.div>
			);
		}

		return days;
	};

	if (!isOpen) return null;

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'>
			<div className='bg-white rounded-lg w-4/5 max-w-4xl max-h-[90vh] overflow-y-auto'>
				{/* Header */}
				<div className='flex items-center justify-between p-6 border-b border-gray-200'>
					<h2 className='text-xl font-semibold text-gray-900'>
						Sign Up
					</h2>
					<button
						onClick={handleClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
					>
						<X className='w-6 h-6' />
					</button>
				</div>

				{/* Content */}
				<div className='p-6'>
					{isSuccess ? (
						<div className='text-center'>
							<div className='text-green-600 mb-4'>
								<svg
									className='w-16 h-16 mx-auto'
									fill='currentColor'
									viewBox='0 0 20 20'
								>
									<path
										fillRule='evenodd'
										d='M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z'
										clipRule='evenodd'
									/>
								</svg>
							</div>
							<h3 className='text-lg font-medium text-gray-900 mb-2'>
								Sign Up Complete!
							</h3>
							<p className='text-gray-600'>
								Thank you for signing up for{' '}
								<strong>{classItem.class_name}</strong>. We'll contact you with
								details for your free week of classes.
							</p>
						</div>
					) : (
						<>
							<div className='mb-6'>
								<h3 className='text-lg font-medium text-gray-900 mb-2'>
									{classItem.class_name}
								</h3>
								<p className='text-gray-600'>
									Sign up for 1 week of free class. We'll contact you
									to answer any questions.
								</p>
							</div>

							{error && (
								<div className='mb-4 p-3 bg-red-50 border border-red-200 rounded-lg'>
									<p className='text-red-700 text-sm'>{error}</p>
								</div>
							)}

							<form
								onSubmit={handleSubmit}
								className='space-y-4'
							>
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-2'>
										Full Name *
									</label>
									<input
										type='text'
										value={formData.name}
										onChange={(e) =>
											setFormData((prev) => ({ ...prev, name: e.target.value }))
										}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
										required
										disabled={isSubmitting}
									/>
								</div>

								<div>
									<label className='block text-sm font-medium text-gray-700 mb-2'>
										Email Address *
									</label>
									<input
										type='email'
										value={formData.email}
										onChange={(e) =>
											setFormData((prev) => ({
												...prev,
												email: e.target.value,
											}))
										}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
										required
										disabled={isSubmitting}
									/>
								</div>

								<div>
									<label className='block text-sm font-medium text-gray-700 mb-2'>
										Phone Number (Optional)
									</label>
									<input
										type='tel'
										value={formData.phone}
										onChange={(e) =>
											setFormData((prev) => ({
												...prev,
												phone: e.target.value,
											}))
										}
										className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500'
										disabled={isSubmitting}
									/>
								</div>

								{/* Calendar Section */}
								<div>
									<label className='block text-sm font-medium text-gray-700 mb-2'>
										Choose Your Free Class Date *
									</label>
									
									{/* Calendar */}
									<div className='border border-gray-300 rounded-lg p-4'>
										{/* Calendar Header */}
										<div className='flex items-center justify-between mb-4'>
											<button
												type='button'
												onClick={() => navigateMonth('prev')}
												className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
												disabled={isSubmitting}
											>
												<ChevronLeft className='w-5 h-5' />
											</button>
											<h3 className='text-lg font-semibold'>
												{monthNames[currentMonth]} {currentYear}
											</h3>
											<button
												type='button'
												onClick={() => navigateMonth('next')}
												className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
												disabled={isSubmitting}
											>
												<ChevronRight className='w-5 h-5' />
											</button>
										</div>

										{/* Weekday Headers */}
										<div className='grid grid-cols-7 gap-1 mb-2'>
											{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
												<div key={day} className='h-8 flex items-center justify-center text-sm font-medium text-gray-500'>
													{day}
												</div>
											))}
										</div>

										{/* Calendar Grid */}
										<div className='grid grid-cols-7 gap-1'>
											{renderCalendarDays()}
										</div>

										{/* Legend */}
										<div className='mt-4 flex items-center gap-4 text-sm text-gray-600'>
											<div className='flex items-center gap-2'>
												<div className='w-3 h-3 rounded-full bg-primary-500'></div>
												<span>Available class dates</span>
											</div>
											<div className='flex items-center gap-2'>
												<div className='w-3 h-3 rounded bg-gray-200'></div>
												<span>No class available</span>
											</div>
										</div>
									</div>
								</div>

								<div>
									<label htmlFor='free-class-date' className='block text-sm font-medium text-gray-700 mb-2'>
										Your Class Date *
									</label>
									<input
										id='free-class-date'
										type='text'
										readOnly
										value={
											selectedDate
												? selectedDate.toLocaleDateString('en-US', {
														weekday: 'long',
														month: 'long',
														day: 'numeric',
														year: 'numeric',
												  })
												: ''
										}
										placeholder='Choose a date on the calendar'
										className='w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-900'
									/>
									{selectedDate && timesOn(selectedDate).start && (
										<p className='mt-1 text-sm text-gray-600'>
											Class time: {clock(timesOn(selectedDate).start!)}
											{timesOn(selectedDate).end && <> – {clock(timesOn(selectedDate).end!)}</>} (Pacific)
										</p>
									)}
								</div>

								<div className='flex gap-3 pt-4'>
									<button
										type='button'
										onClick={handleClose}
										className='flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors'
										disabled={isSubmitting}
									>
										Cancel
									</button>
									<button
										type='submit'
										className='flex-1 px-4 py-2 bg-primary-800 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-60'
										disabled={isSubmitting}
									>
										{isSubmitting ? 'Booking…' : 'Book Free Class'}
									</button>
								</div>
							</form>
						</>
					)}
				</div>
			</div>
		</div>
	);
};

export default InterestFormModal;
