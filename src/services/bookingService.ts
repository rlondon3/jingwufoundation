import api from './api';

export interface Booking {
	id: number;
	booking_guid: string;
	appointment_type: 'workshop' | 'private_class' | 'written_guidance' | 'video_review' | 'live_consultation' | 'intensive_mentorship' | 'free_class';
	full_name: string;
	email: string;
	phone_number?: string;
	start_time: string;
	end_time: string;
	notes?: string;
	user_id?: number;
	status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
	created_at: string;
	updated_at: string;
	user_name?: string;
	user_email?: string;
}

export interface CreateBookingData {
	appointment_type: 'workshop' | 'private_class' | 'written_guidance' | 'video_review' | 'live_consultation' | 'intensive_mentorship' | 'free_class';
	full_name: string;
	email: string;
	phone_number?: string;
	start_time: string;
	end_time: string;
	notes?: string;
	user_id?: number;
}

export interface TimeSlot {
	time: string;
	available: boolean;
}

export interface AvailabilityResponse {
	date: string;
	duration: number;
	available_slots: TimeSlot[];
}

class BookingService {
	// Create a new booking
	async createBooking(bookingData: CreateBookingData): Promise<Booking> {
		try {
			const response = await api.post('/bookings', bookingData);
			return response.data.booking;
		} catch (error) {
			console.error('Error creating booking:', error);
			throw error;
		}
	}

	// Get booking by GUID (for confirmation pages)
	async getBookingByGuid(guid: string): Promise<Booking> {
		try {
			const response = await api.get(`/bookings/${guid}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching booking by GUID:', error);
			throw error;
		}
	}

	// Get available time slots for a date
	async getAvailableTimeSlots(
		date: string,
		duration: number = 60
	): Promise<AvailabilityResponse> {
		try {
			const response = await api.get(
				`/bookings/availability/${date}?duration=${duration}`
			);
			return response.data;
		} catch (error) {
			console.error('Error fetching available time slots:', error);
			throw error;
		}
	}

	// Get bookings by email (for users to view their bookings)
	async getBookingsByEmail(email: string): Promise<Booking[]> {
		try {
			const response = await api.get(`/bookings/email/${email}`);
			return response.data;
		} catch (error) {
			console.error('Error fetching bookings by email:', error);
			throw error;
		}
	}

	// Check if user has existing free class booking (public endpoint)
	async checkFreeClassExists(email: string): Promise<{ hasFreeClass: boolean }> {
		try {
			const response = await api.post('/bookings/check-free-class', { email });
			return response.data;
		} catch (error) {
			console.error('Error checking free class existence:', error);
			throw error;
		}
	}

	// Get user bookings (authenticated)
	async getUserBookings(userId: number): Promise<Booking[]> {
		try {
			const response = await api.get(`/users/${userId}/bookings`);
			return response.data;
		} catch (error) {
			console.error('Error fetching user bookings:', error);
			throw error;
		}
	}

	// Get all bookings (admin view - includes all Q&A consultations)
	async getAllBookings(): Promise<Booking[]> {
		try {
			const response = await api.get('/admin/bookings');
			return response.data; // Backend returns bookings directly, not wrapped
		} catch (error: any) {
			console.error('Error fetching all bookings:', error);
			console.error('Error details:', error.response?.data || error.message);
			// Return empty array if can't fetch bookings
			return [];
		}
	}

	// Get bookings by date range (for calendar view)
	async getBookingsByDateRange(
		startDate: string,
		endDate: string
	): Promise<Booking[]> {
		try {
			const response = await api.get(
				`/bookings/calendar?start=${startDate}&end=${endDate}`
			);
			return response.data.bookings;
		} catch (error: any) {
			console.error('Error fetching bookings by date range:', error);
			console.error('Error details:', error.response?.data || error.message);
			// Return empty array if can't fetch bookings
			return [];
		}
	}

	// Update booking
	async updateBooking(
		bookingId: number,
		updateData: Partial<CreateBookingData>
	): Promise<Booking> {
		try {
			const response = await api.put(`/bookings/${bookingId}`, updateData);
			return response.data.booking;
		} catch (error) {
			console.error('Error updating booking:', error);
			throw error;
		}
	}

	// Cancel booking
	async cancelBooking(bookingId: number): Promise<Booking> {
		try {
			const response = await api.put(`/bookings/${bookingId}/cancel`);
			return response.data.booking;
		} catch (error) {
			console.error('Error cancelling booking:', error);
			throw error;
		}
	}

	// Delete completed written guidance booking (user)
	async deleteCompletedBooking(bookingId: number): Promise<Booking> {
		try {
			const response = await api.delete(`/bookings/${bookingId}/completed`);
			return response.data.booking;
		} catch (error) {
			console.error('Error deleting completed booking:', error);
			throw error;
		}
	}

	// Delete booking (admin only)
	async deleteBooking(bookingId: number): Promise<Booking> {
		try {
			const response = await api.delete(`/admin/bookings/${bookingId}`);
			return response.data.booking;
		} catch (error) {
			console.error('Error deleting booking:', error);
			throw error;
		}
	}
}

const bookingService = new BookingService();
export default bookingService;
