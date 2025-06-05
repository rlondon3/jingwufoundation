import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CourseCard from '../components/dashboard/CourseCard';
import type { Course } from '../types';
import coursesData from '../data/courses.json';
import userData from '../data/users.json';
import newsData from '../data/news.json';
import quotesData from '../data/quotes.json';

const StudentPage = () => {
  const student = userData.users.find(user => !user.isAdmin);
  const courses = coursesData.courses;
  const [currentQuote, setCurrentQuote] = useState(quotesData.quotes[0]);
  const [loginTime] = useState(new Date());
  const [selectedNews, setSelectedNews] = useState<typeof newsData.news[0] | null>(null);
  
  const currentCourse = courses.find(course => course.id === student?.currentCourse);
  const completedCourses = courses.filter(course => 
    student?.completedCourses.includes(course.id)
  );

  useEffect(() => {
    const randomQuote = quotesData.quotes[Math.floor(Math.random() * quotesData.quotes.length)];
    setCurrentQuote(randomQuote);
  }, []);

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Welcome, {student?.name}</h1>
          <p className="text-gray-600">Logged in at {formatDate(loginTime)}</p>
        </div>

        <div className="border-2 border-primary-200 rounded-lg p-8 mb-8">
          <div className="max-w-3xl">
            <p className="text-lg font-medium mb-3 text-primary-800">{currentQuote.text}</p>
            <p className="chinese-quote text-primary-600">{currentQuote.chinese}</p>
            <p className="text-sm text-primary-700 mt-4">
              — {currentQuote.author}, <span className="italic">{currentQuote.source}</span>
            </p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Current Course</h2>
              </div>
              
              {currentCourse && <CourseCard course={currentCourse} />}
            </div>

            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">Completed Courses</h2>
                <button className="text-red-500 hover:text-red-600 font-medium">
                  Browse All Courses
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {completedCourses.map(course => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-6">News & Updates</h2>
            <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-200">
              {newsData.news.map(update => (
                <motion.button
                  key={update.id}
                  className="p-4 w-full text-left hover:bg-gray-50 transition-colors"
                  onClick={() => setSelectedNews(update)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm text-gray-500">{update.date}</span>
                    {update.important && (
                      <span className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full">
                        Important
                      </span>
                    )}
                  </div>
                  <h3 className="font-medium mb-1">{update.title}</h3>
                  <p className="text-sm text-gray-600">{update.description}</p>
                  <p className="text-sm text-gray-500 mt-2">By {update.author}</p>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedNews && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-6"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedNews(null);
              }
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-lg w-full max-w-2xl"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm text-gray-500">{selectedNews.date}</span>
                    {selectedNews.important && (
                      <span className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full">
                        Important
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-semibold">{selectedNews.title}</h2>
                </div>
                <button
                  onClick={() => setSelectedNews(null)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6">
                <p className="text-gray-600 mb-4">{selectedNews.description}</p>
                <p className="text-sm text-gray-500">Posted by {selectedNews.author}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default StudentPage;