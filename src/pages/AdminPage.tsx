import React, { useState, useEffect } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus, Book, Pencil, Megaphone, X } from 'lucide-react';
import SortableModule from '../components/admin/SortableModule';
import CourseEditor from '../components/admin/CourseEditor';
import type { Course, Module, Lesson } from '../types';
import coursesData from '../data/courses.json';
import newsData from '../data/news.json';

const AdminPage = () => {
  const [courses, setCourses] = useState<Course[]>(coursesData.courses);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [editingNews, setEditingNews] = useState<any>(null);
  const [news, setNews] = useState(newsData.news);

  // Rest of the component code remains unchanged until the return statement

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {!selectedCourse ? (
          <>
            <div className="flex items-center justify-between mb-8">
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditingNews(null);
                    setShowNewsModal(true);
                  }}
                  className="flex items-center gap-2 bg-primary-100 text-primary-800 px-4 py-2 rounded-lg hover:bg-primary-200 transition-colors"
                >
                  <Megaphone className="w-5 h-5" />
                  Add News
                </button>
                <button
                  onClick={() => {
                    setEditingCourse(null);
                    setShowCourseModal(true);
                  }}
                  className="flex items-center gap-2 bg-primary-800 text-white px-4 py-2 rounded-lg hover:bg-primary-900 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Course
                </button>
              </div>
            </div>

            {/* Rest of the component remains unchanged */}
          </>
        ) : (
          <>
            <div className="flex items-center gap-4 mb-8">
              <button
                onClick={() => setSelectedCourse(null)}
                className="text-gray-600 hover:text-gray-900"
              >
                ← Back to Courses
              </button>
              <h1 className="text-2xl font-bold">{selectedCourse.title}</h1>
            </div>

            <div className="flex items-center justify-between mb-8">
              <h2 className="text-lg font-semibold">Course Modules</h2>
              <button
                onClick={addModule}
                className="flex items-center gap-2 bg-secondary-500 text-white px-4 py-2 rounded-lg hover:bg-secondary-600 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Module
              </button>
            </div>

            {/* Rest of the component remains unchanged */}
          </>
        )}

        {/* Rest of the component remains unchanged */}
      </div>
    </div>
  );
};

export default AdminPage;