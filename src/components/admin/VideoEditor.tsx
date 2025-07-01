import React, { useState, useEffect } from 'react';
import { Upload } from 'lucide-react';
import type { Lesson } from '../../types';

interface VideoEditorProps {
  content: Lesson['content'];
  onChange: (content: Lesson['content']) => void;
}

const VideoEditor = ({ content, onChange }: VideoEditorProps) => {
  const [videoUrl, setVideoUrl] = useState(content.videoUrl || '');
  const [description, setDescription] = useState(content.description || '');
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

  // Update local state when content prop changes (e.g., after refresh)
  useEffect(() => {
    setVideoUrl(content.videoUrl || '');
    setDescription(content.description || '');
  }, [content.videoUrl, content.description]);

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // File validation
    if (file.size > 100 * 1024 * 1024) { // 100MB limit for videos
      alert('Please choose a video smaller than 100MB');
      return;
    }

    if (!file.type.startsWith('video/')) {
      alert('Please choose a video file');
      return;
    }

    try {
      setIsUploadingVideo(true);

      // Prepare FormData for Cloudinary
      const uploadData = new FormData();
      uploadData.append('file', file);
      uploadData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
      uploadData.append('folder', 'lesson-videos');
      uploadData.append('resource_type', 'video'); // Important for video uploads

      // Upload to Cloudinary
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/video/upload`,
        {
          method: 'POST',
          body: uploadData,
        }
      );

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();
      
      // Update with Cloudinary URL
      const uploadedVideoUrl = data.secure_url;
      setVideoUrl(uploadedVideoUrl);
      
      // Immediately update parent component
      onChange({
        ...content,
        videoUrl: uploadedVideoUrl
      });

      console.log('Video uploaded successfully:', uploadedVideoUrl);
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload video. Please try again.');
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleVideoUrlBlur = () => {
    console.log('VideoEditor videoUrl onBlur:', videoUrl);
    onChange({
      ...content,
      videoUrl
    });
  };

  const handleDescriptionBlur = () => {
    console.log('VideoEditor description onBlur:', description);
    onChange({
      ...content,
      description
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Video URL
        </label>
        <div className="flex gap-2">
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => {
              console.log('VideoEditor videoUrl onChange:', e.target.value);
              setVideoUrl(e.target.value);
            }}
            onBlur={handleVideoUrlBlur}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            placeholder="https://example.com/video.mp4 or upload video"
          />
          <div className="relative">
            <label
              htmlFor="video-upload"
              className={`flex items-center justify-center w-10 h-10 bg-secondary-500 text-white rounded-lg cursor-pointer hover:bg-secondary-600 transition-colors ${
                isUploadingVideo ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <Upload className="w-5 h-5" />
            </label>
            <input
              type="file"
              id="video-upload"
              accept="video/*"
              onChange={handleVideoUpload}
              className="hidden"
              disabled={isUploadingVideo}
            />
          </div>
        </div>
        {isUploadingVideo && (
          <p className="text-sm text-blue-600 mt-1">Uploading video...</p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => {
            console.log('VideoEditor description onChange:', e.target.value);
            setDescription(e.target.value);
          }}
          onBlur={handleDescriptionBlur}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
          rows={4}
          placeholder="Enter video description"
        />
      </div>
    </div>
  );
};

export default VideoEditor;