import React, { useState, useEffect } from 'react';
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
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const currentCourse = courses.find(course => course.id === student?.currentCourse);
  const completedCourses = courses.filter(course => 
    student?.completedCourses.includes(course.id)
  );

  useEffect(() => {
    // Update quote every day
    const randomQuote = quotesData.quotes[Math.floor(Math.random() * quotesData.quotes.length)];
    setCurrentQuote(randomQuote);

    // Update time every minute
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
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
          <h1 className="text-2xl font-bold mb-2">Welcome, {student?.name}</h1>
          <p className="text-gray-600">{formatDate(currentTime)}</p>
        </div>

        <div className="bg-primary-50 rounded-lg p-6 mb-8">
          <div className="max-w-3xl">
            <p className="text-xl font-medium mb-2 text-primary-800">{currentQuote.text}</p>
            <p className="text-lg mb-4 text-primary-600">{currentQuote.chinese}</p>
            <p className="text-sm text-primary-700">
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
                <div key={update.id} className="p-4">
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
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentPage;