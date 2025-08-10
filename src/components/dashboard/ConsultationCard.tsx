import React, { useState, useEffect } from 'react';
import { Calendar, Clock, FileText, Video, Phone, Edit3, XCircle, AlertTriangle, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Booking } from '../../services/bookingService';
import bookingService from '../../services/bookingService';
import subscriptionService, { SubscriptionInfo } from '../../services/subscriptionService';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import RescheduleModal from '../modals/RescheduleModal';

interface ConsultationCardProps {
  booking: Booking;
  onBookingUpdated: () => void;
}

const ConsultationCard: React.FC<ConsultationCardProps> = ({ booking, onBookingUpdated }) => {
  const { showToast } = useToast();
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [loadingSubscription, setLoadingSubscription] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Fetch subscription data for intensive mentorship
  useEffect(() => {
    const fetchSubscription = async () => {
      if (booking.appointment_type === 'intensive_mentorship') {
        setLoadingSubscription(true);
        try {
          const subscriptionData = await subscriptionService.getSubscriptionByBookingId(booking.id);
          setSubscription(subscriptionData);
        } catch (error) {
          console.error('Error fetching subscription:', error);
          setSubscription(null);
        } finally {
          setLoadingSubscription(false);
        }
      }
    };

    fetchSubscription();
  }, [booking.id, booking.appointment_type]);

  const getBookingIcon = (appointmentType: string) => {
    switch (appointmentType) {
      case 'written_guidance':
        return <FileText className="w-5 h-5 text-blue-500" />;
      case 'video_review':
        return <Video className="w-5 h-5 text-orange-500" />;
      case 'live_consultation':
        return <Phone className="w-5 h-5 text-red-500" />;
      case 'intensive_mentorship':
        return <Phone className="w-5 h-5 text-indigo-500" />;
      default:
        return <FileText className="w-5 h-5 text-gray-500" />;
    }
  };

  const getBookingTypeLabel = (appointmentType: string) => {
    switch (appointmentType) {
      case 'written_guidance':
        return 'Written Q&A';
      case 'video_review':
        return 'Video Review';
      case 'live_consultation':
        return 'Live Consultation';
      case 'intensive_mentorship':
        return 'Intensive Mentorship';
      default:
        return appointmentType.replace('_', ' ');
    }
  };

  const getBookingColor = (appointmentType: string) => {
    switch (appointmentType) {
      case 'written_guidance':
        return 'border-blue-200 bg-blue-50';
      case 'video_review':
        return 'border-orange-200 bg-orange-50';
      case 'live_consultation':
        return 'border-red-200 bg-red-50';
      case 'intensive_mentorship':
        return 'border-indigo-200 bg-indigo-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  // Check if booking can be rescheduled (24+ hours notice for scheduled sessions)
  const canReschedule = (): boolean => {
    if (!['live_consultation', 'intensive_mentorship'].includes(booking.appointment_type)) {
      return false;
    }
    const startTime = new Date(booking.start_time);
    const now = new Date();
    const hoursUntilStart = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);
    return hoursUntilStart >= 24;
  };

  // Check if subscription can be cancelled
  const canCancelSubscription = (): boolean => {
    return booking.appointment_type === 'intensive_mentorship' && 
           subscription !== null && 
           subscription.status === 'active' && 
           !subscription.cancel_at_period_end;
  };

  const handleCancelSubscription = async () => {
    setIsUpdating(true);
    try {
      const result = await subscriptionService.cancelIntensiveMentorshipSubscription();
      showToast(result.message, 'success');
      
      // Refetch subscription data to get updated cancellation status
      try {
        const updatedSubscription = await subscriptionService.getSubscriptionByBookingId(booking.id);
        setSubscription(updatedSubscription);
      } catch (fetchError) {
        console.error('Error refetching subscription:', fetchError);
        // Fallback to local update if refetch fails
        setSubscription(prev => prev ? {
          ...prev,
          cancel_at_period_end: true
        } : null);
      }
      
      onBookingUpdated();
    } catch (error) {
      console.error('Failed to cancel subscription:', error);
      showToast('Failed to cancel subscription. Please try again.', 'error');
    } finally {
      setIsUpdating(false);
      setShowCancelConfirm(false);
    }
  };

  const handleReschedule = async (newStartTime: Date, newEndTime: Date) => {
    setIsUpdating(true);
    try {
      await bookingService.updateBooking(booking.id, {
        start_time: newStartTime.toISOString(),
        end_time: newEndTime.toISOString(),
        appointment_type: booking.appointment_type,
        full_name: booking.full_name,
        email: booking.email,
        phone_number: booking.phone_number,
        notes: booking.notes,
        user_id: booking.user_id
      });
      
      showToast('Consultation rescheduled successfully!', 'success');
      onBookingUpdated();
    } catch (error) {
      console.error('Failed to reschedule booking:', error);
      showToast('Failed to reschedule consultation. Please try again.', 'error');
    } finally {
      setIsUpdating(false);
      setShowRescheduleModal(false);
    }
  };

  // Check if booking can be deleted (only completed written guidance)
  const canDeleteBooking = (): boolean => {
    return booking.appointment_type === 'written_guidance' && booking.status === 'completed';
  };

  const handleDeleteBooking = async () => {
    setIsUpdating(true);
    try {
      await bookingService.deleteCompletedBooking(booking.id);
      showToast('Completed written guidance booking deleted successfully!', 'success');
      onBookingUpdated();
    } catch (error) {
      console.error('Failed to delete booking:', error);
      showToast('Failed to delete booking. Please try again.', 'error');
    } finally {
      setIsUpdating(false);
      setShowDeleteConfirm(false);
    }
  };

  const startTime = new Date(booking.start_time);
  const endTime = new Date(booking.end_time);
  const now = new Date();
  const hoursUntilStart = (startTime.getTime() - now.getTime()) / (1000 * 60 * 60);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`border rounded-lg p-4 ${getBookingColor(booking.appointment_type)}`}
      >
        <div className='flex items-start gap-4'>
          <div className='flex-shrink-0'>
            {getBookingIcon(booking.appointment_type)}
          </div>
          <div className='flex-1'>
            <div className='flex items-center justify-between mb-2'>
              <h3 className='font-semibold text-gray-900'>
                {getBookingTypeLabel(booking.appointment_type)}
              </h3>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 text-xs rounded-full ${
                  booking.status === 'scheduled' 
                    ? 'bg-blue-100 text-blue-800'
                    : booking.status === 'confirmed'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {booking.status}
                </span>
              </div>
            </div>
            
            <div className='grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-600 mb-3'>
              {/* Only show date for live consultation and intensive mentorship with valid years */}
              {['live_consultation', 'intensive_mentorship'].includes(booking.appointment_type) && (() => {
                const currentYear = new Date().getFullYear();
                const bookingYear = startTime.getFullYear();
                
                // For intensive mentorship, only show date if year matches current year
                if (booking.appointment_type === 'intensive_mentorship' && bookingYear !== currentYear) {
                  return null;
                }
                
                return (
                  <div className='flex items-center gap-2'>
                    <Calendar className='w-4 h-4' />
                    <span>
                      {booking.appointment_type === 'intensive_mentorship' 
                        ? `${startTime.toLocaleDateString()} - ${endTime.toLocaleDateString()}`
                        : startTime.toLocaleDateString()
                      }
                    </span>
                  </div>
                );
              })()}
              {booking.appointment_type === 'live_consultation' ? (
                <div className='flex items-center gap-2'>
                  <Clock className='w-4 h-4' />
                  <span>
                    {startTime.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })} - {endTime.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })} (60 min)
                  </span>
                </div>
              ) : booking.appointment_type === 'intensive_mentorship' ? (
                <div className='flex items-center gap-2'>
                  <Clock className='w-4 h-4' />
                  <span>Monthly subscription • Weekly 20-min calls</span>
                </div>
              ) : (
                <div className='flex items-center gap-2'>
                  <Clock className='w-4 h-4' />
                  <span>Response within 72 hours</span>
                </div>
              )}
            </div>

            {/* Subscription Status for Intensive Mentorship */}
            {booking.appointment_type === 'intensive_mentorship' && (
              <div className="mb-3 p-3 bg-white/60 rounded border">
                {loadingSubscription ? (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-indigo-500 border-t-transparent"></div>
                    <span>Loading subscription status...</span>
                  </div>
                ) : subscription ? (
                  <div className="text-sm">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900">Monthly Subscription</span>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        subscription.status === 'active' 
                          ? subscription.cancel_at_period_end
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {subscription.cancel_at_period_end ? 'Cancelling' : subscription.status}
                      </span>
                    </div>
                    {subscription.cancel_at_period_end && (
                      <div className="flex items-center gap-1 text-yellow-700 text-xs">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Subscription will not renew after {new Date(subscription.current_period_end).toLocaleDateString()}</span>
                      </div>
                    )}
                    <div className="text-xs text-gray-600">
                      Current period: {new Date(subscription.current_period_start).toLocaleDateString()} - {new Date(subscription.current_period_end).toLocaleDateString()}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-gray-600">
                    <span>Subscription information unavailable</span>
                  </div>
                )}
              </div>
            )}

            {booking.notes && (
              <div className='mb-3 p-3 bg-white/60 rounded border'>
                <p className='text-sm text-gray-700'>
                  <strong>Notes:</strong> {booking.notes}
                </p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2">
              {canReschedule() && (
                <button
                  onClick={() => setShowRescheduleModal(true)}
                  disabled={isUpdating}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Edit3 className="w-3 h-3" />
                  Reschedule
                </button>
              )}
              
              {/* Show cancel subscription button only if cancellation is allowed */}
              {canCancelSubscription() && (
                <button
                  onClick={() => setShowCancelConfirm(true)}
                  disabled={isUpdating}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <XCircle className="w-3 h-3" />
                  Cancel Subscription
                </button>
              )}

              {/* Show delete button for completed written guidance */}
              {canDeleteBooking() && (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={isUpdating}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-3 h-3" />
                  Delete
                </button>
              )}
              
              {/* Show cancellation status for intensive mentorship */}
              {booking.appointment_type === 'intensive_mentorship' && subscription && subscription.cancel_at_period_end && (
                <div className="flex items-center gap-1 px-3 py-1.5 text-xs bg-orange-100 text-orange-700 rounded-lg">
                  <AlertTriangle className="w-3 h-3" />
                  <span>Subscription will end on {new Date(subscription.current_period_end).toLocaleDateString()}</span>
                </div>
              )}

              {/* Show reschedule deadline warning */}
              {['live_consultation', 'intensive_mentorship'].includes(booking.appointment_type) && hoursUntilStart < 24 && hoursUntilStart > 0 && (
                <div className="flex items-center gap-1 px-3 py-1.5 text-xs bg-yellow-100 text-yellow-700 rounded-lg">
                  <AlertTriangle className="w-3 h-3" />
                  <span>Cannot reschedule (less than 24h notice)</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Subscription Cancellation Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showCancelConfirm}
        title="Cancel Intensive Mentorship"
        message="Are you sure you want to cancel your Intensive Mentorship subscription? You will retain access until the end of your current billing period and will not be charged again."
        confirmText="Cancel Subscription"
        cancelText="Keep Subscription"
        variant="warning"
        onConfirm={handleCancelSubscription}
        onCancel={() => setShowCancelConfirm(false)}
      />

      {/* Booking Deletion Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Completed Booking"
        message="Are you sure you want to delete this completed written guidance booking? This action cannot be undone, but your messages will remain in your message history."
        confirmText="Delete Booking"
        cancelText="Keep Booking"
        variant="danger"
        onConfirm={handleDeleteBooking}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      {/* Reschedule Modal */}
      <RescheduleModal
        isOpen={showRescheduleModal}
        onClose={() => setShowRescheduleModal(false)}
        booking={booking}
        onReschedule={handleReschedule}
      />
    </>
  );
};

export default ConsultationCard;