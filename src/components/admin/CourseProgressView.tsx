import React from 'react';
import { Star, Clock, X } from 'lucide-react';
import type { Course } from '../../types';
import communityData from '../../data/community.json';
import studentProgressData from '../../data/studentProgress.json';

interface CourseProgressViewProps {
  course: Course;
  onClose: () => void;
}

const CourseProgressView = ({ course, onClose }: CourseProgressViewProps) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getModuleName = (moduleId: string) => {
    const module = course.modules.find(m => m.id === moduleId);
    return module?.title || 'Unknown Module';
  };

  const studentProgress = studentProgressData.studentProgress
    .filter(progress => progress.courseId === course.id)
    .map(progress => {
      const student = communityData.students.find(s => s.id === progress.studentId);
      return {
        student,
        progress,
        lastModule: getModuleName(progress.lastModuleCompleted),
        lastLogin: progress.lastLogin ? formatDate(progress.lastLogin) : 'Never',
        rating: progress.rating || 0,
        quizzes: progress.quizzes || []
      };
    });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-6">
      <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">{course.title}</h2>
            <p className="text-sm text-gray-500">Student Progress Overview</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4">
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
                  <tr key={student?.id} className="text-sm">
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <img
                          src={student?.avatar}
                          alt={student?.name}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <div>
                          <p className="font-medium">{student?.name}</p>
                          <p className="text-gray-500">{student?.email}</p>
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
                        onClick={() => {
                          // Handle viewing quiz details
                          console.log('View quiz details for student:', student?.id);
                        }}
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
    </div>
  );
};

export default CourseProgressView;