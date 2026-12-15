import api from './api';

/** Stripe's live view of a code (Stripe is the source of truth) */
export interface StripeStatus {
  /** false: Stripe has no such code */
  found?: boolean;
  valid?: boolean;
  /** Why it can't be used: expired, used up, turned off in Stripe... */
  reason?: string | null;
  /** "50% off" / "$10 off" */
  discount?: string | null;
  redeem_by?: string | null;
  max_redemptions?: number | null;
  times_redeemed?: number;
  /** Stripe's own coupon id */
  coupon_id?: string;
  /** Stripe couldn't be reached */
  error?: string;
}

export interface Coupon {
  /** null for a code made directly in Stripe (not saved on the site) */
  id: number | null;
  /** 'site': saved here (and in Stripe); 'stripe': made directly in Stripe */
  source?: 'site' | 'stripe';
  stripe_coupon_id: string;
  code: string;
  percent_off?: number;
  amount_off?: number;
  currency: string;
  duration: 'once' | 'repeating' | 'forever';
  duration_in_months?: number;
  max_redemptions?: number;
  redeem_by?: string;
  created_at: string;
  updated_at: string;
  stripe?: StripeStatus;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon?: Coupon;
  percent_off?: number;
  amount_off?: number;
  currency?: string;
  error?: string;
}

export interface CreateCouponData {
  /** Not sent: the server creates the code in Stripe (or links it) */
  stripe_coupon_id?: string;
  code: string;
  percent_off?: number;
  amount_off?: number;
  currency?: string;
  duration: 'once' | 'repeating' | 'forever';
  duration_in_months?: number;
  max_redemptions?: number;
  redeem_by?: string;
}

export interface UpdateCouponData {
  code?: string;
  percent_off?: number;
  amount_off?: number;
  currency?: string;
  duration?: 'once' | 'repeating' | 'forever';
  duration_in_months?: number;
  max_redemptions?: number;
  redeem_by?: string;
}

/** A course's launch code and where it's emailed (Coupon Management) */
export interface LaunchCode {
  course_id: number;
  title: string;
  code: string;
  coming_soon: boolean;
  is_published: boolean;
  send_to_newsletter: boolean;
  send_to_platform: boolean;
  /** Inboxes it has been emailed to */
  sent_count: number;
  /** Only emailed while Stripe says it's valid */
  stripe: StripeStatus;
}

export interface LaunchCodes {
  codes: LaunchCode[];
  /** The newsletter's free ebook; never on with a newsletter launch code */
  newsletter_gift_enabled: boolean;
}

const couponService = {
  // Get active coupons for dashboard display
  getActiveCoupons: async (): Promise<Coupon[]> => {
    try {
      const response = await api.get('/coupons/active');
      return response.data;
    } catch (error) {
      console.error('Error fetching active coupons:', error);
      throw error;
    }
  },

  // Validate coupon code for PayPal checkout
  validateCoupon: async (code: string): Promise<CouponValidationResult> => {
    try {
      const response = await api.post('/coupons/validate', { code });
      return response.data;
    } catch (error) {
      console.error('Error validating coupon:', error);
      throw error;
    }
  },

  // Admin: Get all coupons
  getAllCoupons: async (): Promise<Coupon[]> => {
    try {
      const response = await api.get('/coupons/admin/all');
      return response.data;
    } catch (error) {
      console.error('Error fetching all coupons:', error);
      throw error;
    }
  },

  // Admin: Get coupon by ID
  getCoupon: async (id: number): Promise<Coupon> => {
    try {
      const response = await api.get(`/coupons/admin/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching coupon:', error);
      throw error;
    }
  },

  // Admin: Create new coupon
  createCoupon: async (couponData: CreateCouponData): Promise<Coupon> => {
    try {
      const response = await api.post('/coupons/admin/create', couponData);
      return response.data;
    } catch (error) {
      console.error('Error creating coupon:', error);
      throw error;
    }
  },

  // Admin: Update coupon
  updateCoupon: async (id: number, couponData: UpdateCouponData): Promise<Coupon> => {
    try {
      const response = await api.put(`/coupons/admin/${id}`, couponData);
      return response.data;
    } catch (error) {
      console.error('Error updating coupon:', error);
      throw error;
    }
  },

  // Admin: Delete coupon
  getLaunchCodes: async (): Promise<LaunchCodes> => {
    const response = await api.get('/coupons/admin/launch-codes');
    return response.data;
  },

  setLaunchCodeChannels: async (
    courseId: number,
    changes: { send_to_newsletter?: boolean; send_to_platform?: boolean }
  ): Promise<LaunchCodes> => {
    const response = await api.put(`/coupons/admin/launch-codes/${courseId}`, changes);
    return response.data;
  },

  /** Turns the code off in Stripe; also removes the site's record if it has one */
  deleteCoupon: async (coupon: Pick<Coupon, 'id' | 'code'>): Promise<void> => {
    try {
      await api.delete(
        coupon.id === null
          ? `/coupons/admin/stripe-code/${encodeURIComponent(coupon.code)}`
          : `/coupons/admin/${coupon.id}`
      );
    } catch (error) {
      console.error('Error deleting coupon:', error);
      throw error;
    }
  }
};

export default couponService;