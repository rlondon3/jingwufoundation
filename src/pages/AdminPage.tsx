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

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: any) => {
    const { active, over } = event;

    if (active.id !== over.id && selectedCourse) {
      const modules = [...selectedCourse.modules];
      const oldIndex = modules.findIndex((m) => m.id === active.id);
      const newIndex = modules.findIndex((m) => m.id === over.id);
      const newModules = arrayMove(modules, oldIndex, newIndex);
      
      const updatedCourse = { ...selectedCourse, modules: newModules };
      setSelectedCourse(updatedCourse);
      setCourses(courses.map(c => 
        c.id === updatedCourse.id ? updatedCourse : c
      ));
    }
  };

  const handleSaveCourse = (course: Course) => {
    if (editingCourse) {
      setCourses(courses.map(c => c.id === course.id ? course : c));
      setEditingCourse(null);
    } else {
      setCourses([...courses, course]);
    }
    setShowCourseModal(false);
  };

  const handleEditCourse = (course: Course) => {
    setEditingCourse(course);
    setShowCourseModal(true);
  };

  const handleSaveNews = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    const newsItem = {
      id: editingNews ? editingNews.id : `news-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      title: formData.get('title'),
      description: formData.get('description'),
      author: formData.get('author'),
      important: formData.get('important') === 'true'
    };

    if (editingNews) {
      setNews(news.map(n => n.id === editingNews.id ? newsItem : n));
    } else {
      setNews([newsItem, ...news]);
    }

    setShowNewsModal(false);
    setEditingNews(null);
  };

  const handleDeleteNews = (id: string) => {
    setNews(news.filter(n => n.id !== id));
  };

  const addModule = () => {
    if (!selectedCourse) return;

    const newModule: Module = {
      id: `module-${Date.now()}`,
      title: `New Module`,
      description: 'Add a description',
      lessons: []
    };

    const updatedCourse = {
      ...selectedCourse,
      modules: [...selectedCourse.modules, newModule]
    };

    setSelectedCourse(updatedCourse);
    setCourses(courses.map(c => 
      c.id === selectedCourse.id ? updatedCourse : c
    ));
  };

  const updateModule = (moduleId: string, updates: Partial<Module>) => {
    if (!selectedCourse) return;

    const updatedCourse = {
      ...selectedCourse,
      modules: selectedCourse.modules.map(module => 
        module.id === moduleId ? { ...module, ...updates } : module
      )
    };

    setSelectedCourse(updatedCourse);
    setCourses(courses.map(c => 
      c.id === selectedCourse.id ? updatedCourse : c
    ));
  };

  const deleteModule = (moduleId: string) => {
    if (!selectedCourse) return;

    const updatedCourse = {
      ...selectedCourse,
      modules: selectedCourse.modules.filter(module => module.id !== moduleId)
    };

    setSelectedCourse(updatedCourse);
    setCourses(courses.map(c => 
      c.id === selectedCourse.id ? updatedCourse : c
    ));
  };

  const addLesson = (moduleId: string, type: Lesson['type']) => {
    if (!selectedCourse) return;

    const newLesson: Lesson = {
      id: `lesson-${Date.now()}`,
      title: 'New Lesson',
      type,
      duration: '0:00',
      completed: false,
      content: type === 'quiz' ? { questions: [] } : {}
    };

    const updatedCourse = {
      ...selectedCourse,
      modules: selectedCourse.modules.map(module =>
        module.id === moduleId
          ? { ...module, lessons: [...module.lessons, newLesson] }
          : module
      )
    };

    setSelectedCourse(updatedCourse);
    setCourses(courses.map(c => 
      c.id === selectedCourse.id ? updatedCourse : c
    ));
  };

  const updateLesson = (moduleId: string, lessonId: string, updates: Partial<Lesson>) => {
    if (!selectedCourse) return;

    const updatedCourse = {
      ...selectedCourse,
      modules: selectedCourse.modules.map(module =>
        module.id === moduleId
          ? {
              ...module,
              lessons: module.lessons.map(lesson =>
                lesson.id === lessonId ? { ...lesson, ...updates } : lesson
              )
            }
          : module
      )
    };

    setSelectedCourse(updatedCourse);
    setCourses(courses.map(c => 
      c.id === selectedCourse.id ? updatedCourse : c
    ));
  };

  const deleteLesson = (moduleId: string, lessonId: string) => {
    if (!selectedCourse) return;

    const updatedCourse = {
      ...selectedCourse,
      modules: selectedCourse.modules.map(module =>
        module.id === moduleId
          ? { ...module, lessons: module.lessons.filter(lesson => lesson.id !== lessonId) }
          : module
      )
    };

    setSelectedCourse(updatedCourse);
    setCourses(courses.map(c => 
      c.id === selectedCourse.id ? updatedCourse : c
    ));
  };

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
                  className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                >
                  <Megaphone className="w-5 h-5" />
                  Add News
                </button>
                <button
                  onClick={() => {
                    setEditingCourse(null);
                    setShowCourseModal(true);
                  }}
                  className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Course
                </button>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4">News & Updates</h2>
              <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-200">
                {news.map(item => (
                  <div key={item.id} className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">{item.date}</span>
                        {item.important && (
                          <span className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full">
                            Important
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingNews(item);
                            setShowNewsModal(true);
                          }}
                          className="text-gray-400 hover:text-blue-500 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteNews(item.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <h3 className="font-medium mb-1">{item.title}</h3>
                    <p className="text-sm text-gray-600">{item.description}</p>
                    <p className="text-sm text-gray-500 mt-2">By {item.author}</p>
                  </div>
                ))}
              </div>
            </div>

            <h2 className="text-xl font-semibold mb-4">Courses</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {courses.map(course => (
                <div
                  key={course.id}
                  className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                >
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-4">
                    <h3 className="font-semibold text-lg mb-2">{course.title}</h3>
                    <p className="text-gray-600 text-sm mb-4 h-12 line-clamp-2">{course.description || 'No description'}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <Book className="w-4 h-4" />
                        <span>{course.modules.length} modules</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditCourse(course)}
                          className="p-2 text-gray-500 hover:text-secondary-500 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setSelectedCourse(course)}
                          className="px-3 py-1 bg-secondary-500 text-white rounded hover:bg-secondary-600 transition-colors"
                        >
                          Manage
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {showCourseModal && (
              <CourseEditor
                course={editingCourse || undefined}
                onSave={handleSaveCourse}
                onClose={() => {
                  setShowCourseModal(false);
                  setEditingCourse(null);
                }}
              />
            )}

            {/* News Modal */}
            {showNewsModal && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg w-full max-w-lg">
                  <div className="flex items-center justify-between p-4 border-b border-gray-200">
                    <h2 className="text-lg font-semibold">
                      {editingNews ? 'Edit News' : 'Add News'}
                    </h2>
                    <button
                      onClick={() => {
                        setShowNewsModal(false);
                        setEditingNews(null);
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveNews} className="p-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        name="title"
                        defaultValue={editingNews?.title}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        name="description"
                        defaultValue={editingNews?.description}
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Author
                      </label>
                      <input
                        type="text"
                        name="author"
                        defaultValue={editingNews?.author}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        name="important"
                        id="important"
                        value="true"
                        defaultChecked={editingNews?.important}
                        className="rounded text-red-500 focus:ring-red-500"
                      />
                      <label htmlFor="important" className="text-sm text-gray-700">
                        Mark as important
                      </label>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setShowNewsModal(false);
                          setEditingNews(null);
                        }}
                        className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                      >
                        {editingNews ? 'Save Changes' : 'Add News'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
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
                className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Module
              </button>
            </div>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={selectedCourse.modules.map(m => m.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-6">
                  {selectedCourse.modules.map((module) => (
                    <SortableModule
                      key={module.id}
                      module={module}
                      onUpdate={updateModule}
                      onDelete={deleteModule}
                      onAddLesson={addLesson}
                      onUpdateLesson={updateLesson}
                      onDeleteLesson={deleteLesson}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminPage;