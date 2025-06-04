import React from 'react';
import { X } from 'lucide-react';
import type { Lesson } from '../../types';
import VideoEditor from './VideoEditor';
import ArticleEditor from './ArticleEditor';
import QuizEditor from './QuizEditor';

interface LessonEditorProps {
  lesson: Lesson;
  onUpdate: (updates: Partial<Lesson>) => void;
  onClose: () => void;
}

const LessonEditor = ({ lesson, onUpdate, onClose }: LessonEditorProps) => {
  const renderContentEditor = () => {
    const handleContentUpdate = (content: Lesson['content']) => {
      onUpdate({ content });
    };

    switch (lesson.type) {
      case 'video':
        return <VideoEditor content={lesson.content} onChange={handleContentUpdate} />;
      case 'article':
        return <ArticleEditor content={lesson.content} onChange={handleContentUpdate} />;
      case 'quiz':
        return <QuizEditor content={lesson.content} onChange={handleContentUpdate} />;
      default:
        return null;
    }
  };

  const handleSave = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Edit {lesson.type.charAt(0).toUpperCase() + lesson.type.slice(1)} Lesson</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto max-h-[calc(90vh-8rem)]">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Lesson Title
            </label>
            <input
              type="text"
              value={lesson.title}
              onChange={(e) => onUpdate({ title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          {lesson.type === 'video' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration
              </label>
              <input
                type="text"
                value={lesson.duration}
                onChange={(e) => onUpdate({ duration: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="e.g., 10:30"
              />
            </div>
          )}

          {renderContentEditor()}
        </div>

        <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default LessonEditor;