import React from 'react';
import FocusImage from '../common/FocusImage';
import { Clock, Users, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Course } from '../../types';
import { CourseDescription } from '../admin/CourseEditor';
const logo =
	'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

export const formatCoursePrice = (price: number, currency: string) => {
	if (Number(price) === 0) {
		return 'Free';
	}
	return new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency: currency,
	}).format(price);
};

const truncateText = (text: string, maxLength: number = 100) => {
	if (text.length <= maxLength) return text;
	return text.substring(0, maxLength).trimEnd() + '...';
};

export const ComingSoonBadge = () => (
	<div className='bg-secondary-500 text-white px-2 py-1 rounded-full text-xs font-medium'>
		Coming soon
	</div>
);

interface CourseCardProps {
	course: Course;
	averageRating?: number | string | null;
	/** Status pill in the top-left corner (Admin, Enrolled, Completed) */
	badge?: React.ReactNode;
	/** Overrides the price, e.g. "Purchased" */
	priceLabel?: string;
	highlighted?: boolean;
	/** Hidden on the public site, where enrollment counts aren't available */
	showStudents?: boolean;
	/** False for Coming soon courses: no hover lift or pointer */
	clickable?: boolean;
	/** Coming soon courses have no reviews yet */
	showRating?: boolean;
	onClick?: () => void;
}

/**
 * Course card shared by /app/courses and the public Online Courses section.
 */
const CourseCard: React.FC<CourseCardProps> = ({
	course,
	averageRating,
	badge,
	priceLabel,
	highlighted = false,
	showStudents = true,
	clickable = true,
	showRating = true,
	onClick,
}) => (
	<motion.div
		id={`course-${course.id}`}
		variants={{
			hidden: { opacity: 0, y: 20 },
			show: { opacity: 1, y: 0 },
		}}
		whileHover={clickable ? { scale: 1.05 } : undefined}
		onClick={onClick}
		className={`h-full bg-white rounded-lg border overflow-hidden group ${
			clickable ? 'cursor-pointer' : ''
		} ${
			highlighted
				? 'border-secondary-500 border-2 shadow-lg ring-2 ring-secondary-200 bg-secondary-50'
				: 'border-gray-200 hover:shadow-lg'
		}`}
	>
		{/* Thumbnail section */}
		<div className='h-40 overflow-hidden relative'>
			<FocusImage
				src={course.thumbnail || logo}
				alt={course.title}
				className='w-full h-full object-cover group-hover:scale-110 transition-transform duration-300'
				focus={course.thumbnailFocus}
			/>
			{showRating && (
				<div className='absolute top-2 right-2'>
					<div className='flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1'>
						<Star className='w-3 h-3 text-yellow-400 fill-current' />
						<span className='text-xs font-medium'>
							{averageRating ? Number(averageRating).toFixed(1) : 'N/A'}
						</span>
					</div>
				</div>
			)}
			{badge && <div className='absolute top-2 left-2'>{badge}</div>}
		</div>

		<div className='p-4'>
			{/* Always two lines tall so every card's details line up */}
			<h3 className='font-semibold text-lg leading-7 h-14 mb-2 line-clamp-2 group-hover:text-secondary-600 transition-colors'>
				{course.title}
			</h3>

			<div className='text-sm leading-5 h-10 overflow-hidden text-gray-600 mb-3 line-clamp-2 [&_*]:!m-0 [&_*]:!leading-5'>
				{course.description && course.description.length > 100 ? (
					course.learningObjectives && course.learningObjectives.length > 0 ? (
						<p>{course.learningObjectives[0]}</p>
					) : (
						<CourseDescription
							content={truncateText(course.description)}
							className='text-gray-600'
						/>
					)
				) : (
					<CourseDescription
						content={truncateText(course.description)}
						className='text-gray-600'
					/>
				)}
			</div>

			<div className='flex items-center gap-4 text-xs text-gray-500 mb-3'>
				<div className='flex items-center gap-1'>
					<Clock className='w-3 h-3' />
					<span>{course.duration}</span>
				</div>
				{showStudents && (
					<div className='flex items-center gap-1'>
						<Users className='w-3 h-3' />
						<span>{course.enrolledStudents}</span>
					</div>
				)}
			</div>

			<div className='flex items-center justify-between'>
				<div className='flex items-center gap-2'>
					{course.instructorAvatar ? (
						<img
							src={course.instructorAvatar}
							alt={course.instructor}
							className='w-6 h-6 rounded-full object-cover'
						/>
					) : (
						<div className='w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center'>
							<svg
								xmlns='http://www.w3.org/2000/svg'
								viewBox='0 0 24 24'
								fill='currentColor'
								className='w-4 h-4 text-gray-600'
							>
								<path
									fillRule='evenodd'
									d='M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z'
									clipRule='evenodd'
								/>
							</svg>
						</div>
					)}
					<span className='text-xs text-gray-600'>{course.instructor}</span>
				</div>
				<div className='text-right'>
					<div className='text-sm font-bold text-secondary-600'>
						{priceLabel ??
							formatCoursePrice(
								course.pricing.regular,
								course.pricing.currency,
							)}
					</div>
					<div className='text-xs text-gray-500 px-2 py-1 bg-gray-100 rounded'>
						{course.skillLevel}
					</div>
				</div>
			</div>
		</div>
	</motion.div>
);

export default CourseCard;
