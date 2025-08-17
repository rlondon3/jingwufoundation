import api from './api';

export interface SubscriptionInfo {
  id: string;
  stripe_subscription_id?: string;
  paypal_subscription_id?: string;
  subscription_type: 'intensive_mentorship' | 'ai_sifu';
  status: 'active' | 'inactive' | 'cancelled' | 'past_due';
  cancel_at_period_end: boolean;
  current_period_start: string;
  current_period_end: string;
  price_cents: number;
  metadata?: Record<string, any>;
}

class SubscriptionService {
  /**
   * Cancel an intensive mentorship subscription (following AI Sifu pattern)
   */
  async cancelIntensiveMentorshipSubscription(): Promise<{ 
    success: boolean; 
    message: string; 
    cancels_at?: string 
  }> {
    try {
      const response = await api.post('/subscriptions/cancel-intensive-mentorship');
      return response.data;
    } catch (error) {
      console.error('Error cancelling intensive mentorship subscription:', error);
      throw error;
    }
  }

  /**
   * Get user's active subscriptions
   */
  async getUserSubscriptions(): Promise<SubscriptionInfo[]> {
    try {
      const response = await api.get('/subscriptions');
      return response.data.subscriptions || [];
    } catch (error) {
      console.error('Error fetching user subscriptions:', error);
      return [];
    }
  }

  /**
   * Get subscription details by booking ID
   */
  async getSubscriptionByBookingId(bookingId: number): Promise<SubscriptionInfo | null> {
    try {
      const response = await api.get(`/subscriptions/booking/${bookingId}`);
      return response.data.subscription || null;
    } catch (error) {
      console.error('Error fetching subscription by booking ID:', error);
      return null;
    }
  }
}

const subscriptionService = new SubscriptionService();
export default subscriptionService;