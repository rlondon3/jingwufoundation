import React from 'react';
import type { Lesson } from '../../types';

interface ArticleEditorProps {
  content: Lesson['content'];
  onChange: (content: Lesson['content']) => void;
}

const ArticleEditor = ({ content, onChange }: ArticleEditorProps) => {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Article Content
      </label>
      <textarea
        value={content.text || ''}
        onChange={(e) =>
          onChange({
            ...content,
            text: e.target.value
          })
        }
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
        rows={12}
        placeholder="Write your article content here..."
      />
    </div>
  );
};

export default ArticleEditor;