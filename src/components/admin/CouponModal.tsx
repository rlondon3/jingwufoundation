import React, { useState, useEffect } from 'react';
import { X, Tag, Percent, DollarSign, Calendar, Users, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import couponService, { Coupon, CreateCouponData } from '../../services/couponService';
import stripeService from '../../services/stripeService';

interface CouponModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** linked: Stripe already had the code, so its terms were used */
  onCouponCreated: (linked?: boolean) => void;
  couponToEdit?: Coupon;
}

const CouponModal: React.FC<CouponModalProps> = ({
  isOpen,
  onClose,
  onCouponCreated,
  couponToEdit
}) => {
  const [formData, setFormData] = useState<CreateCouponData>({
    stripe_coupon_id: '',
    code: '',
    percent_off: undefined,
    amount_off: undefined,
    currency: 'USD',
    duration: 'once',
    duration_in_months: undefined,
    max_redemptions: undefined,
    redeem_by: undefined
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>('percent');

  useEffect(() => {
    if (couponToEdit) {
      setFormData({
        stripe_coupon_id: couponToEdit.stripe_coupon_id,
        code: couponToEdit.code,
        percent_off: couponToEdit.percent_off,
        amount_off: couponToEdit.amount_off,
        currency: couponToEdit.currency,
        duration: couponToEdit.duration,
        duration_in_months: couponToEdit.duration_in_months,
        max_redemptions: couponToEdit.max_redemptions,
        redeem_by: couponToEdit.redeem_by ? couponToEdit.redeem_by.split('T')[0] : undefined
      });
      setDiscountType(couponToEdit.percent_off ? 'percent' : 'amount');
    } else {
      // Reset form for new coupon
      setFormData({
        stripe_coupon_id: '',
        code: '',
        percent_off: undefined,
        amount_off: undefined,
        currency: 'USD',
        duration: 'once',
        duration_in_months: undefined,
        max_redemptions: undefined,
        redeem_by: undefined
      });
      setDiscountType('percent');
    }
    setError(null);
  }, [couponToEdit, isOpen]);

  const handleInputChange = (field: keyof CreateCouponData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handleDiscountTypeChange = (type: 'percent' | 'amount') => {
    setDiscountType(type);
    setFormData(prev => ({
      ...prev,
      percent_off: type === 'percent' ? prev.percent_off : undefined,
      amount_off: type === 'amount' ? prev.amount_off : undefined
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      // Prepare data based on discount type
      const submitData: CreateCouponData = {
        ...formData,
        code: formData.code.toUpperCase().trim(),
        percent_off: discountType === 'percent' ? formData.percent_off : undefined,
        amount_off: discountType === 'amount' ? formData.amount_off : undefined,
        duration_in_months: formData.duration === 'repeating' ? formData.duration_in_months : undefined
      };

      // The server creates the code in Stripe, or links it if Stripe has it
      delete submitData.stripe_coupon_id;

      let linked = false;
      if (couponToEdit && couponToEdit.id !== null) {
        await couponService.updateCoupon(couponToEdit.id, submitData);
      } else {
        const saved = (await couponService.createCoupon(submitData)) as Coupon & { linked?: boolean };
        linked = Boolean(saved?.linked);
      }

      onCouponCreated(linked);
      onClose();
    } catch (error: any) {
      console.error('Error saving coupon:', error);
      setError(error.response?.data?.error || error.message || 'Failed to save coupon');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between p-6 border-b">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Tag className="w-5 h-5 text-blue-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">
                {couponToEdit ? 'Edit Coupon' : 'Create New Coupon'}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            <p className="text-sm text-gray-600 bg-blue-50 border border-blue-100 rounded-lg p-3">
              Saving creates the code in Stripe, so it works at checkout straight away (card and
              PayPal). If Stripe already has this code, it's linked instead, with Stripe's discount,
              expiry and limits. Stripe doesn't allow changing a code later: delete it and create a new one.
            </p>

            {/* Coupon Code */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Coupon Code *
              </label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => handleInputChange('code', e.target.value)}
                placeholder="e.g., SAVE20, NEWUSER"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 uppercase"
                required
                disabled={isSubmitting}
              />
              <p className="text-xs text-gray-500 mt-1">
                Will be automatically converted to uppercase
              </p>
            </div>

            {/* Discount Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Discount Type
              </label>
              <div className="flex gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    checked={discountType === 'percent'}
                    onChange={() => handleDiscountTypeChange('percent')}
                    className="mr-2"
                    disabled={isSubmitting}
                  />
                  <Percent className="w-4 h-4 mr-1" />
                  Percentage Off
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    checked={discountType === 'amount'}
                    onChange={() => handleDiscountTypeChange('amount')}
                    className="mr-2"
                    disabled={isSubmitting}
                  />
                  <DollarSign className="w-4 h-4 mr-1" />
                  Fixed Amount Off
                </label>
              </div>
            </div>

            {/* Discount Value */}
            <div className="grid grid-cols-2 gap-4">
              {discountType === 'percent' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Percentage Off *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formData.percent_off || ''}
                    onChange={(e) => handleInputChange('percent_off', parseInt(e.target.value) || undefined)}
                    placeholder="20"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                    disabled={isSubmitting}
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Amount Off *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={formData.amount_off || ''}
                      onChange={(e) => handleInputChange('amount_off', parseFloat(e.target.value) || undefined)}
                      placeholder="10.00"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Currency
                    </label>
                    <select
                      value={formData.currency}
                      onChange={(e) => handleInputChange('currency', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      disabled={isSubmitting}
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </div>
                </>
              )}
            </div>

            {/* Duration */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration *
                </label>
                <select
                  value={formData.duration}
                  onChange={(e) => handleInputChange('duration', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                  disabled={isSubmitting}
                >
                  <option value="once">Once</option>
                  <option value="repeating">Repeating</option>
                  <option value="forever">Forever</option>
                </select>
              </div>
              {formData.duration === 'repeating' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Duration (Months) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.duration_in_months || ''}
                    onChange={(e) => handleInputChange('duration_in_months', parseInt(e.target.value) || undefined)}
                    placeholder="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                    disabled={isSubmitting}
                  />
                </div>
              )}
            </div>

            {/* Optional Settings */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Users className="w-4 h-4 inline mr-1" />
                  Max Uses
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.max_redemptions || ''}
                  onChange={(e) => handleInputChange('max_redemptions', parseInt(e.target.value) || undefined)}
                  placeholder="Unlimited"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  Expiry Date
                </label>
                <input
                  type="date"
                  value={formData.redeem_by || ''}
                  onChange={(e) => handleInputChange('redeem_by', e.target.value || undefined)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {couponToEdit ? 'Updating...' : 'Creating...'}
                  </div>
                ) : (
                  couponToEdit ? 'Update Coupon' : 'Create Coupon'
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default CouponModal;