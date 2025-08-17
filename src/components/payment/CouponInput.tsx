import React, { useState } from 'react';
import { Check, X, Loader2, Tag } from 'lucide-react';
import stripeService, { CouponData } from '../../services/stripeService';

interface CouponInputProps {
  onCouponApply: (couponData: CouponData | null, userInput?: string) => void;
  originalPrice: number;
  className?: string;
}

const CouponInput: React.FC<CouponInputProps> = ({ 
  onCouponApply, 
  originalPrice, 
  className = '' 
}) => {
  const [couponCode, setCouponCode] = useState('');
  const [couponData, setCouponData] = useState<CouponData | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showInput, setShowInput] = useState(false);

  // Calculate discounted price
  const calculateDiscountedPrice = (price: number, coupon: CouponData): number => {
    if (coupon.percent_off) {
      return price * (1 - coupon.percent_off / 100);
    } else if (coupon.amount_off) {
      // Amount off is in cents, convert to dollars
      return Math.max(0, price - (coupon.amount_off / 100));
    }
    return price;
  };

  const validateCoupon = async (code: string) => {
    if (!code.trim()) {
      setError(null);
      setCouponData(null);
      onCouponApply(null);
      return;
    }

    setIsValidating(true);
    setError(null);

    try {
      const result = await stripeService.validateCoupon(code.trim().toUpperCase());
      
      if (result.valid) {
        setCouponData(result);
        onCouponApply(result, code.trim().toUpperCase());
        setError(null);
      } else {
        setCouponData(null);
        onCouponApply(null, code.trim().toUpperCase());
        setError(result.error || 'Invalid coupon code');
      }
    } catch (err) {
      setCouponData(null);
      onCouponApply(null, code.trim().toUpperCase());
      setError('Failed to validate coupon code');
    } finally {
      setIsValidating(false);
    }
  };

  const handleInputChange = (value: string) => {
    setCouponCode(value);
    // Clear previous validation results when typing
    if (couponData || error) {
      setCouponData(null);
      setError(null);
      onCouponApply(null, value.trim().toUpperCase());
    }
  };

  const handleValidateClick = () => {
    if (couponCode.trim()) {
      validateCoupon(couponCode);
    }
  };

  const removeCoupon = () => {
    setCouponCode('');
    setCouponData(null);
    setError(null);
    onCouponApply(null);
  };

  // Convert string price from database to number
  const priceAsNumber = typeof originalPrice === 'string' ? parseFloat(originalPrice) : originalPrice;

  const discountedPrice = couponData && couponData.valid 
    ? calculateDiscountedPrice(priceAsNumber, couponData)
    : priceAsNumber;

  const savings = priceAsNumber - discountedPrice;

  return (
    <div className={`space-y-3 ${className}`}>
      {!showInput && !couponData ? (
        <button
          onClick={() => setShowInput(true)}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
        >
          <Tag className="w-4 h-4" />
          Have a coupon code?
        </button>
      ) : (
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Enter coupon code"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm uppercase"
                disabled={isValidating}
                onKeyPress={(e) => e.key === 'Enter' && handleValidateClick()}
              />
              {isValidating && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
                </div>
              )}
            </div>
            
            {couponCode && !couponData && !isValidating && (
              <button
                onClick={handleValidateClick}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                Apply
              </button>
            )}
            
            {(couponData || (couponCode && error)) && (
              <button
                onClick={removeCoupon}
                className="px-3 py-2 text-gray-500 hover:text-gray-700 transition-colors"
                title="Remove coupon"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            
            {/* Cancel button - always show when input is visible */}
            {!couponData && !error && (
              <button
                onClick={() => {
                  setShowInput(false);
                  setCouponCode('');
                  setError(null);
                  onCouponApply(null);
                }}
                className="px-3 py-2 text-gray-500 hover:text-gray-700 transition-colors"
                title="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Coupon Status */}
          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <X className="w-4 h-4" />
              {error}
            </div>
          )}

          {couponData && couponData.valid && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-green-600 text-sm">
                <Check className="w-4 h-4" />
                Coupon applied successfully!
              </div>
              
              {/* Discount Details */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-medium text-green-800">
                    {couponData.name || couponCode.toUpperCase()}
                  </span>
                  <span className="text-green-700">
                    {couponData.percent_off 
                      ? `${couponData.percent_off}% off` 
                      : `$${(couponData.amount_off! / 100).toFixed(2)} off`
                    }
                  </span>
                </div>
                
                {/* Price Breakdown */}
                <div className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Original price:</span>
                    <span>${priceAsNumber.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-green-700 font-medium">
                    <span>Discount:</span>
                    <span>-${savings.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-green-800 border-t border-green-200 pt-1">
                    <span>Total:</span>
                    <span>${discountedPrice.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CouponInput;