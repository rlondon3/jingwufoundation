import React from 'react';
import { X, ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import type { Lesson } from '../../types';

interface LessonViewerProps {
  lesson: Lesson;
  onClose: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onMarkComplete: (lessonId: string) => void;
  hasNext: boolean;
  hasPrevious: boolean;
}

const LessonViewer = ({
  lesson,
  onClose,
  onNext,
  onPrevious,
  onMarkComplete,
  hasNext,
  hasPrevious
}: LessonViewerProps) => {
  const renderLessonContent = () => {
    switch (lesson.type) {
      case 'video':
        return (
          <div className="space-y-4">
            {lesson.content.videoUrl ? (
              <div className="aspect-video bg-black rounded-lg overflow-hidden">
                <video
                  controls
                  className="w-full h-full"
                  src={lesson.content.videoUrl}
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            ) : (
              <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                <p className="text-gray-500">No video URL provided</p>
              </div>
            )}
            {lesson.content.description && (
              <div className="prose max-w-none">
                <p className="text-gray-700">{lesson.content.description}</p>
              </div>
            )}
          </div>
        );

      case 'article':
        return (
          <div className="prose max-w-none">
            {lesson.content.text ? (
              <div className="whitespace-pre-wrap text-gray-700">
                {lesson.content.text}
              </div>
            ) : (
              <p className="text-gray-500">No article content available</p>
            )}
          </div>
        );

      case 'quiz':
        return (
          <div className="space-y-6">
            {lesson.content.questions && lesson.content.questions.length > 0 ? (
              lesson.content.questions.map((question: any, index: number) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium mb-3">
                    Question {index + 1}: {question.question}
                  </h4>
                  <div className="space-y-2">
                    {question.options?.map((option: string, optionIndex: number) => (
                      <label key={optionIndex} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name={`question-${index}`}
                          value={optionIndex}
                          className="w-4 h-4 text-secondary-600"
                        />
                        <span>{option}</span>
                      </label>
                    ))}
                  </div>
                  {question.explanation && (
                    <div className="mt-3 p-3 bg-blue-50 rounded border-l-4 border-blue-400">
                      <p className="text-sm text-blue-800">
                        <strong>Explanation:</strong> {question.explanation}
                      </p>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p className="text-gray-500">No quiz questions available</p>
            )}
          </div>
        );

      default:
        return <p className="text-gray-500">Unknown lesson type</p>;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold">{lesson.title}</h2>
            <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded uppercase">
              {lesson.type}
            </span>
            {lesson.completed && (
              <CheckCircle className="w-5 h-5 text-green-500" />
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">
          {renderLessonContent()}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-200">
          <button
            onClick={onPrevious}
            disabled={!hasPrevious}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              hasPrevious
                ? 'text-gray-700 hover:bg-gray-100'
                : 'text-gray-400 cursor-not-allowed'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <div className="flex items-center gap-3">
            {!lesson.completed && (
              <button
                onClick={() => onMarkComplete(lesson.id)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Mark as Complete
              </button>
            )}
          </div>

          <button
            onClick={onNext}
            disabled={!hasNext}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              hasNext
                ? 'text-gray-700 hover:bg-gray-100'
                : 'text-gray-400 cursor-not-allowed'
            }`}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default LessonViewer;