import React, { useState, useRef, useEffect } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ChevronDown, ChevronRight, Plus, Trash2, Video, FileText, HelpCircle } from 'lucide-react';
import type { Module, Lesson } from '../../types';
import LessonEditor from './LessonEditor';

interface SortableModuleProps {
  module: Module;
  onUpdate: (moduleId: string, updates: Partial<Module>) => void;
  onDelete: (moduleId: string) => void;
  onAddLesson: (moduleId: string, type: Lesson['type']) => void;
  onUpdateLesson: (moduleId: string, lessonId: string, updates: Partial<Lesson>) => void;
  onDeleteLesson: (moduleId: string, lessonId: string) => void;
}

const SortableModule = ({
  module,
  onUpdate,
  onDelete,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson
}: SortableModuleProps) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: module.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowAddMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTitleClick = () => {
    if (!isEditing) setIsExpanded(!isExpanded);
  };

  const handleLessonClick = (lesson: Lesson) => {
    setEditingLesson(lesson);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-white rounded-lg border border-gray-200 overflow-visible"
    >
      <div className="flex items-center p-4 gap-4">
        <button {...attributes} {...listeners}>
          <GripVertical className="w-5 h-5 text-gray-400" />
        </button>

        <button onClick={handleTitleClick} className="flex-1">
          {isEditing ? (
            <input
              type="text"
              value={module.title}
              onChange={(e) => onUpdate(module.id, { title: e.target.value })}
              onBlur={() => setIsEditing(false)}
              onKeyDown={(e) => e.key === 'Enter' && setIsEditing(false)}
              className="w-full px-2 py-1 border border-gray-300 rounded"
              autoFocus
            />
          ) : (
            <div className="flex items-center gap-2">
              {isExpanded ? (
                <ChevronDown className="w-5 h-5" />
              ) : (
                <ChevronRight className="w-5 h-5" />
              )}
              <h3 className="font-medium">{module.title}</h3>
            </div>
          )}
        </button>

        <div className="flex items-center gap-2">
          <div className="relative inline-block" ref={dropdownRef}>
            <button
              onClick={() => setShowAddMenu(!showAddMenu)}
              className="flex items-center gap-2 bg-gray-100 text-gray-700 px-3 py-1.5 rounded hover:bg-gray-200 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Lesson
            </button>

            {showAddMenu && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-[100]">
                <button
                  onClick={() => {
                    onAddLesson(module.id, 'video');
                    setShowAddMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-left"
                >
                  <Video className="w-4 h-4" />
                  Video Lesson
                </button>
                <button
                  onClick={() => {
                    onAddLesson(module.id, 'article');
                    setShowAddMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-left"
                >
                  <FileText className="w-4 h-4" />
                  Article
                </button>
                <button
                  onClick={() => {
                    onAddLesson(module.id, 'quiz');
                    setShowAddMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 hover:bg-gray-50 text-left"
                >
                  <HelpCircle className="w-4 h-4" />
                  Quiz
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => onDelete(module.id)}
            className="text-gray-400 hover:text-red-500 transition-colors"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-200 p-4 space-y-3">
          {module.lessons.map((lesson) => (
            <button
              key={lesson.id}
              onClick={() => handleLessonClick(lesson)}
              className="w-full flex items-center gap-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {lesson.type === 'video' && <Video className="w-5 h-5 text-blue-500" />}
              {lesson.type === 'article' && <FileText className="w-5 h-5 text-green-500" />}
              {lesson.type === 'quiz' && <HelpCircle className="w-5 h-5 text-purple-500" />}

              <span className="flex-1 text-left">{lesson.title}</span>
              <span className="text-sm text-gray-500">{lesson.duration}</span>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteLesson(module.id, lesson.id);
                }}
                className="text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </button>
          ))}
        </div>
      )}

      {editingLesson && (
        <LessonEditor
          lesson={editingLesson}
          onUpdate={(updates) => {
            onUpdateLesson(module.id, editingLesson.id, updates);
          }}
          onClose={() => setEditingLesson(null)}
        />
      )}
    </div>
  );
};

export default SortableModule;