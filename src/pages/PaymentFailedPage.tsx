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
  const subscription = searchParams.get('subscription');
  const errorCode = searchParams.get('error_code');
  const errorMessage = searchParams.get('error_message');
  
  // Check if this is a shop purchase (public purchase without course_id)
  const isShopPurchase = resourceId && !courseId;
  
  // Check if this is a subscription cancellation
  const isSubscriptionCancellation = subscription && reason === 'cancelled';

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);

      return () => clearTimeout(timer);
    } else {
      // Redirect based on purchase type
      if (isSubscriptionCancellation && courseId) {
        // For subscription cancellations, go back to the specific course
        navigate(`/app/course/${courseId}`);
      } else if (isShopPurchase) {
        navigate('/shop');
      } else if (resourceId) {
        navigate('/app/resources');
      } else if (courseId) {
        // If we have a course_id, go back to that course
        navigate(`/app/course/${courseId}`);
      } else {
        navigate('/app/courses');
      }
    }
  }, [countdown, navigate, resourceId, isShopPurchase, isSubscriptionCancellation, courseId]);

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
      case 'not_approved':
        return {
          title: 'Payment Not Completed',
          message: 'You did not complete the payment process on PayPal. Please try again to complete your purchase.',
          icon: <XCircle className="w-10 h-10 text-orange-600" />
        };
      case 'expired':
        return {
          title: 'Payment Session Expired',
          message: 'Your PayPal payment session expired. Please start the payment process again.',
          icon: <Clock className="w-10 h-10 text-gray-600" />
        };
      case 'payment_failed':
        // Use specific error message from PayPal if available, with fallbacks for specific error codes
        let title = 'Payment Processing Failed';
        let message = errorMessage;
        
        if (errorCode === 'PAYER_CANNOT_PAY') {
          title = 'Payment Method Declined';
          message = 'Your payment method was declined. Please try a different payment method or check your PayPal account settings.';
        } else if (errorCode === 'INSUFFICIENT_FUNDS') {
          title = 'Insufficient Funds';
          message = 'Your PayPal account has insufficient funds. Please add funds or use a different payment method.';
        } else if (errorCode === 'UNPROCESSABLE_ENTITY' || errorCode === 'VALIDATION_FAILED') {
          title = 'Payment Validation Failed';
          message = 'Your payment information could not be validated. Please check your details and try again.';
        } else if (!message) {
          message = 'Your payment could not be processed. Please try again or use a different payment method.';
        }
        
        return {
          title,
          message,
          icon: <XCircle className="w-10 h-10 text-red-600" />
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
    if (isSubscriptionCancellation && courseId) {
      // For subscription cancellations, go back to the course to try again
      navigate(`/app/course/${courseId}`);
    } else if (isShopPurchase) {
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
            You will be redirected to the {
              isSubscriptionCancellation && courseId 
                ? 'course' 
                : isShopPurchase 
                  ? 'shop' 
                  : resourceId 
                    ? 'resources' 
                    : courseId
                      ? 'course'
                      : 'courses'
            } page in:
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
              if (isSubscriptionCancellation && courseId) {
                navigate(`/app/course/${courseId}`);
              } else if (isShopPurchase) {
                navigate('/shop');
              } else if (courseId) {
                navigate(`/app/course/${courseId}`);
              } else if (resourceId) {
                navigate('/app/resources');
              } else {
                navigate('/app/courses');
              }
            }}
            className="w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
          >
            {isSubscriptionCancellation && courseId 
              ? 'Back to Course' 
              : isShopPurchase 
                ? 'Browse Other Resources' 
                : resourceId 
                  ? 'Browse Other Resources' 
                  : courseId
                    ? 'Back to Course'
                    : 'Browse Other Courses'
            }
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