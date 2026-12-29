// Stripe Service - Frontend API calls for Stripe payments
import { REUNION_TERMS_VERSION } from '../constants/reunionTerms';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface CreateCheckoutData {
  price_id?: string;
  course_id?: number;
  resource_id?: number;
  course_price?: number;
  resource_price?: number;
  success_url: string;
  cancel_url: string;
  mode: 'payment' | 'subscription';
  coupon_code?: string;
}

interface CheckoutResponse {
  sessionId: string;
  url: string;
  orderId: number;
}

interface StripeOrder {
  id: number;
  user_id: number;
  course_id?: number;
  resource_id?: number;
  order_status: string;
  payment_method: string;
  stripe_checkout_session_id: string;
  is_add_on: boolean;
  item_name: string;
  created_at: string;
  updated_at: string;
}

// What /stripe/validate-reunion-coupon returns: the deposit is a fixed price, so
// the server quotes the resulting total rather than leaving the UI to compute it.
interface ReunionCouponQuote {
  valid: boolean;
  code?: string;
  name?: string | null;
  percent_off?: number | null;
  amount_off?: number | null;
  original_usd?: number;
  discount_usd?: number;
  final_usd?: number;
  error?: string;
}

interface CouponData {
  valid: boolean;
  id?: string;
  name?: string;
  percent_off?: number;
  amount_off?: number;
  currency?: string;
  duration?: string;
  duration_in_months?: number;
  max_redemptions?: number;
  times_redeemed?: number;
  created?: number;
  redeem_by?: number;
  error?: string;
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

