import React, { useState } from 'react';
import { Clock, Users, Star, X, Check, CreditCard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Course } from '../types';
import coursesData from '../data/courses.json';
import userData from '../data/users.json';
import CourseProgressView from '../components/admin/CourseProgressView';
import studentProgressData from '../data/studentProgress.json';

const CoursesPage = () => {
  const currentUser = JSON.parse(sessionStorage.getItem('user') || '{}');
  const isAdmin = currentUser.isAdmin;
  const student = userData.users.find(user => !user.isAdmin);
  const courses = coursesData.courses.map(course => {
    const courseRatings = studentProgressData.studentProgress
      .filter(progress => progress.courseId === course.id)
      .map(progress => progress.rating || 0);
    
    const averageRating = courseRatings.length > 0
      ? courseRatings.reduce((acc, rating) => acc + rating, 0) / courseRatings.length
      : 0;

    return {
      ...course,
      rating: Number(averageRating.toFixed(1))
    };
  });
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showProgressView, setShowProgressView] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'full' | 'installments'>('full');

  const isEnrolled = (courseId: string) => {
    return student?.currentCourse === courseId;
  };

  const isCompleted = (courseId: string) => {
    return student?.completedCourses?.includes(courseId);
  };

  const handleCourseClick = (course: Course) => {
    if (isAdmin) {
      setSelectedCourse(course);
      setShowProgressView(true);
      return;
    }
    
    if (isEnrolled(course.id) || isCompleted(course.id)) {
      window.location.href = `/course/${course.id}`;
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(price);
  };

  const handlePurchase = () => {
    // In a real app, this would integrate with a payment processor
    console.log('Processing purchase:', {
      course: selectedCourse?.title,
      amount: paymentMethod === 'full' ? selectedCourse?.pricing.discounted : selectedCourse?.pricing.installments.monthlyAmount,
      paymentMethod
    });
    setSelectedCourse(null);
  };

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold mb-8">Available Courses</h1>

        <motion.div 
          className="grid grid-cols-1 gap-6"
          variants={container}
          initial="hidden"
          animate="show"
        >
          {courses.map(course => (
            <motion.div
              key={course.id}
              variants={item}
              whileHover={{ scale: 1.02 }}
              onClick={() => handleCourseClick(course)}
              className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex">
                <motion.div 
                  className="w-64 h-48 overflow-hidden"
                  whileHover={{ scale: 1.1 }}
                >
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-full h-full object-cover"
                  />
                </motion.div>
                <motion.div 
                  className="flex-1 p-6"
                  initial={{ opacity: 0.9, y: 5 }}
                  whileHover={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-xl font-semibold mb-2">{course.title}</h2>
                      <p className="text-gray-600 mb-4">{course.description}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="w-5 h-5 text-accent-400 fill-current" />
                      <span className="font-medium">{course.rating}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 text-sm text-gray-500 mb-6">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{course.duration}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      <span>{course.enrolledStudents} students</span>
                    </div>
                    <div className="px-2 py-1 bg-gray-100 rounded text-gray-700">
                      {course.skillLevel}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=32&h=32"
                        alt={course.instructor}
                        className="w-8 h-8 rounded-full"
                      />
                      <span className="text-sm font-medium">{course.instructor}</span>
                    </div>

                    {!isAdmin && (
                      isCompleted(course.id) ? (
                        <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium">
                          Completed
                        </span>
                      ) : isEnrolled(course.id) ? (
                        <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-medium">
                          Currently Enrolled
                        </span>
                      ) : (
                        <div className="text-right">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg font-bold text-secondary-500">
                              {formatPrice(course.pricing.discounted, course.pricing.currency)}
                            </span>
                            <span className="text-sm text-gray-500 line-through">
                              {formatPrice(course.pricing.regular, course.pricing.currency)}
                            </span>
                          </div>
                          <button 
                            className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCourse(course);
                            }}
                          >
                            Enroll Now
                          </button>
                        </div>
                      )
                    )}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Purchase Modal */}
        <AnimatePresence>
          {selectedCourse && !isAdmin && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-6 overflow-y-auto"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setSelectedCourse(null);
                }
              }}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sticky top-0 bg-white p-6 border-b border-gray-200 z-10">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold">Enroll in Course</h2>
                    <button
                      onClick={() => setSelectedCourse(null)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-4 mb-6">
                    <img
                      src={selectedCourse.thumbnail}
                      alt={selectedCourse.title}
                      className="w-24 h-24 rounded-lg object-cover"
                    />
                    <div>
                      <h3 className="text-xl font-semibold">{selectedCourse.title}</h3>
                      <p className="text-gray-600">{selectedCourse.instructor}</p>
                    </div>
                  </div>

                  <div className="mb-8">
                    <h4 className="font-medium mb-3">What's included:</h4>
                    <ul className="space-y-2">
                      {selectedCourse.pricing.features.map((feature, index) => (
                        <li key={index} className="flex items-center gap-2 text-gray-600">
                          <Check className="w-5 h-5 text-green-500" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mb-8">
                    <h4 className="font-medium mb-3">Payment Options:</h4>
                    <div className="space-y-3">
                      <button
                        onClick={() => setPaymentMethod('full')}
                        className={`w-full p-4 rounded-lg border ${
                          paymentMethod === 'full'
                            ? 'border-secondary-500 bg-secondary-50'
                            : 'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">Pay in full</span>
                          <span className="text-xl font-bold text-secondary-500">
                            {formatPrice(selectedCourse.pricing.discounted, selectedCourse.pricing.currency)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500">
                          One-time payment, lifetime access
                        </p>
                      </button>

                      {selectedCourse.pricing.installments.available && (
                        <button
                          onClick={() => setPaymentMethod('installments')}
                          className={`w-full p-4 rounded-lg border ${
                            paymentMethod === 'installments'
                              ? 'border-secondary-500 bg-secondary-50'
                              : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium">Pay monthly</span>
                            <span className="text-xl font-bold text-secondary-500">
                              {formatPrice(selectedCourse.pricing.installments.monthlyAmount, selectedCourse.pricing.currency)}/mo
                            </span>
                          </div>
                          <p className="text-sm text-gray-500">
                            {selectedCourse.pricing.installments.months} monthly payments, lifetime access
                          </p>
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={handlePurchase}
                    className="w-full flex items-center justify-center gap-2 bg-secondary-500 text-white py-3 rounded-lg hover:bg-secondary-600 transition-colors font-medium"
                  >
                    <CreditCard className="w-5 h-5" />
                    {paymentMethod === 'full' ? 'Purchase Course' : 'Start Monthly Plan'}
                  </button>

                  <p className="text-sm text-gray-500 text-center mt-4">
                    30-day money-back guarantee • Secure payment
                  </p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress View Modal */}
        {showProgressView && selectedCourse && (
          <CourseProgressView
            course={selectedCourse}
            onClose={() => {
              setShowProgressView(false);
              setSelectedCourse(null);
            }}
          />
        )}
      </div>
    </div>
  );
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export default CoursesPage;