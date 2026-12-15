import React, { useState, useEffect } from 'react';
import { Tag, Plus, Trash2, Calendar, Users, Percent, DollarSign } from 'lucide-react';
import { motion } from 'framer-motion';
import couponService, { Coupon } from '../../services/couponService';
import CouponModal from './CouponModal';
import SignupCodes from './SignupCodes';
import { useToast } from '../../contexts/ToastContext';

const CouponManagement: React.FC = () => {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    fetchCoupons();
  }, []);

  const fetchCoupons = async () => {
    try {
      const fetchedCoupons = await couponService.getAllCoupons();
      setCoupons(fetchedCoupons);
    } catch (error) {
      console.error('Error fetching coupons:', error);
      showToast('Failed to load coupons', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateCoupon = () => {
    setIsModalOpen(true);
  };

  const handleDeleteCoupon = async (coupon: Coupon) => {
    if (!confirm(`Delete "${coupon.code}"? It's turned off in Stripe too, so it stops working at checkout.`)) {
      return;
    }

    try {
      await couponService.deleteCoupon(coupon);
      showToast(coupon.id === null ? 'Code turned off in Stripe' : 'Coupon deleted', 'success');
      fetchCoupons();
    } catch (error: any) {
      console.error('Error deleting coupon:', error);
      showToast(error?.response?.data?.error || 'Failed to delete coupon', 'error');
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
  };

  const handleCouponSaved = (linked?: boolean) => {
    showToast(
      linked
        ? "Stripe already had this code, so it's linked with Stripe's discount and limits"
        : 'Coupon created in Stripe',
      'success'
    );
    fetchCoupons();
  };

  // Stripe's own terms when it can be reached (amount_off is in cents)
  const formatDiscountValue = (coupon: Coupon) => {
    if (coupon.stripe?.discount) return coupon.stripe.discount;
    if (coupon.percent_off) {
      return `${coupon.percent_off}% off`;
    } else if (coupon.amount_off) {
      return `$${(coupon.amount_off / 100).toFixed(2).replace(/\.00$/, '')} off`;
    }
    return 'No discount';
  };

  const stripeBadge = (coupon: Coupon) => {
    const s = coupon.stripe;
    if (!s || s.error) return { text: "Stripe unreachable", className: 'bg-gray-100 text-gray-600' };
    if (s.found === false) return { text: 'Not in Stripe: won\'t work', className: 'bg-red-100 text-red-700' };
    if (!s.valid) return { text: `Stripe: ${s.reason}`, className: 'bg-red-100 text-red-700' };
    return { text: 'Live in Stripe', className: 'bg-green-100 text-green-800' };
  };

  const formatExpiryDate = (dateString?: string) => {
    if (!dateString) return 'Never expires';
    const date = new Date(dateString);
    const now = new Date();
    const isExpired = date < now;
    
    return (
      <span className={isExpired ? 'text-red-600' : 'text-gray-600'}>
        {date.toLocaleDateString()}
        {isExpired && ' (Expired)'}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="ml-2 text-gray-600">Loading coupons...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Tag className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Coupon Management</h2>
            <p className="text-sm text-gray-600">Manage discount codes for your store</p>
          </div>
        </div>
        <button
          onClick={handleCreateCoupon}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Coupon
        </button>
      </div>

      <SignupCodes />

      {/* Coupons List */}
      {coupons.length === 0 ? (
        <div className="text-center py-12">
          <Tag className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No coupons created</h3>
          <p className="text-gray-600 mb-4">Create your first discount coupon to get started</p>
          <button
            onClick={handleCreateCoupon}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Create First Coupon
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {coupons.map((coupon) => (
            <motion.div
              key={coupon.id ?? `stripe-${coupon.code}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full font-mono text-sm font-medium">
                      {coupon.code}
                    </div>
                    <div className="flex items-center gap-1 text-sm font-medium text-gray-700">
                      {coupon.percent_off ? (
                        <Percent className="w-4 h-4" />
                      ) : (
                        <DollarSign className="w-4 h-4" />
                      )}
                      {formatDiscountValue(coupon)}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {formatExpiryDate(coupon.stripe?.found ? coupon.stripe.redeem_by ?? undefined : coupon.redeem_by)}
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {coupon.stripe?.found
                        ? `Used ${coupon.stripe.times_redeemed ?? 0}${coupon.stripe.max_redemptions ? ` of ${coupon.stripe.max_redemptions}` : ''}`
                        : coupon.max_redemptions
                        ? `Max ${coupon.max_redemptions} uses`
                        : 'Unlimited'}
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${stripeBadge(coupon).className}`}>
                      {stripeBadge(coupon).text}
                    </span>
                    <div className="px-2 py-1 bg-gray-100 rounded text-xs">
                      {coupon.duration}
                    </div>
                    {coupon.source === 'stripe' && (
                      <span
                        className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800"
                        title="Created in the Stripe dashboard, not here"
                      >
                        Made in Stripe
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDeleteCoupon(coupon)}
                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete coupon"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Additional Info */}
              <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <div>
                  Created: {new Date(coupon.created_at).toLocaleDateString()}
                </div>
                <div>
                  Stripe ID: {coupon.stripe?.coupon_id ?? coupon.stripe_coupon_id}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal */}
      <CouponModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onCouponCreated={handleCouponSaved}
      />
    </div>
  );
};

export default CouponManagement;