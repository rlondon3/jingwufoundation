import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { XCircle, Clock, CreditCard, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';

const PaymentFailedPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(5);

  const courseId = searchParams.get('course_id');
  const resourceId = searchParams.get('resource_id');
  const reason = searchParams.get('reason') || 'unknown';
  
  // Check if this is a shop purchase (public purchase without course_id)
  const isShopPurchase = resourceId && !courseId;

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);

      return () => clearTimeout(timer);
    } else {
      // Redirect based on purchase type
      if (isShopPurchase) {
        navigate('/shop');
      } else if (resourceId) {
        navigate('/app/resources');
      } else {
        navigate('/app/courses');
      }
    }
  }, [countdown, navigate, resourceId, isShopPurchase]);

  const getErrorMessage = (reason: string): { title: string; message: string; icon: React.ReactNode } => {
    switch (reason.toLowerCase()) {
      case 'cancelled':
        return {
          title: 'Payment Cancelled',
          message: 'You cancelled the payment process. No charges were made to your account.',
          icon: <XCircle className="w-10 h-10 text-gray-600" />
        };
      case 'failed':
        return {
          title: 'Payment Failed',
          message: 'Your payment could not be processed. Please check your payment information and try again.',
          icon: <XCircle className="w-10 h-10 text-red-600" />
        };
      case 'declined':
        return {
          title: 'Payment Declined',
          message: 'Your payment was declined by your bank or card issuer. Please try a different payment method.',
          icon: <XCircle className="w-10 h-10 text-red-600" />
        };
      case 'insufficient_funds':
        return {
          title: 'Insufficient Funds',
          message: 'Your payment was declined due to insufficient funds. Please check your account balance and try again.',
          icon: <AlertTriangle className="w-10 h-10 text-orange-600" />
        };
      case 'expired_card':
        return {
          title: 'Card Expired',
          message: 'Your payment card has expired. Please use a valid payment method.',
          icon: <CreditCard className="w-10 h-10 text-red-600" />
        };
      case 'invalid_card':
        return {
          title: 'Invalid Card',
          message: 'The payment information provided is invalid. Please check your card details and try again.',
          icon: <CreditCard className="w-10 h-10 text-red-600" />
        };
      default:
        return {
          title: 'Payment Error',
          message: 'Something went wrong with your payment. Please try again or contact support if the problem persists.',
          icon: <XCircle className="w-10 h-10 text-red-600" />
        };
    }
  };

  const errorInfo = getErrorMessage(reason);

  const handleRetryPayment = () => {
    if (isShopPurchase) {
      navigate('/shop');
    } else if (courseId) {
      navigate(`/app/course/${courseId}`);
    } else if (resourceId) {
      navigate('/app/resources');
    } else {
      navigate('/app/courses');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-gray-50 flex items-center justify-center p-6">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
          className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6"
        >
          {errorInfo.icon}
        </motion.div>

        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          {errorInfo.title}
        </h1>
        <p className="text-gray-600 mb-6">
          {errorInfo.message}
        </p>

        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-center gap-2 text-gray-600 mb-2">
            <AlertTriangle className="w-5 h-5" />
            <span className="font-medium">What happens next?</span>
          </div>
          <p className="text-sm text-gray-600">
            You will be redirected to the {isShopPurchase ? 'shop' : resourceId ? 'resources' : 'courses'} page in:
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 text-lg font-semibold text-primary-600 mb-6">
          <Clock className="w-5 h-5" />
          <span>{countdown} seconds</span>
        </div>

        <div className="space-y-3">
          {reason !== 'cancelled' && (
            <button
              onClick={handleRetryPayment}
              className="w-full px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium"
            >
              Try Again
            </button>
          )}
          
          <button
            onClick={() => {
              if (isShopPurchase) {
                navigate('/shop');
              } else if (resourceId) {
                navigate('/app/resources');
              } else {
                navigate('/app/courses');
              }
            }}
            className="w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
          >
            {isShopPurchase ? 'Browse Other Resources' : resourceId ? 'Browse Other Resources' : 'Browse Other Courses'}
          </button>
          
          <button
            onClick={() => navigate(isShopPurchase ? '/' : '/app')}
            className="w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
          >
            {isShopPurchase ? 'Back to Home' : 'Go to Dashboard'}
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-500 mb-2">
            Need help? Contact our support team
          </p>
          <button
            onClick={() => navigate('/contact')}
            className="text-sm text-primary-600 hover:text-primary-700 transition-colors"
          >
            Get Support
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default PaymentFailedPage;