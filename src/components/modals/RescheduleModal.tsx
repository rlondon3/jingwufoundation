import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Booking } from '../../services/bookingService';
import bookingService from '../../services/bookingService';

interface RescheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking;
  onReschedule: (newStartTime: Date, newEndTime: Date) => void;
}

const RescheduleModal: React.FC<RescheduleModalProps> = ({
  isOpen,
  onClose,
  booking,
  onReschedule
}) => {
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSelectedDate('');
      setSelectedTime('');
      setAvailableSlots([]);
      setError(null);
    }
  }, [isOpen]);

  // Generate time slots for consultation (9 AM to 5 PM, 30-minute intervals)
  const generateTimeSlots = () => {
    const slots = [];
    for (let hour = 9; hour < 17; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(time);
      }
    }
    return slots;
  };

  // Fetch available time slots for selected date
  const fetchAvailableSlots = async (date: string) => {
    if (!date) return;

    setLoadingSlots(true);
    setError(null);
    
    try {
      // For time slot checking, we just need to check the session duration, not the full period
      const duration = 60; // Both types use 60-minute sessions for scheduling purposes
      const availability = await bookingService.getAvailableTimeSlots(date, duration);
      
      // Convert available slots to time strings
      const availableTimes = availability.available_slots
        .filter(slot => slot.available)
        .map(slot => {
          const time = new Date(slot.time);
          return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        });
      
      setAvailableSlots(availableTimes);
    } catch (error) {
      console.error('Error fetching available slots:', error);
      setError('Failed to load available time slots. Please try again.');
      // Fallback to all possible slots
      setAvailableSlots(generateTimeSlots());
    } finally {
      setLoadingSlots(false);
    }
  };

  // Handle date selection
  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setSelectedTime('');
    fetchAvailableSlots(date);
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedDate || !selectedTime) {
      setError('Please select both date and time.');
      return;
    }

    // Create new date objects
    const [hours, minutes] = selectedTime.split(':').map(Number);
    const newStartTime = new Date(selectedDate);
    newStartTime.setHours(hours, minutes, 0, 0);
    
    const newEndTime = new Date(newStartTime);
    if (booking.appointment_type === 'intensive_mentorship') {
      // Intensive mentorship lasts for one month
      newEndTime.setMonth(newEndTime.getMonth() + 1);
    } else {
      // Live consultation lasts 60 minutes
      newEndTime.setMinutes(newEndTime.getMinutes() + 60);
    }

    // Check if the new time is at least 24 hours from now
    const now = new Date();
    const hoursUntilNewTime = (newStartTime.getTime() - now.getTime()) / (1000 * 60 * 60);
    
    if (hoursUntilNewTime < 24) {
      setError('Please select a time at least 24 hours from now.');
      return;
    }

    onReschedule(newStartTime, newEndTime);
  };

  // Get minimum date (tomorrow)
  const getMinDate = (): string => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  // Get maximum date (3 months from now)
  const getMaxDate = (): string => {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);
    return maxDate.toISOString().split('T')[0];
  };

  const currentStartTime = new Date(booking.start_time);
  const currentEndTime = new Date(booking.end_time);
  const sessionDuration = booking.appointment_type === 'intensive_mentorship' 
    ? `Monthly subscription (${currentStartTime.toLocaleDateString()} - ${currentEndTime.toLocaleDateString()})`
    : '60 minutes';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  Reschedule Consultation
                </h2>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Current booking info */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-2">Current Appointment</h3>
                <div className="text-sm text-gray-600 space-y-1">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>{currentStartTime.toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>
                      {currentStartTime.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })} ({sessionDuration})
                    </span>
                  </div>
                </div>
              </div>

              {/* Reschedule form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
                    New Date
                  </label>
                  <input
                    type="date"
                    id="date"
                    value={selectedDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    min={getMinDate()}
                    max={getMaxDate()}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="time" className="block text-sm font-medium text-gray-700 mb-2">
                    New Time
                  </label>
                  {selectedDate && (
                    <>
                      {loadingSlots ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div>
                          <span className="ml-2 text-sm text-gray-600">Loading available times...</span>
                        </div>
                      ) : availableSlots.length > 0 ? (
                        <select
                          id="time"
                          value={selectedTime}
                          onChange={(e) => setSelectedTime(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        >
                          <option value="">Select a time</option>
                          {availableSlots.map((time) => (
                            <option key={time} value={time}>
                              {time}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="text-sm text-gray-500 py-2">
                          No available time slots for this date. Please select a different date.
                        </div>
                      )}
                    </>
                  )}
                  {!selectedDate && (
                    <div className="text-sm text-gray-500 py-2">
                      Please select a date first
                    </div>
                  )}
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm">{error}</span>
                  </div>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-blue-700">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm font-medium">Important</span>
                  </div>
                  <p className="text-sm text-blue-600 mt-1">
                    Consultations can only be rescheduled with at least 24 hours notice.
                    {booking.appointment_type === 'intensive_mentorship' 
                      ? ' Rescheduling will move your entire monthly subscription period.'
                      : ` Session duration: ${sessionDuration}`
                    }
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!selectedDate || !selectedTime || loadingSlots}
                    className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Reschedule
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default RescheduleModal;