import React from 'react';
import { CheckCircle, Circle, PlayCircle, FileText, HelpCircle } from 'lucide-react';
import type { Module, Lesson } from '../../types';

interface LessonSidebarProps {
  modules: Module[];
  currentLessonId: string;
  onLessonSelect: (lessonId: string) => void;
}

const LessonSidebar = ({ modules, currentLessonId, onLessonSelect }: LessonSidebarProps) => {
  const getLessonIcon = (type: Lesson['type'], completed: boolean) => {
    if (completed) return <CheckCircle className="w-5 h-5 text-green-500" />;
    
    switch (type) {
      case 'video':
        return <PlayCircle className="w-5 h-5 text-gray-400" />;
      case 'article':
        return <FileText className="w-5 h-5 text-gray-400" />;
      case 'quiz':
        return <HelpCircle className="w-5 h-5 text-gray-400" />;
      default:
        return <Circle className="w-5 h-5 text-gray-400" />;
    }
  };

  return (
    <div className="w-80 bg-white border-l border-gray-200 h-[calc(100vh-4rem)] overflow-y-auto">
      <div className="p-4">
        <h2 className="text-lg font-semibold mb-4">Course Content</h2>
        
        <div className="space-y-4">
          {modules.map((module) => (
            <div key={module.id}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium">{module.title}</h3>
                <span className="text-sm text-gray-500">
                  {module.lessons.filter(l => l.completed).length} / {module.lessons.length}
                </span>
              </div>
              
              <div className="space-y-1">
                {module.lessons.map((lesson) => (
                  <button
                    key={lesson.id}
                    onClick={() => onLessonSelect(lesson.id)}
                    className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition-colors ${
                      currentLessonId === lesson.id
                        ? 'bg-red-50 text-red-700'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    {getLessonIcon(lesson.type, lesson.completed)}
                    <div>
                      <p className="text-sm font-medium">{lesson.title}</p>
                      {lesson.type === 'video' && lesson.duration && (
                        <p className="text-xs text-gray-500">{lesson.duration}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LessonSidebar;