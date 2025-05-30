import React from 'react';
import { Clock, Users, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Course } from '../types';
import coursesData from '../data/courses.json';
import userData from '../data/users.json';

const CoursesPage = () => {
  const student = userData.users.find(user => !user.isAdmin);
  const courses = coursesData.courses;

  const isEnrolled = (courseId: string) => {
    return student?.currentCourse === courseId;
  };

  const isCompleted = (courseId: string) => {
    return student?.completedCourses?.includes(courseId);
  };

  const handleCourseClick = (courseId: string) => {
    window.location.href = `/course/${courseId}`;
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
              onClick={() => handleCourseClick(course.id)}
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

                    {isCompleted(course.id) ? (
                      <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium">
                        Completed
                      </span>
                    ) : isEnrolled(course.id) ? (
                      <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-medium">
                        Currently Enrolled
                      </span>
                    ) : (
                      <button 
                        className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium"
                        onClick={(e) => {
                          e.stopPropagation();
                          // Handle enrollment
                        }}
                      >
                        Enroll Now
                      </button>
                    )}
                  </div>
                </motion.div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default CoursesPage;