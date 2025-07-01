import React, { useState, useEffect } from 'react';
import type { Lesson } from '../../types';

interface ArticleEditorProps {
  content: Lesson['content'];
  onChange: (content: Lesson['content']) => void;
}

const ArticleEditor = ({ content, onChange }: ArticleEditorProps) => {
  const [text, setText] = useState(content.text || '');

  // Update local state when content prop changes (e.g., after refresh)
  useEffect(() => {
    setText(content.text || '');
  }, [content.text]);

  const handleTextBlur = () => {
    console.log('ArticleEditor text onBlur:', text);
    onChange({
      ...content,
      text
    });
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Article Content
      </label>
      <textarea
        value={text}
        onChange={(e) => {
          console.log('ArticleEditor text onChange:', e.target.value);
          setText(e.target.value);
        }}
        onBlur={handleTextBlur}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
        rows={12}
        placeholder="Write your article content here..."
      />
    </div>
  );
};

export default ArticleEditor;