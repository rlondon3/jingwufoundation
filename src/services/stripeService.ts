// Stripe Service - Frontend API calls for Stripe payments
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface CreateCheckoutData {
  price_id?: string;
  course_id: number;
  course_price?: number;
  success_url: string;
  cancel_url: string;
  mode: 'payment' | 'subscription';
}

interface CheckoutResponse {
  sessionId: string;
  url: string;
  orderId: number;
}

interface StripeOrder {
  id: number;
  user_id: number;
  course_id: number;
  order_status: string;
  payment_method: string;
  stripe_checkout_session_id: string;
  created_at: string;
  updated_at: string;
}

class StripeService {
  private getAuthToken(): string {
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No authentication token found');
    }
    return token;
  }

  private getHeaders() {
    return {
      'Authorization': `Bearer ${this.getAuthToken()}`,
      'Content-Type': 'application/json',
    };
  }

  // Create checkout session for course purchase
  async createCheckoutSession(checkoutData: CreateCheckoutData): Promise<CheckoutResponse> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/stripe/create-checkout`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(checkoutData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to create checkout session: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating checkout session:', error);
      throw error;
    }
  }

  // Create checkout session for course purchase with automatic price calculation
  async createCourseCheckout(courseId: number, coursePrice: number): Promise<CheckoutResponse> {
    try {
      const baseUrl = window.location.origin;
      const checkoutData: CreateCheckoutData = {
        course_id: courseId,
        course_price: coursePrice,
        success_url: `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&course_id=${courseId}`,
        cancel_url: `${baseUrl}/payment/failed?course_id=${courseId}&reason=cancelled`,
        mode: 'payment'
      };

      return await this.createCheckoutSession(checkoutData);
    } catch (error) {
      console.error('Error creating course checkout:', error);
      throw error;
    }
  }

  // Get user's subscription status
  async getUserSubscription(userId: number): Promise<any> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/stripe/subscription/${userId}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          return null; // No subscription found
        }
        throw new Error(`Failed to fetch subscription: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching subscription:', error);
      throw error;
    }
  }

  // Get user's order history
  async getUserOrders(userId: number): Promise<StripeOrder[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/stripe/orders/${userId}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          return []; // No orders found
        }
        throw new Error(`Failed to fetch orders: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching orders:', error);
      throw error;
    }
  }

  // Redirect to Stripe checkout
  redirectToCheckout(checkoutUrl: string): void {
    window.location.href = checkoutUrl;
  }

  // Helper method to handle course purchase flow
  async purchaseCourse(courseId: number, coursePrice: number): Promise<void> {
    try {
      const checkoutResponse = await this.createCourseCheckout(courseId, coursePrice);
      this.redirectToCheckout(checkoutResponse.url);
    } catch (error) {
      console.error('Error initiating course purchase:', error);
      throw error;
    }
  }
}

// Export singleton instance
const stripeService = new StripeService();
export default stripeService;

// Export types for use in components
export type {
  CreateCheckoutData,
  CheckoutResponse,
  StripeOrder,
};