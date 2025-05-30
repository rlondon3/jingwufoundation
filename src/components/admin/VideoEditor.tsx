import React from 'react';
import type { Lesson } from '../../types';

interface VideoEditorProps {
  content: Lesson['content'];
  onChange: (content: Lesson['content']) => void;
}

const VideoEditor = ({ content, onChange }: VideoEditorProps) => {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Video URL
        </label>
        <input
          type="url"
          value={content.videoUrl || ''}
          onChange={(e) =>
            onChange({
              ...content,
              videoUrl: e.target.value
            })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          placeholder="https://example.com/video.mp4"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          value={content.description || ''}
          onChange={(e) =>
            onChange({
              ...content,
              description: e.target.value
            })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          rows={4}
          placeholder="Enter video description"
        />
      </div>
    </div>
  );
};

export default VideoEditor;