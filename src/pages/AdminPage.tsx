import React, { useState, useEffect } from 'react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus, Book, Pencil, Megaphone, X, Star, Clock, Users, CheckCircle } from 'lucide-react';
import SortableModule from '../components/admin/SortableModule';
import CourseEditor from '../components/admin/CourseEditor';
import type { Course, Module, Lesson } from '../types';
import coursesData from '../data/courses.json';
import newsData from '../data/news.json';
import communityData from '../data/community.json';
import studentProgressData from '../data/studentProgress.json';

const AdminPage = () => {
  const [courses, setCourses] = useState<Course[]>(coursesData.courses);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [editingNews, setEditingNews] = useState<any>(null);
  const [news, setNews] = useState(newsData.news);
  const [selectedQuiz, setSelectedQuiz] = useState<any>(null);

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getModuleName = (courseId: string, moduleId: string) => {
    const course = courses.find(c => c.id === courseId);
    const module = course?.modules.find(m => m.id === moduleId);
    return module?.title || 'Unknown Module';
  };

  const getQuizzes = (courseId: string) => {
    const course = courses.find(c => c.id === courseId);
    return course?.modules.flatMap(module => 
      module.lessons.filter(lesson => lesson.type === 'quiz')
    ) || [];
  };

  const getStudentProgress = (courseId: string) => {
    const students = communityData.students.filter(student => 
      studentProgressData.studentProgress.some(p => 
        p.courseId === courseId && p.studentId === student.id
      )
    );

    return students.map(student => {
      const progress = studentProgressData.studentProgress.find(p => 
        p.courseId === courseId && p.studentId === student.id
      );

      return {
        student,
        progress,
        lastModule: getModuleName(courseId, progress?.lastModuleCompleted || ''),
        lastLogin: progress?.lastLogin ? formatDate(progress.lastLogin) : 'Never',
        rating: progress?.rating || 0,
        quizzes: progress?.quizzes || []
      };
    });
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
      <div className="max-w-6xl mx-auto">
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
                  className="flex items-center gap-2 bg-secondary-500 text-white px-4 py-2 rounded-lg hover:bg-secondary-600 transition-colors"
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

            <h2 className="text-xl font-semibold mb-4">Course Management</h2>
            <div className="space-y-6">
              {courses.map(course => {
                const studentProgress = getStudentProgress(course.id);
                const quizzes = getQuizzes(course.id);
                
                return (
                  <div key={course.id} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <div className="p-4 border-b border-gray-200">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-semibold">{course.title}</h3>
                          <p className="text-sm text-gray-500">{course.instructor}</p>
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
                            Manage Content
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-4 mb-6">
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <div className="flex items-center gap-2 text-gray-600 mb-1">
                            <Users className="w-4 h-4" />
                            <span className="text-sm">Enrolled Students</span>
                          </div>
                          <span className="text-2xl font-bold">{studentProgress.length}</span>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <div className="flex items-center gap-2 text-gray-600 mb-1">
                            <Star className="w-4 h-4" />
                            <span className="text-sm">Average Rating</span>
                          </div>
                          <span className="text-2xl font-bold">
                            {(studentProgress.reduce((acc, curr) => acc + curr.rating, 0) / studentProgress.length || 0).toFixed(1)}
                          </span>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <div className="flex items-center gap-2 text-gray-600 mb-1">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-sm">Quizzes</span>
                          </div>
                          <span className="text-2xl font-bold">{quizzes.length}</span>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <div className="flex items-center gap-2 text-gray-600 mb-1">
                            <Clock className="w-4 h-4" />
                            <span className="text-sm">Duration</span>
                          </div>
                          <span className="text-2xl font-bold">{course.duration}</span>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="text-left text-sm text-gray-500 border-b border-gray-200">
                              <th className="pb-2">Student</th>
                              <th className="pb-2">Last Module</th>
                              <th className="pb-2">Last Login</th>
                              <th className="pb-2">Rating</th>
                              <th className="pb-2">Quiz Performance</th>
                              <th className="pb-2"></th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {studentProgress.map(({ student, lastModule, lastLogin, rating, quizzes }) => (
                              <tr key={student.id} className="text-sm">
                                <td className="py-3">
                                  <div className="flex items-center gap-2">
                                    <img
                                      src={student.avatar}
                                      alt={student.name}
                                      className="w-8 h-8 rounded-full object-cover"
                                    />
                                    <div>
                                      <p className="font-medium">{student.name}</p>
                                      <p className="text-gray-500">{student.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3">{lastModule}</td>
                                <td className="py-3">{lastLogin}</td>
                                <td className="py-3">
                                  <div className="flex items-center gap-1">
                                    <Star className="w-4 h-4 text-yellow-400 fill-current" />
                                    <span>{rating}</span>
                                  </div>
                                </td>
                                <td className="py-3">
                                  {quizzes.length > 0 ? (
                                    <div>
                                      <span className="font-medium">
                                        {(quizzes.reduce((acc, q) => acc + q.score, 0) / quizzes.length).toFixed(1)}%
                                      </span>
                                      <span className="text-gray-500 ml-1">
                                        ({quizzes.length} completed)
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-gray-500">No quizzes taken</span>
                                  )}
                                </td>
                                <td className="py-3">
                                  <button
                                    onClick={() => setSelectedQuiz({ student, quizzes })}
                                    className="text-secondary-500 hover:text-secondary-600"
                                  >
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })}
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
                        className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors"
                      >
                        {editingNews ? 'Save Changes' : 'Add News'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {selectedQuiz && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold">
                        Quiz Results - {selectedQuiz.student.name}
                      </h2>
                      <button
                        onClick={() => setSelectedQuiz(null)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4">
                    {selectedQuiz.quizzes.map((quiz: any) => (
                      <div key={quiz.quizId} className="mb-6 last:mb-0">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-medium">Quiz Score: {quiz.score}%</h3>
                          <span className="text-sm text-gray-500">
                            Completed: {formatDate(quiz.completedAt)}
                          </span>
                        </div>

                        <div className="space-y-4">
                          {quiz.answers.map((answer: any) => {
                            const question = getQuizzes(selectedCourse?.id || '').find(q => 
                              q.content.questions?.some(question => question.id === answer.questionId)
                            )?.content.questions?.find(q => q.id === answer.questionId);

                            return question ? (
                              <div key={answer.questionId} className="bg-gray-50 p-4 rounded-lg">
                                <p className="font-medium mb-2">{question.text}</p>
                                <div className="space-y-2">
                                  {question.options.map((option: string, index: number) => (
                                    <div
                                      key={index}
                                      className={`p-2 rounded ${
                                        index === answer.selectedAnswer
                                          ? answer.isCorrect
                                            ? 'bg-green-100 text-green-700'
                                            : 'bg-red-100 text-red-700'
                                          : index === question.correctAnswer
                                          ? 'bg-green-100 text-green-700'
                                          : 'bg-gray-100'
                                      }`}
                                    >
                                      {option}
                                    </div>
                                  ))}
                                </div>
                                {!answer.isCorrect && (
                                  <p className="mt-2 text-sm text-gray-600">
                                    <span className="font-medium">Explanation:</span> {question.explanation}
                                  </p>
                                )}
                              </div>
                            ) : null;
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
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
                className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-secondary-600 transition-colors"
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