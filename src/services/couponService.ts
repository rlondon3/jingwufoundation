import api from './api';

export interface Coupon {
  id: number;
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
  stripe_coupon_id: string;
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
  deleteCoupon: async (id: number): Promise<void> => {
    try {
      await api.delete(`/coupons/admin/${id}`);
    } catch (error) {
      console.error('Error deleting coupon:', error);
      throw error;
    }
  }
};

export default couponService;