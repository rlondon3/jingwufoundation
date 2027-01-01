import { comingSoonLabel } from '../../utils/releaseDate';
import { htmlToText } from '../../seo/content';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import FocusImage from '../common/FocusImage';
import { Clock, Users, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Course } from '../../types';
import { CourseDescription } from '../admin/CourseEditor';
import InstructorAvatar from './InstructorAvatar';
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

// Card previews are plain text: cutting formatted text could split a tag or link
const truncateText = (text: string, maxLength: number = 100) => {
	const plain = htmlToText(text || '');
	if (plain.length <= maxLength) return plain;
	return plain.substring(0, maxLength).trimEnd() + '...';
};

/** "Coming soon", or "Coming Jan 15, 2027" when the course has a release date */
export const ComingSoonBadge = ({ releaseDate }: { releaseDate?: string | null }) => (
	<div className='bg-secondary-500 text-white px-2 py-1 rounded-full text-xs font-medium'>
		{comingSoonLabel(releaseDate)}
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
	/** The rating opens this page (the course's reviews) */
	reviewsHref?: string;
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
	reviewsHref,
	onClick,
}) => {
	const navigate = useNavigate();
	const rating = (
		<>
			<Star className='w-3 h-3 text-yellow-400 fill-current' />
			<span className='text-xs font-medium'>
				{averageRating ? Number(averageRating).toFixed(1) : 'N/A'}
			</span>
		</>
	);
	return (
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
					{reviewsHref ? (
						// Inside the card's own link: a button, so it opens the reviews instead
						<button
							type='button'
							aria-label={`Reviews of ${course.title}`}
							title='See the reviews'
							onClick={(e) => {
								e.preventDefault();
								e.stopPropagation();
								navigate(reviewsHref);
							}}
							className='flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1 hover:bg-white hover:ring-2 hover:ring-yellow-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500'
						>
							{rating}
						</button>
					) : (
						<div className='flex items-center gap-1 bg-white/90 backdrop-blur-sm rounded-full px-2 py-1'>
							{rating}
						</div>
					)}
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
				{course.description && htmlToText(course.description).length > 100 ? (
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
				{course.duration && (
					<div className='flex items-center gap-1'>
						<Clock className='w-3 h-3' />
						<span>{course.duration}</span>
					</div>
				)}
				{showStudents && (
					<div className='flex items-center gap-1'>
						<Users className='w-3 h-3' />
						<span>{course.enrolledStudents}</span>
					</div>
				)}
			</div>

			<div className='flex items-center justify-between'>
				<div className='flex items-center gap-2'>
					<InstructorAvatar src={course.instructorAvatar} alt={course.instructor} className='w-6 h-6 shrink-0' />
					<span className='text-xs text-gray-600'>{course.instructor}</span>
				</div>
				<div className='text-right'>
					<div className='text-sm font-bold text-secondary-600'>
						{/* A Series has no price of its own: it comes with the Series Pass */}
						{priceLabel ?? (course.isSeries ? 'Series Pass' : undefined) ??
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
};

export default CourseCard;