  // Validate coupon code
  async validateCoupon(couponCode: string): Promise<CouponData> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/stripe/validate-coupon`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify({ coupon_code: couponCode }),
        }
      );

      const data = await response.json();
      
      if (!response.ok) {
        return { valid: false, error: data.error || 'Invalid coupon code' };
      }

      return data;
    } catch (error) {
      console.error('Error validating coupon:', error);
      return { valid: false, error: 'Failed to validate coupon code' };
    }
  }

  // Create checkout session for course purchase with automatic price calculation
  async createCourseCheckout(courseId: number, coursePrice: number, couponCode?: string): Promise<CheckoutResponse> {
    try {
      const baseUrl = window.location.origin;
      const checkoutData: CreateCheckoutData = {
        course_id: courseId,
        course_price: coursePrice,
        success_url: `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&course_id=${courseId}`,
        cancel_url: `${baseUrl}/app/series`,
        mode: 'payment'
      };

      if (couponCode) {
        checkoutData.coupon_code = couponCode;
      }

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

  // Create checkout session for add-on purchase
  async createAddOnCheckout(resourceId: number, resourcePrice: number, courseId: number | null): Promise<CheckoutResponse> {
    try {
      const baseUrl = window.location.origin;
      const checkoutData: CreateCheckoutData = {
        resource_id: resourceId,
        resource_price: resourcePrice,
        course_id: courseId ?? undefined,
        success_url: `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}&resource_id=${resourceId}`,
        cancel_url: `${baseUrl}/app/resources`,
        mode: 'payment'
      };

      return await this.createCheckoutSession(checkoutData);
    } catch (error) {
      console.error('Error creating add-on checkout:', error);
      throw error;
    }
  }

  // Helper method to handle course purchase flow
  async purchaseCourse(courseId: number, coursePrice: number, couponCode?: string): Promise<void> {
    try {
      const checkoutResponse = await this.createCourseCheckout(courseId, coursePrice, couponCode);
      this.redirectToCheckout(checkoutResponse.url);
    } catch (error) {
      console.error('Error initiating course purchase:', error);
      throw error;
    }
  }

  // Helper method to handle add-on purchase flow
  async purchaseAddOn(resourceId: number, resourcePrice: number, courseId: number | null): Promise<void> {
    try {
      const checkoutResponse = await this.createAddOnCheckout(resourceId, resourcePrice, courseId);
      this.redirectToCheckout(checkoutResponse.url);
    } catch (error) {
      console.error('Error initiating add-on purchase:', error);
      throw error;
    }
  }

  // Create coupon in Stripe
  async createCoupon(couponData: any): Promise<any> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/stripe/create-coupon`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(couponData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to create coupon: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating coupon:', error);
      throw error;
    }
  }

  // Public purchase method for shop (no auth required)
  async purchaseResourcePublic(
    resourceId: number,
    resourcePrice: number,
    buyerEmail: string,
    newsletterOptIn: boolean,
    couponCode?: string
  ): Promise<void> {
    try {
      const baseUrl = window.location.origin;
      const checkoutData = {
        resource_id: resourceId,
        resource_price: resourcePrice,
        buyer_email: buyerEmail,
        newsletter_opt_in: newsletterOptIn,
        ...(couponCode ? { coupon_code: couponCode } : {}),
        success_url: `${baseUrl}/download-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/publications`,
        mode: 'payment'
      };

      // Use the new public shop checkout endpoint
      const response = await fetch(
        `${API_BASE_URL}/stripe/create-shop-checkout`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(checkoutData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to create checkout session: ${response.statusText}`);
      }

      const result = await response.json();
      this.redirectToCheckout(result.url);
    } catch (error) {
      console.error('Error initiating public purchase:', error);
      throw error;
    }
  }

  // Public class fee payment (no auth required). Student chooses the amount.
  async payClassFee(
    classId: number,
    amount: number,
    studentName: string,
    studentEmail: string
  ): Promise<void> {
    try {
      const baseUrl = window.location.origin;
      const checkoutData = {
        class_id: classId,
        amount,
        student_name: studentName,
        student_email: studentEmail,
        success_url: `${baseUrl}/class-payment-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/classes`,
      };

      const response = await fetch(
        `${API_BASE_URL}/stripe/create-class-checkout`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(checkoutData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `Failed to create checkout session: ${response.statusText}`
        );
      }

      const result = await response.json();
      this.redirectToCheckout(result.url);
    } catch (error) {
      console.error('Error initiating class fee payment:', error);
      throw error;
    }
  }

  // Quote a coupon against the reunion deposit. Public, like the deposit itself,
  // so it deliberately does not send auth headers. The returned total is only a
  // display figure — checkout re-resolves the code server-side.
  async validateReunionCoupon(couponCode: string): Promise<ReunionCouponQuote> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/stripe/validate-reunion-coupon`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ coupon_code: couponCode }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return { valid: false, error: data.error || 'Invalid coupon code' };
      }

      return data;
    } catch (error) {
      console.error('Error validating reunion coupon:', error);
      return { valid: false, error: 'Failed to validate coupon code' };
    }
  }

  // Public reunion deposit payment (no auth). $600 less any coupon, all priced
  // server-side; couponCode is passed through as typed for the server to resolve.
  async payReunionDeposit(
    studentName: string,
    studentEmail: string,
    studentPhone?: string,
    termsAccepted: boolean = false,
    couponCode?: string
  ): Promise<void> {
    try {
      const baseUrl = window.location.origin;
      const checkoutData = {
        student_name: studentName,
        student_email: studentEmail,
        student_phone: studentPhone || '',
        success_url: `${baseUrl}/class-payment-success?type=reunion&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/classes`,
        // Server records the acceptance and rejects a version mismatch.
        terms_accepted: termsAccepted,
        terms_version: REUNION_TERMS_VERSION,
        coupon_code: couponCode || '',
      };

      const response = await fetch(
        `${API_BASE_URL}/stripe/create-reunion-checkout`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(checkoutData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || `Failed to create checkout session: ${response.statusText}`
        );
      }

      const result = await response.json();
      this.redirectToCheckout(result.url);
    } catch (error) {
      console.error('Error initiating reunion deposit payment:', error);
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
  CouponData,
  ReunionCouponQuote,
};