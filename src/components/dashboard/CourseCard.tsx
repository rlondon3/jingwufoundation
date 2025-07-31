import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Course } from '../../types';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

interface CourseCardProps {
	course: Course;
}

const CourseCard = ({ course }: CourseCardProps) => {
	const isCompleted = course.completedLessons === course.totalLessons;
	const hasContent = course.isPublished; // Show "Enter" only if course is published

	return (
		<motion.div
			className='bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow relative z-0'
			whileHover='hover'
			initial='initial'
			variants={{
				hover: {
					scale: 1.02,
					transition: { duration: 0.3 },
				},
				initial: {
					scale: 1,
				},
			}}
		>
			<div className='relative h-48 overflow-hidden'>
				<motion.img
					src={course.thumbnail || logo}
					alt={course.title}
					className='w-full h-full object-cover'
					variants={{
						hover: {
							scale: 1.1,
							transition: { duration: 0.4 },
						},
						initial: {
							scale: 1,
						},
					}}
				/>
				<div className='absolute inset-0 bg-gradient-to-t from-black/50 to-transparent' />
				<motion.div
					className='absolute bottom-4 left-4 right-4'
					variants={{
						hover: {
							y: 0,
							opacity: 1,
						},
						initial: {
							y: 10,
							opacity: 0.8,
						},
					}}
				>
					<h3 className='text-white font-semibold text-lg'>{course.title}</h3>
					<p className='text-white/80 text-sm'>{course.instructor}</p>
				</motion.div>
			</div>

			<motion.div
				className='p-4'
				variants={{
					hover: {
						y: 0,
						opacity: 1,
					},
					initial: {
						y: 5,
						opacity: 0.9,
					},
				}}
			>
				<div className='flex items-center gap-4 mb-4'>
					<div className='flex items-center gap-1 text-sm text-gray-600'>
						<Clock className='w-4 h-4' />
						<span>{course.duration}</span>
					</div>
					<div className='text-sm text-gray-600'>
						{course.completedLessons} / {course.totalLessons} lessons
					</div>
				</div>

				<div className='mb-4'>
					<div className='h-2 bg-gray-100 rounded-full overflow-hidden'>
						<motion.div
							className='h-full bg-secondary-500 rounded-full origin-left'
							initial={{ scaleX: 0 }}
							animate={{
								scaleX: course.completedLessons / course.totalLessons,
							}}
							transition={{ duration: 0.8, ease: 'easeOut' }}
						/>
					</div>
				</div>

				<div className='flex items-center gap-2 mb-4'>
					{course.instructorAvatar ? (
						<img
							src={course.instructorAvatar}
							alt={course.instructor}
							className='w-6 h-6 rounded-full object-cover'
						/>
					) : (
						<div className='w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center'>
							<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-gray-600">
								<path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" />
							</svg>
						</div>
					)}
					<span className='text-sm text-gray-600'>{course.instructor}</span>
				</div>

				<Link
					to={`/app/course/${course.id}`}
					className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg transition-colors ${
						hasContent
							? 'bg-secondary-500 text-white hover:bg-secondary-600'
							: 'bg-gray-400 text-white'
					}`}
				>
					<Play className='w-4 h-4' />
					<span>{hasContent ? 'Enter' : 'Under Construction'}</span>
				</Link>
			</motion.div>
		</motion.div>
	);
};

export default CourseCard;
