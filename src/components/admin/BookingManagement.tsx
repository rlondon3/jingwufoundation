import React, { useState, useEffect } from 'react';
import {
	Calendar,
	Clock,
	User,
	Mail,
	Phone,
	Plus,
	Pencil,
	Trash2,
	Eye,
	Filter,
	Users,
} from 'lucide-react';
import { presenceService, Presence } from '../../services/presenceService';
import { motion, AnimatePresence } from 'framer-motion';
import bookingService, {
	Booking,
	CreateBookingData,
} from '../../services/bookingService';
import ConfirmDialog from '../ui/ConfirmDialog';

interface BookingManagementProps {
	className?: string;
}

const BookingManagement: React.FC<BookingManagementProps> = ({
	className = '',
}) => {
	const [bookings, setBookings] = useState<Booking[]>([]);
	const [loading, setLoading] = useState(false);
	const [showModal, setShowModal] = useState(false);
	const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>(
		'create'
	);
	const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
	const [filter, setFilter] = useState<
		'all' | 'scheduled' | 'confirmed' | 'completed' | 'cancelled'
	>('all');
	const [showDeleteDialog, setShowDeleteDialog] = useState(false);
	const [bookingToDelete, setBookingToDelete] = useState<Booking | null>(null);
	// Members online now / today; the list shown under the counts when one is clicked
	const [presence, setPresence] = useState<Presence | null>(null);
	const [showing, setShowing] = useState<'online' | 'today' | null>(null);

	useEffect(() => {
		let cancelled = false;
		const load = () =>
			presenceService
				.get()
				.then((p) => !cancelled && setPresence(p))
				.catch(() => {});
		load();
		const timer = window.setInterval(load, 60 * 1000);
		return () => {
			cancelled = true;
			window.clearInterval(timer);
		};
	}, []);

	const [formData, setFormData] = useState<CreateBookingData>({
		appointment_type: 'workshop',
		full_name: '',
		email: '',
		phone_number: '',
		start_time: '',
		end_time: '',
		notes: '',
	});

	useEffect(() => {
		fetchBookings();
	}, []);

	const fetchBookings = async () => {
		try {
			setLoading(true);
			// Get all bookings for admin view (includes all Q&A consultations)
			const allBookings = await bookingService.getAllBookings();
			setBookings(allBookings);
		} catch (error) {
			console.error('Error fetching bookings:', error);
		} finally {
			setLoading(false);
		}
	};

	const handleCreate = () => {
		setModalMode('create');
		setSelectedBooking(null);
		setFormData({
			appointment_type: 'workshop',
			full_name: '',
			email: '',
			phone_number: '',
			start_time: '',
			end_time: '',
			notes: '',
		});
		setShowModal(true);
	};

	const handleEdit = (booking: Booking) => {
		setModalMode('edit');
		setSelectedBooking(booking);
		setFormData({
			appointment_type: booking.appointment_type,
			full_name: booking.full_name,
			email: booking.email,
			phone_number: booking.phone_number || '',
			start_time: booking.start_time,
			end_time: booking.end_time,
			notes: booking.notes || '',
			user_id: booking.user_id,
		});
		setShowModal(true);
	};

	const handleView = (booking: Booking) => {
		setModalMode('view');
		setSelectedBooking(booking);
		setShowModal(true);
	};

	const handleDelete = (booking: Booking) => {
		setBookingToDelete(booking);
		setShowDeleteDialog(true);
	};

	const confirmDeleteBooking = async () => {
		if (!bookingToDelete) return;

		try {
			setLoading(true);
			await bookingService.deleteBooking(bookingToDelete.id);
			await fetchBookings(); // Refresh list
			setShowDeleteDialog(false);
			setBookingToDelete(null);
		} catch (error) {
			console.error('Error deleting booking:', error);
			// Handle error - maybe show an error dialog
		} finally {
			setLoading(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			setLoading(true);

			if (modalMode === 'create') {
				await bookingService.createBooking(formData);
			} else if (modalMode === 'edit' && selectedBooking) {
				await bookingService.updateBooking(selectedBooking.id, formData);
			}

			setShowModal(false);
			await fetchBookings();
		} catch (error) {
			console.error('Error saving booking:', error);
			alert('Error saving booking. Please try again.');
		} finally {
			setLoading(false);
		}
	};

	const filteredBookings = bookings.filter(
		(booking) => filter === 'all' || booking.status === filter
	);

	const getStatusColor = (status: string) => {
		switch (status) {
			case 'scheduled':
				return 'bg-blue-100 text-blue-800';
			case 'confirmed':
				return 'bg-green-100 text-green-800';
			case 'completed':
				return 'bg-gray-100 text-gray-800';
			case 'cancelled':
				return 'bg-red-100 text-red-800';
			case 'no_show':
				return 'bg-orange-100 text-orange-800';
			default:
				return 'bg-gray-100 text-gray-800';
		}
	};

	return (
		<div className={`bg-white rounded-xl shadow-lg p-4 sm:p-6 ${className}`}>
			<div className='flex items-center justify-between mb-6'>
				<div>
					<h3 className='text-xl font-bold text-gray-900'>
						Booking Management
					</h3>
				</div>
				<button
					onClick={handleCreate}
					className='flex items-center gap-2 px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors'
				>
					<Plus className='w-4 h-4' />
					New Booking
				</button>
			</div>

			{/* Members online: click a number to see who */}
			<div className='mb-6'>
				<div className='grid grid-cols-2 gap-3'>
					{(
						[
							['online', 'Active Online', 'Members on the site right now'],
							['today', 'Online Today', 'Members on the site since midnight (Pacific)'],
						] as const
					).map(([key, label, hint]) => {
						const count = presence ? presence[key].length : null;
						const open = showing === key;
						return (
							<button
								key={key}
								type='button'
								title={hint}
								onClick={() => setShowing(open ? null : key)}
								aria-expanded={open}
								aria-controls='presence-list'
								className={`text-left rounded-lg border px-4 py-3 transition-colors ${
									open ? 'border-primary-400 bg-primary-50' : 'border-gray-200 hover:bg-gray-50'
								}`}
							>
								<span className='flex items-center gap-2 text-sm text-gray-600'>
									{key === 'online' ? (
										<span className='w-2.5 h-2.5 rounded-full bg-green-500' aria-hidden='true' />
									) : (
										<Users className='w-4 h-4 text-gray-400' />
									)}
									{label}
								</span>
								<span className='block text-2xl font-bold text-gray-900 underline decoration-dotted underline-offset-4'>
									{count ?? '–'}
								</span>
							</button>
						);
					})}
				</div>
				{showing && presence && (
					<div id='presence-list' className='mt-3 border border-gray-200 rounded-lg max-h-64 overflow-y-auto'>
						{presence[showing].length === 0 ? (
							<p className='m-0 px-4 py-3 text-sm text-gray-500'>
								{showing === 'online' ? 'No members online right now.' : 'No members on the site yet today.'}
							</p>
						) : (
							<ul className='divide-y divide-gray-100'>
								{presence[showing].map((m) => {
									const mins = Math.round((Date.now() - new Date(m.last_seen_at).getTime()) / 60000);
									return (
										<li key={m.id} className='flex items-center justify-between gap-3 px-4 py-2 text-sm'>
											<span className='min-w-0'>
												<span className='block font-medium text-gray-900 truncate'>{m.name || m.username}</span>
												<span className='block text-gray-500 truncate'>{m.email}</span>
											</span>
											<span className='shrink-0 text-gray-500'>
												{mins < presence.online_minutes
													? 'Online now'
													: mins < 60
													? `${mins} min ago`
													: new Date(m.last_seen_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
											</span>
										</li>
									);
								})}
							</ul>
						)}
					</div>
				)}
			</div>

			{/* Filter */}
			<div className='flex items-center gap-2 mb-4'>
				<Filter className='w-4 h-4 text-gray-500' />
				<select
					value={filter}
					onChange={(e) => setFilter(e.target.value as any)}
					className='px-3 py-1 border border-gray-300 rounded-lg text-sm'
				>
					<option value='all'>All Bookings</option>
					<option value='scheduled'>Scheduled</option>
					<option value='confirmed'>Confirmed</option>
					<option value='completed'>Completed</option>
					<option value='cancelled'>Cancelled</option>
				</select>
				<span className='text-sm text-gray-500'>
					({filteredBookings.length}{' '}
					{filteredBookings.length === 1 ? 'booking' : 'bookings'})
				</span>
			</div>

			{/* Bookings List */}
			<div className='space-y-3 max-h-96 overflow-y-auto'>
				{loading ? (
					<div className='text-center py-8 text-gray-500'>
						Loading bookings...
					</div>
				) : filteredBookings.length === 0 ? (
					<div className='text-center py-8 text-gray-500'>
						No bookings found
					</div>
				) : (
					filteredBookings.map((booking) => {
						const startTime = new Date(booking.start_time);
						const endTime = new Date(booking.end_time);

						return (
							<div
								key={booking.id}
								className='border border-gray-200 rounded-lg p-4 hover:bg-gray-50'
							>
								<div className='flex items-center justify-between'>
									<div className='flex-1'>
										<div className='flex items-center gap-3 mb-2'>
											<div
												className={`w-3 h-3 rounded-full ${
													booking.appointment_type === 'workshop'
														? 'bg-green-500'
														: booking.appointment_type === 'private_class'
														? 'bg-purple-500'
														: booking.appointment_type === 'written_guidance'
														? 'bg-blue-500'
														: booking.appointment_type === 'video_review'
														? 'bg-orange-500'
														: booking.appointment_type === 'live_consultation'
														? 'bg-red-500'
														: booking.appointment_type === 'intensive_mentorship'
														? 'bg-indigo-500'
														: 'bg-gray-500'
												}`}
											/>
											<span className='font-medium text-gray-900'>
												{booking.full_name}
											</span>
											<span
												className={`px-2 py-1 text-xs rounded-full ${getStatusColor(
													booking.status
												)}`}
											>
												{booking.status}
											</span>
										</div>

										<div className='grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-sm text-gray-600'>
											<div className='flex items-center gap-1'>
												<Calendar className='w-4 h-4' />
												{startTime.toLocaleDateString()}
											</div>
											<div className='flex items-center gap-1'>
												<Clock className='w-4 h-4' />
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
											<div className='flex items-center gap-1 min-w-0'>
												<Mail className='w-4 h-4 shrink-0' />
												<span className='truncate'>{booking.email}</span>
											</div>
											<div className='flex items-center gap-1'>
												<User className='w-4 h-4' />
												{booking.appointment_type.replace('_', ' ')}
											</div>
										</div>
									</div>

									<div className='flex items-center gap-2'>
										<button
											onClick={() => handleView(booking)}
											className='p-2 text-gray-500 hover:text-blue-600 rounded-lg transition-colors'
											title='View details'
										>
											<Eye className='w-4 h-4' />
										</button>
										<button
											onClick={() => handleEdit(booking)}
											className='p-2 text-gray-500 hover:text-secondary-500 rounded-lg transition-colors'
											title='Edit booking'
										>
											<Pencil className='w-4 h-4' />
										</button>
										<button
											onClick={() => handleDelete(booking)}
											className='p-2 text-gray-500 hover:text-red-600 rounded-lg transition-colors'
											title='Delete booking'
										>
											<Trash2 className='w-4 h-4' />
										</button>
									</div>
								</div>
							</div>
						);
					})
				)}
			</div>

			{/* Modal */}
			<AnimatePresence>
				{showModal && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
						onClick={(e) => {
							if (e.target === e.currentTarget) setShowModal(false);
						}}
					>
						<motion.div
							initial={{ scale: 0.95, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.95, opacity: 0 }}
							className='bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto'
						>
							<div className='p-6'>
								<h3 className='text-xl font-bold text-gray-900 mb-4'>
									{modalMode === 'create'
										? 'Create New Booking'
										: modalMode === 'edit'
										? 'Edit Booking'
										: 'Booking Details'}
								</h3>

								{modalMode === 'view' && selectedBooking ? (
									<div className='space-y-4'>
										<div className='grid grid-cols-2 gap-4 text-sm'>
											<div>
												<label className='block text-gray-500'>Name</label>
												<div className='font-medium'>
													{selectedBooking.full_name}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>Type</label>
												<div className='font-medium capitalize'>
													{selectedBooking.appointment_type.replace('_', ' ')}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>Email</label>
												<div className='font-medium'>
													{selectedBooking.email}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>Phone</label>
												<div className='font-medium'>
													{selectedBooking.phone_number || 'N/A'}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>
													Start Time
												</label>
												<div className='font-medium'>
													{new Date(
														selectedBooking.start_time
													).toLocaleString()}
												</div>
											</div>
											<div>
												<label className='block text-gray-500'>End Time</label>
												<div className='font-medium'>
													{new Date(selectedBooking.end_time).toLocaleString()}
												</div>
											</div>
										</div>
										{selectedBooking.notes && (
											<div>
												<label className='block text-gray-500'>Notes</label>
												<div className='font-medium'>
													{selectedBooking.notes}
												</div>
											</div>
										)}
										<button
											onClick={() => setShowModal(false)}
											className='w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors'
										>
											Close
										</button>
									</div>
								) : (
									<form
										onSubmit={handleSubmit}
										className='space-y-4'
									>
										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Type
											</label>
											<select
												value={formData.appointment_type}
												onChange={(e) =>
													setFormData((prev) => ({
														...prev,
														appointment_type: e.target.value as any,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
												required
											>
												<option value='workshop'>Workshop</option>
												<option value='private_class'>Private Class</option>
												<option value='written_guidance'>Written Q&A</option>
												<option value='video_review'>Video Review</option>
												<option value='live_consultation'>Live Consultation</option>
												<option value='intensive_mentorship'>Intensive Mentorship</option>
											</select>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Full Name
											</label>
											<input
												type='text'
												value={formData.full_name}
												onChange={(e) =>
													setFormData((prev) => ({
														...prev,
														full_name: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
												required
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Email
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
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
												required
											/>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Phone
											</label>
											<input
												type='tel'
												value={formData.phone_number}
												onChange={(e) =>
													setFormData((prev) => ({
														...prev,
														phone_number: e.target.value,
													}))
												}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
											/>
										</div>

										<div className='grid grid-cols-2 gap-2'>
											<div>
												<label className='block text-sm font-medium text-gray-700 mb-1'>
													Start Time
												</label>
												<input
													type='datetime-local'
													value={
														formData.start_time
															? new Date(formData.start_time)
																	.toISOString()
																	.slice(0, 16)
															: ''
													}
													onChange={(e) => {
														const dateTime = new Date(e.target.value + ':00Z');
														setFormData((prev) => ({
															...prev,
															start_time: dateTime.toISOString(),
														}));
													}}
													className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
													required
												/>
											</div>
											<div>
												<label className='block text-sm font-medium text-gray-700 mb-1'>
													End Time
												</label>
												<input
													type='datetime-local'
													value={
														formData.end_time
															? new Date(formData.end_time)
																	.toISOString()
																	.slice(0, 16)
															: ''
													}
													onChange={(e) => {
														const dateTime = new Date(e.target.value + ':00Z');
														setFormData((prev) => ({
															...prev,
															end_time: dateTime.toISOString(),
														}));
													}}
													className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
													required
												/>
											</div>
										</div>

										<div>
											<label className='block text-sm font-medium text-gray-700 mb-1'>
												Notes
											</label>
											<textarea
												value={formData.notes}
												onChange={(e) =>
													setFormData((prev) => ({
														...prev,
														notes: e.target.value,
													}))
												}
												rows={3}
												className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500'
											/>
										</div>

										<div className='flex gap-3 pt-4'>
											<button
												type='button'
												onClick={() => setShowModal(false)}
												className='flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors'
											>
												Cancel
											</button>
											<button
												type='submit'
												disabled={loading}
												className='flex-1 px-4 py-2 btn-primary rounded-lg disabled:opacity-50 transition-colors'
											>
												{loading
													? 'Saving...'
													: modalMode === 'create'
													? 'Create'
													: 'Update'}
											</button>
										</div>
									</form>
								)}
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Delete Confirmation Dialog */}
			<ConfirmDialog
				isOpen={showDeleteDialog}
				title='Delete Booking'
				message={`Are you sure you want to delete the booking for ${bookingToDelete?.full_name}? This action cannot be undone.`}
				confirmText='Delete'
				cancelText='Cancel'
				variant='danger'
				onConfirm={confirmDeleteBooking}
				onCancel={() => {
					setShowDeleteDialog(false);
					setBookingToDelete(null);
				}}
			/>
		</div>
	);
};

export default BookingManagement;
