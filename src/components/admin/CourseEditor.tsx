import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { Course } from '../../types';
import coursesData from '../../data/courses.json';

interface CourseEditorProps {
  course?: Course;
  onSave: (course: Course) => void;
  onClose: () => void;
}

const CourseEditor = ({ course: initialCourse, onSave, onClose }: CourseEditorProps) => {
  // Component implementation remains the same until the buttons
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Rest of the component remains unchanged until the buttons */}
        <div className="flex justify-end gap-2 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors"
          >
            {initialCourse ? 'Save Changes' : 'Create Course'}
          </button>
        </div>
        {/* Rest of the component remains unchanged */}
      </div>
    </div>
  );
};

export default CourseEditor;

export default CourseEditor