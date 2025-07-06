import React, { useState, useEffect } from 'react';
import { X, Upload } from 'lucide-react';
import { Resource } from '../../services/resourceService';
import courseService from '../../services/courseService';
import { Course } from '../../types';

interface ResourceEditorProps {
  resource?: Resource | null;
  onSave: (resource: Partial<Resource>) => void;
  onClose: () => void;
}

interface FormData {
  type: 'blog' | 'video' | 'audio';
  title: string;
  content: string;
  description: string;
  author: string;
  video_url: string;
  audio_url: string;
  thumbnail: string;
  duration: string;
  is_published: boolean;
  relatedCourses: string[];
  // Include other resource fields when editing
  id?: number;
  created_at?: string;
  updated_at?: string;
  related_courses?: number[];
  view_count?: number;
}

const ResourceEditor = ({ resource, onSave, onClose }: ResourceEditorProps) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    type: 'blog' as const,
    title: '',
    content: '',
    description: '',
    author: '',
    video_url: '',
    audio_url: '',
    thumbnail: '',
    duration: '',
    is_published: false,
    relatedCourses: []
  });

  // Load courses on component mount
  useEffect(() => {
    const loadCourses = async () => {
      try {
        setLoadingCourses(true);
        const coursesData = await courseService.getAllCourses();
        setCourses(coursesData);
      } catch (error) {
        console.error('Failed to load courses:', error);
      } finally {
        setLoadingCourses(false);
      }
    };
    loadCourses();
  }, []);

  // Convert course ID formats: database numeric (1,2,3) <-> frontend string ("1","2","3")
  const convertCourseIdsToForm = (dbIds: number[]): string[] => {
    return dbIds.map(id => id.toString());
  };

  const convertCourseIdsToApi = (formIds: string[]): number[] => {
    return formIds.map(id => parseInt(id, 10)).filter(id => !isNaN(id));
  };

  // Update the formData when resource changes
  useEffect(() => {
    if (resource) {
      setFormData({
        ...resource,
        // Ensure all fields have proper defaults for form
        content: resource.content || '',
        description: resource.description || '',
        video_url: resource.video_url || '',
        audio_url: resource.audio_url || '',
        thumbnail: resource.thumbnail || '',
        duration: resource.duration || '',
        // Map API format to form format - handle null values from array_agg
        // Convert numeric IDs to string IDs for form compatibility
        relatedCourses: resource.related_courses && resource.related_courses[0] !== null 
          ? convertCourseIdsToForm(resource.related_courses) 
          : [],
      });
    }
  }, [resource]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Convert form format back to API format - exclude fields not allowed in validation
    const { 
      relatedCourses, 
      id, 
      created_at, 
      updated_at, 
      related_courses, 
      view_count,
      ...resourceData 
    } = formData;
    const apiData: Partial<Resource> = {
      ...resourceData,
      // Convert string course IDs back to numbers for API
      related_courses: convertCourseIdsToApi(relatedCourses),
    };
    onSave(apiData);
  };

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
      uploadData.append('folder', 'resource-videos');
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
      setFormData({ ...formData, video_url: uploadedVideoUrl });

      console.log('Video uploaded successfully:', uploadedVideoUrl);
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload video. Please try again.');
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // File validation
    if (file.size > 50 * 1024 * 1024) { // 50MB limit for audio
      alert('Please choose an audio file smaller than 50MB');
      return;
    }

    if (!file.type.startsWith('audio/')) {
      alert('Please choose an audio file');
      return;
    }

    try {
      setIsUploadingAudio(true);

      // Prepare FormData for Cloudinary
      const uploadData = new FormData();
      uploadData.append('file', file);
      uploadData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
      uploadData.append('folder', 'resource-audio');
      uploadData.append('resource_type', 'video'); // Use 'video' for audio files in Cloudinary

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
      const uploadedAudioUrl = data.secure_url;
      setFormData({ ...formData, audio_url: uploadedAudioUrl });

      console.log('Audio uploaded successfully:', uploadedAudioUrl);
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload audio. Please try again.');
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // File validation
    if (file.size > 5 * 1024 * 1024) { // 5MB limit for thumbnails
      alert('Please choose an image smaller than 5MB');
      return;
    }

    if (!file.type.startsWith('image/')) {
      alert('Please choose an image file');
      return;
    }

    try {
      setIsUploadingThumbnail(true);

      // Prepare FormData for Cloudinary
      const uploadData = new FormData();
      uploadData.append('file', file);
      uploadData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
      uploadData.append('folder', 'resource-thumbnails');

      // Upload to Cloudinary
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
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
      const uploadedThumbnailUrl = data.secure_url;
      setFormData({ ...formData, thumbnail: uploadedThumbnailUrl });

      console.log('Thumbnail uploaded successfully:', uploadedThumbnailUrl);
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload thumbnail. Please try again.');
    } finally {
      setIsUploadingThumbnail(false);
    }
  };

  const handleCourseToggle = (courseId: string) => {
    const updatedCourses = formData.relatedCourses.includes(courseId)
      ? formData.relatedCourses.filter(id => id !== courseId)
      : [...formData.relatedCourses, courseId];
    
    setFormData({ ...formData, relatedCourses: updatedCourses });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">
            {resource ? 'Edit Resource' : 'Add New Resource'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Resource Type
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as 'blog' | 'video' | 'audio' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            >
              <option value="blog">Blog Post</option>
              <option value="video">Video</option>
              <option value="audio">Audio</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          {formData.type === 'blog' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Content
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={6}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>
          )}

          {formData.type === 'video' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Video URL
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={formData.video_url}
                  onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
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
          )}

          {formData.type === 'audio' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Audio URL
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={formData.audio_url}
                  onChange={(e) => setFormData({ ...formData, audio_url: e.target.value })}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="https://example.com/audio.mp3 or upload audio"
                />
                <div className="relative">
                  <label
                    htmlFor="audio-upload"
                    className={`flex items-center justify-center w-10 h-10 bg-secondary-500 text-white rounded-lg cursor-pointer hover:bg-secondary-600 transition-colors ${
                      isUploadingAudio ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <Upload className="w-5 h-5" />
                  </label>
                  <input
                    type="file"
                    id="audio-upload"
                    accept="audio/*"
                    onChange={handleAudioUpload}
                    className="hidden"
                    disabled={isUploadingAudio}
                  />
                </div>
              </div>
              {isUploadingAudio && (
                <p className="text-sm text-blue-600 mt-1">Uploading audio...</p>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Author
            </label>
            <input
              type="text"
              value={formData.author}
              onChange={(e) => setFormData({ ...formData, author: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="Brief description of the resource"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Thumbnail URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={formData.thumbnail}
                onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="https://example.com/thumbnail.jpg or upload image"
              />
              <div className="relative">
                <label
                  htmlFor="thumbnail-upload"
                  className={`flex items-center justify-center w-10 h-10 bg-secondary-500 text-white rounded-lg cursor-pointer hover:bg-secondary-600 transition-colors ${
                    isUploadingThumbnail ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  <Upload className="w-5 h-5" />
                </label>
                <input
                  type="file"
                  id="thumbnail-upload"
                  accept="image/*"
                  onChange={handleThumbnailUpload}
                  className="hidden"
                  disabled={isUploadingThumbnail}
                />
              </div>
            </div>
            {isUploadingThumbnail && (
              <p className="text-sm text-blue-600 mt-1">Uploading thumbnail...</p>
            )}
          </div>

          {(formData.type === 'video' || formData.type === 'audio') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Duration
              </label>
              <input
                type="text"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="e.g., 15:30 or 1h 30m"
              />
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_published"
              checked={formData.is_published}
              onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
              className="rounded text-red-500 focus:ring-red-500"
            />
            <label htmlFor="is_published" className="text-sm font-medium text-gray-700">
              Published (visible to users)
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Related Courses
            </label>
            <div className="space-y-2">
              {loadingCourses ? (
                <div className="text-sm text-gray-500">Loading courses...</div>
              ) : courses.length === 0 ? (
                <div className="text-sm text-gray-500">No courses available</div>
              ) : (
                courses.map(course => (
                  <label key={course.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.relatedCourses.includes(course.id)}
                      onChange={() => handleCourseToggle(course.id)}
                      className="rounded text-red-500 focus:ring-red-500"
                    />
                    <span className="text-sm">{course.title}</span>
                  </label>
                ))
              )}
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
              {resource ? 'Save Changes' : 'Create Resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ResourceEditor;