import React from 'react';
import { CheckCircle, Download, Play, ArrowRight } from 'lucide-react';
import { Course, Order } from '../../types/payment';

interface PaymentSuccessProps {
	course: Course;
	order: Order;
	onContinue: () => void;
	onStartCourse?: () => void;
}

export const PaymentSuccess: React.FC<PaymentSuccessProps> = ({
	course,
	order,
	onContinue,
	onStartCourse,
}) => {
	return (
		<div className='text-center py-8'>
			{/* Success Icon */}
			<div className='mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6'>
				<CheckCircle className='w-10 h-10 text-green-600' />
			</div>

			{/* Success Message */}
			<h2 className='text-2xl font-bold text-gray-900 mb-2'>
				Payment Successful!
			</h2>
			<p className='text-gray-600 mb-8'>
				Thank you for your purchase. You now have access to the course.
			</p>

			{/* Course Details */}
			<div className='bg-gray-50 rounded-lg p-6 mb-8 text-left'>
				<div className='flex items-start space-x-4'>
					{course.thumbnail_url && (
						<img
							src={course.thumbnail_url}
							alt={course.title}
							className='w-16 h-16 rounded-lg object-cover'
						/>
					)}
					<div className='flex-1'>
						<h3 className='font-semibold text-gray-900 mb-1'>{course.title}</h3>
						<p className='text-sm text-gray-600 mb-2'>
							by {course.instructor_name}
						</p>
						<div className='flex items-center justify-between'>
							<span className='inline-block bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full'>
								✓ Purchased
							</span>
							<span className='text-lg font-bold text-gray-900'>
								${course.regular_price}
							</span>
						</div>
					</div>
				</div>
			</div>

			{/* Order Details */}
			<div className='bg-blue-50 rounded-lg p-4 mb-8 text-left'>
				<h4 className='font-medium text-gray-900 mb-2'>Order Details</h4>
				<div className='space-y-1 text-sm'>
					<div className='flex justify-between'>
						<span className='text-gray-600'>Order Number:</span>
						<span className='font-medium'>
							{order.order_number || `#${order.id}`}
						</span>
					</div>
					<div className='flex justify-between'>
						<span className='text-gray-600'>Payment Method:</span>
						<span className='font-medium'>Credit Card</span>
					</div>
					<div className='flex justify-between'>
						<span className='text-gray-600'>Status:</span>
						<span className='font-medium text-green-600'>Completed</span>
					</div>
				</div>
			</div>

			{/* Action Buttons */}
			<div className='space-y-3'>
				{onStartCourse && (
					<button
						onClick={onStartCourse}
						className='w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2'
					>
						<Play className='w-5 h-5' />
						<span>Start Course Now</span>
						<ArrowRight className='w-5 h-5' />
					</button>
				)}

				<button
					onClick={onContinue}
					className='w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2'
				>
					<Download className='w-4 h-4' />
					<span>Go to My Courses</span>
				</button>
			</div>

			{/* Additional Info */}
			<div className='mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg'>
				<p className='text-sm text-yellow-800'>
					<strong>What's Next:</strong> You'll receive a confirmation email
					shortly. The course is now available in your learning dashboard.
				</p>
			</div>
		</div>
	);
};
