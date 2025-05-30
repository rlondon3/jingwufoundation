import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Course } from '../../types';

interface CourseCardProps {
  course: Course;
}

const CourseCard = ({ course }: CourseCardProps) => {
  const isCompleted = course.completedLessons === course.totalLessons;

  return (
    <motion.div 
      className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow relative z-0"
      whileHover="hover"
      initial="initial"
      variants={{
        hover: {
          scale: 1.02,
          transition: { duration: 0.3 }
        },
        initial: {
          scale: 1
        }
      }}
    >
      <div className="relative h-48 overflow-hidden">
        <motion.img
          src={course.thumbnail}
          alt={course.title}
          className="w-full h-full object-cover"
          variants={{
            hover: {
              scale: 1.1,
              transition: { duration: 0.4 }
            },
            initial: {
              scale: 1
            }
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <motion.div 
          className="absolute bottom-4 left-4 right-4"
          variants={{
            hover: {
              y: 0,
              opacity: 1
            },
            initial: {
              y: 10,
              opacity: 0.8
            }
          }}
        >
          <h3 className="text-white font-semibold text-lg">{course.title}</h3>
          <p className="text-white/80 text-sm">{course.instructor}</p>
        </motion.div>
      </div>
      
      <motion.div 
        className="p-4"
        variants={{
          hover: {
            y: 0,
            opacity: 1
          },
          initial: {
            y: 5,
            opacity: 0.9
          }
        }}
      >
        <div className="flex items-center gap-4 mb-4">
          <div className="flex items-center gap-1 text-sm text-gray-600">
            <Clock className="w-4 h-4" />
            <span>{course.duration}</span>
          </div>
          <div className="text-sm text-gray-600">
            {course.completedLessons} / {course.totalLessons} lessons
          </div>
        </div>
        
        <div className="mb-4">
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-secondary-500 rounded-full origin-left"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: course.completedLessons / course.totalLessons }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          </div>
        </div>
        
        <Link
          to={`/course/${course.id}`}
          className="w-full flex items-center justify-center gap-2 bg-secondary-500 text-white py-2 rounded-lg hover:bg-secondary-600 transition-colors"
        >
          <Play className="w-4 h-4" />
          <span>{isCompleted ? 'Review Course' : 'Continue Learning'}</span>
        </Link>
      </motion.div>
    </motion.div>
  );
};

export default CourseCard;