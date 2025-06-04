import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import type { Course } from '../../types';

interface CourseEditorProps {
  course?: Course;
  onSave: (course: Course) => void;
  onClose: () => void;
}

const CourseEditor = ({ course: initialCourse, onSave, onClose }: CourseEditorProps) => {
  const [course, setCourse] = useState<Partial<Course>>(
    initialCourse || {
      title: '',
      description: '',
      thumbnail: '',
      instructor: '',
      skillLevel: 'beginner',
      prerequisites: [],
      learningObjectives: [],
      estimatedHours: 0,
      category: '',
      language: 'English',
      lastUpdated: new Date().toISOString().split('T')[0],
      rating: 0,
      enrolledStudents: 0,
      modules: [],
      pricing: {
        regular: 199.99,
        discounted: 149.99,
        currency: 'USD',
        installments: {
          available: true,
          months: 3,
          monthlyAmount: 49.99
        },
        features: [
          'Lifetime access to course content',
          'Certificate of completion',
          '1-on-1 feedback sessions',
          'Access to student community',
          'Mobile app access'
        ]
      }
    }
  );

  const [newPrerequisite, setNewPrerequisite] = useState('');
  const [newObjective, setNewObjective] = useState('');
  const [newFeature, setNewFeature] = useState('');

  const handlePrerequisiteKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addPrerequisite();
    }
  };

  const handleObjectiveKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addObjective();
    }
  };

  const handleFeatureKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addFeature();
    }
  };

  const addPrerequisite = () => {
    if (newPrerequisite.trim()) {
      const updatedPrerequisites = [...(course.prerequisites || []), newPrerequisite.trim()];
      setCourse(prev => ({
        ...prev,
        prerequisites: updatedPrerequisites
      }));
      setNewPrerequisite('');
    }
  };

  const removePrerequisite = (index: number) => {
    const updatedPrerequisites = (course.prerequisites || []).filter((_, i) => i !== index);
    setCourse(prev => ({
      ...prev,
      prerequisites: updatedPrerequisites
    }));
  };

  const addObjective = () => {
    if (newObjective.trim()) {
      const updatedObjectives = [...(course.learningObjectives || []), newObjective.trim()];
      setCourse(prev => ({
        ...prev,
        learningObjectives: updatedObjectives
      }));
      setNewObjective('');
    }
  };

  const removeObjective = (index: number) => {
    const updatedObjectives = (course.learningObjectives || []).filter((_, i) => i !== index);
    setCourse(prev => ({
      ...prev,
      learningObjectives: updatedObjectives
    }));
  };

  const addFeature = () => {
    if (newFeature.trim()) {
      const updatedFeatures = [...(course.pricing?.features || []), newFeature.trim()];
      setCourse(prev => ({
        ...prev,
        pricing: {
          ...(prev.pricing || {}),
          features: updatedFeatures
        }
      }));
      setNewFeature('');
    }
  };

  const removeFeature = (index: number) => {
    const updatedFeatures = (course.pricing?.features || []).filter((_, i) => i !== index);
    setCourse(prev => ({
      ...prev,
      pricing: {
        ...(prev.pricing || {}),
        features: updatedFeatures
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: course.id || `course-${Date.now()}`,
      title: course.title || 'Untitled Course',
      description: course.description || '',
      thumbnail: course.thumbnail || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1000&q=80',
      instructor: course.instructor || 'Instructor Name',
      duration: `${course.estimatedHours || 0}h 0m`,
      totalLessons: course.totalLessons || 0,
      completedLessons: course.completedLessons || 0,
      modules: course.modules || [],
      skillLevel: course.skillLevel || 'beginner',
      prerequisites: course.prerequisites || [],
      learningObjectives: course.learningObjectives || [],
      estimatedHours: course.estimatedHours || 0,
      category: course.category || 'General',
      language: course.language || 'English',
      lastUpdated: new Date().toISOString().split('T')[0],
      rating: course.rating || 0,
      enrolledStudents: course.enrolledStudents || 0,
      pricing: {
        regular: course.pricing?.regular || 199.99,
        discounted: course.pricing?.discounted || 149.99,
        currency: course.pricing?.currency || 'USD',
        installments: {
          available: course.pricing?.installments?.available ?? true,
          months: course.pricing?.installments?.months || 3,
          monthlyAmount: course.pricing?.installments?.monthlyAmount || 49.99
        },
        features: course.pricing?.features || [
          'Lifetime access to course content',
          'Certificate of completion',
          '1-on-1 feedback sessions',
          'Access to student community',
          'Mobile app access'
        ]
      }
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white">
          <h2 className="text-lg font-semibold">
            {initialCourse ? 'Edit Course' : 'Create New Course'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Course Title
              </label>
              <input
                type="text"
                value={course.title}
                onChange={(e) => setCourse({ ...course, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Enter course title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <input
                type="text"
                value={course.category}
                onChange={(e) => setCourse({ ...course, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="e.g., Martial Arts, Self Defense"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={course.description}
              onChange={(e) => setCourse({ ...course, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              rows={4}
              placeholder="Enter course description"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Thumbnail URL
              </label>
              <input
                type="url"
                value={course.thumbnail}
                onChange={(e) => setCourse({ ...course, thumbnail: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Enter thumbnail URL"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Instructor Name
              </label>
              <input
                type="text"
                value={course.instructor}
                onChange={(e) => setCourse({ ...course, instructor: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Enter instructor name"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Skill Level
              </label>
              <select
                value={course.skillLevel}
                onChange={(e) => setCourse({ ...course, skillLevel: e.target.value as Course['skillLevel'] })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Language
              </label>
              <input
                type="text"
                value={course.language}
                onChange={(e) => setCourse({ ...course, language: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="e.g., English"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estimated Hours
              </label>
              <input
                type="number"
                min="0"
                value={course.estimatedHours}
                onChange={(e) => setCourse({ ...course, estimatedHours: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Regular Price
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={course.pricing?.regular || 0}
                  onChange={(e) => setCourse({
                    ...course,
                    pricing: {
                      ...(course.pricing || {}),
                      regular: parseFloat(e.target.value) || 0
                    }
                  })}
                  className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Discounted Price
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={course.pricing?.discounted || 0}
                  onChange={(e) => setCourse({
                    ...course,
                    pricing: {
                      ...(course.pricing || {}),
                      discounted: parseFloat(e.target.value) || 0
                    }
                  })}
                  className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Installments Available
              </label>
              <select
                value={course.pricing?.installments?.available ? 'true' : 'false'}
                onChange={(e) => setCourse({
                  ...course,
                  pricing: {
                    ...(course.pricing || {}),
                    installments: {
                      ...(course.pricing?.installments || {}),
                      available: e.target.value === 'true'
                    }
                  }
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Number of Months
              </label>
              <input
                type="number"
                min="1"
                value={course.pricing?.installments?.months || 3}
                onChange={(e) => setCourse({
                  ...course,
                  pricing: {
                    ...(course.pricing || {}),
                    installments: {
                      ...(course.pricing?.installments || {}),
                      months: parseInt(e.target.value) || 3
                    }
                  }
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Monthly Amount
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={course.pricing?.installments?.monthlyAmount || 0}
                  onChange={(e) => setCourse({
                    ...course,
                    pricing: {
                      ...(course.pricing || {}),
                      installments: {
                        ...(course.pricing?.installments || {}),
                        monthlyAmount: parseFloat(e.target.value) || 0
                      }
                    }
                  })}
                  className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Prerequisites
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newPrerequisite}
                onChange={(e) => setNewPrerequisite(e.target.value)}
                onKeyDown={handlePrerequisiteKeyDown}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Add a prerequisite"
              />
              <button
                type="button"
                onClick={addPrerequisite}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {course.prerequisites?.map((prerequisite, index) => (
                <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
                  <span>{prerequisite}</span>
                  <button
                    type="button"
                    onClick={() => removePrerequisite(index)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Learning Objectives
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newObjective}
                onChange={(e) => setNewObjective(e.target.value)}
                onKeyDown={handleObjectiveKeyDown}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Add a learning objective"
              />
              <button
                type="button"
                onClick={addObjective}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {course.learningObjectives?.map((objective, index) => (
                <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
                  <span>{objective}</span>
                  <button
                    type="button"
                    onClick={() => removeObjective(index)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Course Features
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newFeature}
                onChange={(e) => setNewFeature(e.target.value)}
                onKeyDown={handleFeatureKeyDown}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Add a course feature"
              />
              <button
                type="button"
                onClick={addFeature}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {course.pricing?.features?.map((feature, index) => (
                <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
                  <span>{feature}</span>
                  <button
                    type="button"
                    onClick={() => removeFeature(index)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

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
        </form>
      </div>
    </div>
  );
};

export default CourseEditor;