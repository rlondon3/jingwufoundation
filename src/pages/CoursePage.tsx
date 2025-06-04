import React from 'react';
import { useParams } from 'react-router-dom';
import { Clock, Users, Star, CheckCircle, Play } from 'lucide-react';
import coursesData from '../data/courses.json';
import userData from '../data/users.json';

const CoursePage = () => {
  const { courseId } = useParams();
  const course = coursesData.courses.find(c => c.id === courseId);
  const student = userData.users.find(user => !user.isAdmin);
  
  if (!course) {
    return <div>Course not found</div>;
  }

  const isCompleted = student?.completedCourses?.includes(course.id);
  const totalLessons = course.modules.reduce((acc, module) => acc + module.lessons.length, 0);
  const completedLessons = course.modules.reduce((acc, module) => 
    acc + module.lessons.filter(lesson => lesson.completed).length, 0
  );

  return (
    <div className="ml-64 pt-16 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="h-64 relative">
            <img
              src={course.thumbnail}
              alt={course.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <h1 className="text-3xl font-bold mb-2">{course.title}</h1>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-400 fill-current" />
                  <span>{course.rating}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  <span>{course.duration}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  <span>{course.enrolledStudents} students</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <img
                  src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=64&h=64"
                  alt={course.instructor}
                  className="w-16 h-16 rounded-full"
                />
                <div>
                  <h3 className="font-medium text-lg">{course.instructor}</h3>
                  <p className="text-gray-500">Lead Instructor</p>
                </div>
              </div>
              {isCompleted ? (
                <button className="px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors font-medium">
                  Review Course
                </button>
              ) : (
                <button className="px-6 py-3 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors font-medium">
                  Continue Learning
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-6 mb-8">
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium mb-1">Skill Level</h4>
                <p className="text-gray-600">{course.skillLevel}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium mb-1">Language</h4>
                <p className="text-gray-600">{course.language}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium mb-1">Last Updated</h4>
                <p className="text-gray-600">{course.lastUpdated}</p>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Course Description</h2>
              <p className="text-gray-600">{course.description}</p>
            </div>

            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Prerequisites</h2>
              <ul className="list-disc list-inside space-y-2 text-gray-600">
                {course.prerequisites.map((prereq, index) => (
                  <li key={index}>{prereq}</li>
                ))}
              </ul>
            </div>

            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Learning Objectives</h2>
              <ul className="list-disc list-inside space-y-2 text-gray-600">
                {course.learningObjectives.map((objective, index) => (
                  <li key={index}>{objective}</li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-semibold mb-4">Course Content</h2>
              <div className="space-y-4">
                {course.modules.map((module, index) => (
                  <div key={module.id} className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="p-4 bg-gray-50 flex items-center justify-between">
                      <h3 className="font-medium">
                        Module {index + 1}: {module.title}
                      </h3>
                      <span className="text-sm text-gray-500">
                        {module.lessons.filter(l => l.completed).length} / {module.lessons.length} lessons
                      </span>
                    </div>
                    <div className="divide-y divide-gray-200">
                      {module.lessons.map(lesson => (
                        <div key={lesson.id} className="p-4 flex items-center gap-4">
                          {lesson.completed ? (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          ) : (
                            <Play className="w-5 h-5 text-gray-400" />
                          )}
                          <div className="flex-1">
                            <h4 className="font-medium">{lesson.title}</h4>
                            <p className="text-sm text-gray-500">{lesson.duration}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CoursePage;