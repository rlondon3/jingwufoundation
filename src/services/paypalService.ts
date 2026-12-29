// PayPal Service - Frontend API calls for PayPal payments
import { REUNION_TERMS_VERSION } from '../constants/reunionTerms';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

interface CreatePayPalCheckoutData {
  course_id?: number;
  resource_id?: number;
  course_price?: number;
  resource_price?: number;
  ai_sifu_subscription?: boolean;
  ai_sifu_price?: number;
  qa_consultation?: boolean;
  qa_consultation_type?: string;
  qa_consultation_price?: number;
  qa_session_name?: string;
  qa_booking_data?: any;
}

interface PayPalCheckoutResponse {
  orderId: string;
  approvalUrl: string;
  internalOrderId: number | null;
}

interface PayPalOrder {
  id: number;
  user_id: number;
  course_id?: number;
  resource_id?: number;
  order_status: string;
  payment_method: string;
  paypal_order_id: string;
  is_add_on: boolean;
  item_name: string;
  created_at: string;
  updated_at: string;
}

class PayPalService {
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
  async createCheckoutSession(checkoutData: CreatePayPalCheckoutData): Promise<PayPalCheckoutResponse> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/paypal/create-checkout`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify(checkoutData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to create PayPal checkout session: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating PayPal checkout session:', error);
      throw error;
    }
  }

  // Create checkout session for course purchase with automatic price calculation
  // The server charges the course's own price less the coupon it verifies;
  // coursePrice is only the listed price
  async createCourseCheckout(courseId: number, coursePrice: number, couponCode?: string): Promise<PayPalCheckoutResponse> {
    try {
      const checkoutData: CreatePayPalCheckoutData = {
        course_id: courseId,
        course_price: coursePrice,
        ...(couponCode ? { coupon_code: couponCode } : {}),
      };

      return await this.createCheckoutSession(checkoutData);
    } catch (error) {
      console.error('Error creating PayPal course checkout:', error);
      throw error;
    }
  }

  // Get user's subscription status
  async getUserSubscription(userId: number): Promise<any> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/paypal/subscription/${userId}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          return null; // No subscription found
        }
        throw new Error(`Failed to fetch PayPal subscription: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching PayPal subscription:', error);
      throw error;
    }
  }

  // Get user's order history
  async getUserOrders(userId: number): Promise<PayPalOrder[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/paypal/orders/${userId}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        if (response.status === 404) {
          return []; // No orders found
        }
        throw new Error(`Failed to fetch PayPal orders: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching PayPal orders:', error);
      throw error;
    }
  }

  // Redirect to PayPal for approval
  redirectToPayPal(approvalUrl: string): void {
    window.location.href = approvalUrl;
  }

  // Create checkout session for add-on purchase
  async createAddOnCheckout(resourceId: number, resourcePrice: number, courseId: number | null): Promise<PayPalCheckoutResponse> {
    try {
      const checkoutData: CreatePayPalCheckoutData = {
        resource_id: resourceId,
        resource_price: resourcePrice,
        course_id: courseId ?? undefined,
      };

      return await this.createCheckoutSession(checkoutData);
    } catch (error) {
      console.error('Error creating PayPal add-on checkout:', error);
      throw error;
    }
  }

  // Helper method to handle course purchase flow
  async purchaseCourse(courseId: number, coursePrice: number, couponCode?: string): Promise<void> {
    try {
      const checkoutResponse = await this.createCourseCheckout(courseId, coursePrice, couponCode);
      this.redirectToPayPal(checkoutResponse.approvalUrl);
    } catch (error) {
      console.error('Error initiating PayPal course purchase:', error);
      throw error;
    }
  }

  // Helper method to handle add-on purchase flow
  async purchaseAddOn(resourceId: number, resourcePrice: number, courseId: number | null): Promise<void> {
    try {
      const checkoutResponse = await this.createAddOnCheckout(resourceId, resourcePrice, courseId);
      this.redirectToPayPal(checkoutResponse.approvalUrl);
    } catch (error) {
      console.error('Error initiating PayPal add-on purchase:', error);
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
      const checkoutData = {
        resource_id: resourceId,
        resource_price: resourcePrice,
        buyer_email: buyerEmail,
        newsletter_opt_in: newsletterOptIn,
        ...(couponCode ? { coupon_code: couponCode } : {}),
      };

      // Use the public shop checkout endpoint
      const response = await fetch(
        `${API_BASE_URL}/paypal/create-shop-checkout`,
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
        throw new Error(errorData.error || `Failed to create PayPal checkout session: ${response.statusText}`);
      }

      const result = await response.json();
      this.redirectToPayPal(result.approvalUrl);
    } catch (error) {
      console.error('Error initiating PayPal public purchase:', error);
      throw error;
    }
  }

  // Capture PayPal order after approval
  async captureOrder(orderId: string): Promise<any> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/paypal/capture/${orderId}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to capture PayPal order: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error capturing PayPal order:', error);
      throw error;
    }
  }

  // Create Q&A checkout session (written guidance, video review, live consultation, intensive mentorship)
  async createQACheckout(checkoutData: {
    appointment_type: string;
    full_name: string;
    email: string;
    phone_number?: string;
    start_time: string;
    end_time: string;
    notes: string;
    user_id?: number;
    price: number;
    session_name: string;
    is_subscription: boolean;
    course_id?: number;
  }): Promise<PayPalCheckoutResponse> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/paypal/create-qa-checkout`,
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
        throw new Error(errorData.error || `Failed to create PayPal Q&A checkout: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating PayPal Q&A checkout:', error);
      throw error;
    }
  }

  // Purchase AI Sifu subscription via PayPal
  async purchaseAISifuSubscription(_courseId?: number, price: number = 12.00): Promise<void> {
    try {
      const checkoutData: CreatePayPalCheckoutData = {
        ai_sifu_subscription: true,
        ai_sifu_price: price,
      };

      const checkoutResponse = await this.createCheckoutSession(checkoutData);
      this.redirectToPayPal(checkoutResponse.approvalUrl);
    } catch (error) {
      console.error('Error initiating PayPal AI Sifu subscription:', error);
      throw error;
    }
  }

  // Create PayPal subscription for intensive mentorship
  async createIntensiveMentorshipSubscription(bookingData: {
    full_name: string;
    email: string;
    phone_number?: string;
    start_time: string;
    end_time: string;
    notes: string;
    user_id?: number;
    course_id?: number;
  }): Promise<PayPalCheckoutResponse> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/paypal/create-subscription`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(bookingData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to create PayPal subscription: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating PayPal intensive mentorship subscription:', error);
      throw error;
    }
  }

  // Helper method for Q&A consultation purchases
  async purchaseQAConsultation(
    appointment_type: 'written_guidance' | 'video_review' | 'live_consultation' | 'intensive_mentorship',
    bookingData: {
      full_name: string;
      email: string;
      phone_number?: string;
      start_time: string;
      end_time: string;
      notes: string;
      user_id?: number;
      course_id?: number;
    },
    sessionConfig: {
      name: string;
      price: number;
      is_subscription: boolean;
    }
  ): Promise<void> {
    try {
      // Route intensive mentorship to subscription API
      if (appointment_type === 'intensive_mentorship' && sessionConfig.is_subscription) {
        const subscriptionResponse = await this.createIntensiveMentorshipSubscription(bookingData);
        this.redirectToPayPal(subscriptionResponse.approvalUrl);
        return;
      }

      // Use regular checkout for other appointment types
      const checkoutResponse = await this.createQACheckout({
        appointment_type,
        ...bookingData,
        price: sessionConfig.price,
        session_name: sessionConfig.name,
        is_subscription: sessionConfig.is_subscription,
      });
      this.redirectToPayPal(checkoutResponse.approvalUrl);
    } catch (error) {
      console.error(`Error initiating PayPal ${appointment_type} purchase:`, error);
      throw error;
    }
  }

  // Verify payment success
  async verifyPayment(orderId: string, courseId?: number, resourceId?: number): Promise<any> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/paypal/verify-payment`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          body: JSON.stringify({
            order_id: orderId,
            course_id: courseId,
            resource_id: resourceId,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to verify PayPal payment: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error verifying PayPal payment:', error);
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
        success_url: `${baseUrl}/class-payment-success?paypal=true`,
        cancel_url: `${baseUrl}/classes`,
      };

      const response = await fetch(
        `${API_BASE_URL}/paypal/create-class-checkout`,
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
          errorData.error ||
            `Failed to create PayPal checkout session: ${response.statusText}`
        );
      }

      const result = await response.json();
      this.redirectToPayPal(result.approvalUrl);
    } catch (error) {
      console.error('Error initiating PayPal class fee payment:', error);
      throw error;
    }
  }

  // Public reunion deposit payment (no auth). Fixed $600, set server-side.
  async payReunionDeposit(
    studentName: string,
    studentEmail: string,
    studentPhone?: string,
    termsAccepted: boolean = false
  ): Promise<void> {
    try {
      const baseUrl = window.location.origin;
      const checkoutData = {
        student_name: studentName,
        student_email: studentEmail,
        student_phone: studentPhone || '',
        success_url: `${baseUrl}/class-payment-success?type=reunion&paypal=true`,
        cancel_url: `${baseUrl}/classes`,
        // Server records the acceptance and rejects a version mismatch.
        terms_accepted: termsAccepted,
        terms_version: REUNION_TERMS_VERSION,
      };

      const response = await fetch(
        `${API_BASE_URL}/paypal/create-reunion-checkout`,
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
          errorData.error ||
            `Failed to create PayPal checkout session: ${response.statusText}`
        );
      }

      const result = await response.json();
      this.redirectToPayPal(result.approvalUrl);
    } catch (error) {
      console.error('Error initiating PayPal reunion deposit payment:', error);
      throw error;
    }
  }
}

// Export singleton instance
const paypalService = new PayPalService();
export default paypalService;

// Export types for use in components
export type {
  CreatePayPalCheckoutData,
  PayPalCheckoutResponse,
  PayPalOrder,
};