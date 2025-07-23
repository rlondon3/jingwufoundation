import React, { useState, useEffect } from 'react';
import { FileText, Video, Music, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import resourceService, { Resource } from '../../services/resourceService';
import courseService from '../../services/courseService';
import { Course } from '../../types';
import AudioPlayer from '../../components/resources/AudioPlayer';
const logo = 'https://res.cloudinary.com/dvao1isqe/image/upload/v1753240648/logo_s8xpbi.png';

const StudentResourcesPage = () => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [resourcesPerPage] = useState(5);
  const [expandedBlogs, setExpandedBlogs] = useState<Set<number>>(new Set());

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch both resources and courses simultaneously
        const [resourcesData, coursesData] = await Promise.all([
          resourceService.getResources(),
          courseService.getAllCourses()
        ]);
        setResources(resourcesData);
        setCourses(coursesData);
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError('Failed to load resources. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getCourseTitles = (courseIds: number[] | undefined) => {
    if (!courseIds || courseIds.length === 0) return 'No related courses';
    
    // Look up actual course names from the courses data
    const courseNames = courseIds.map(id => {
      const course = courses.find(c => parseInt(c.id) === id);
      return course ? course.title : `Course ${id}`;
    });
    
    return courseNames.join(', ');
  };

  // Pagination calculations
  const indexOfLastResource = currentPage * resourcesPerPage;
  const indexOfFirstResource = indexOfLastResource - resourcesPerPage;
  const currentResources = resources.slice(indexOfFirstResource, indexOfLastResource);
  const totalPages = Math.ceil(resources.length / resourcesPerPage);

  // Pagination handlers
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handlePageClick = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  const toggleBlogExpansion = (resourceId: number) => {
    setExpandedBlogs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(resourceId)) {
        newSet.delete(resourceId);
      } else {
        newSet.add(resourceId);
      }
      return newSet;
    });
  };

  const truncateText = (text: string, maxLength: number = 200) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trimEnd() + '...';
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const renderResourceContent = (resource: Resource) => {
    switch (resource.type) {
      case 'blog':
        const isExpanded = expandedBlogs.has(resource.id);
        const content = resource.content || '';
        const shouldTruncate = content.length > 200;
        const displayContent = isExpanded ? content : truncateText(content);
        
        return (
          <motion.div 
            className="prose max-w-none"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <p className="text-gray-600 whitespace-pre-wrap">{displayContent}</p>
            {shouldTruncate && (
              <motion.button 
                onClick={() => toggleBlogExpansion(resource.id)}
                className="text-secondary-500 hover:text-secondary-600 font-medium mt-2"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {isExpanded ? 'Read Less' : 'Read More'}
              </motion.button>
            )}
          </motion.div>
        );
      case 'video':
        return (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            <motion.div 
              className="aspect-video bg-gray-100 rounded-lg mb-4 overflow-hidden"
              whileHover={{ scale: 1.02 }}
            >
              <video
                src={resource.video_url}
                controls
                className="w-full h-full rounded-lg"
                poster={resource.thumbnail}
              />
            </motion.div>
            <p className="text-gray-600">{resource.description}</p>
          </motion.div>
        );
      case 'audio':
        return (
          <motion.div 
            className="mt-4"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <AudioPlayer
              src={resource.audio_url || ''}
              title={resource.title}
              duration={resource.duration || ''}
            />
          </motion.div>
        );
      default:
        return null;
    }
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'blog':
        return <FileText className="w-6 h-6 text-blue-500" />;
      case 'video':
        return <Video className="w-6 h-6 text-secondary-500" />;
      case 'audio':
        return <Music className="w-6 h-6 text-purple-500" />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <div className="text-red-600 mb-4">{error}</div>
            <button 
              onClick={() => window.location.reload()} 
              className="px-4 py-2 btn-primary rounded-lg"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <motion.h1 
          className="text-2xl font-bold mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          Learning Resources
        </motion.h1>

        {resources.length === 0 ? (
          <div className='flex flex-col items-center justify-center h-64 text-center'>
            <div className='text-gray-400 mb-4'>
              <svg className='w-16 h-16 mx-auto' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={1} d='M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' />
              </svg>
            </div>
            <h3 className='text-lg font-medium text-gray-900 mb-2'>No learning resources available</h3>
            <p className='text-gray-500 max-w-md'>No learning resources have been published yet. Check back soon for new educational content!</p>
          </div>
        ) : (
          <motion.div 
            className="space-y-8"
            variants={container}
            initial="hidden"
            animate="show"
          >
            <AnimatePresence>
              {currentResources.map((resource, index) => (
              <motion.div
                key={resource.id}
                variants={item}
                className="bg-white rounded-lg border border-gray-200 overflow-hidden"
                whileHover={{ 
                  scale: 1.02,
                  transition: { duration: 0.2 }
                }}
                initial="hidden"
                animate="show"
                exit={{ opacity: 0, y: -20 }}
              >
                {/* Thumbnail section - always show with fallback to logo */}
                <motion.div 
                  className="h-48 overflow-hidden"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <img
                    src={resource.thumbnail || logo}
                    alt={resource.title}
                    className="w-full h-full object-cover"
                  />
                </motion.div>

                <div className="p-6">
                  <motion.div 
                    className="flex items-center gap-3 mb-4"
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <h2 className="text-xl font-semibold">{resource.title}</h2>
                  </motion.div>

                  {/* Show description when available */}
                  {resource.description && (
                    <motion.div
                      className="mb-4"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <p className="text-gray-600">{resource.description}</p>
                    </motion.div>
                  )}

                  {renderResourceContent(resource)}

                  <motion.div 
                    className="mt-4 pt-4 border-t border-gray-100 flex flex-col gap-2"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                  >
                    <div className="flex items-center text-sm text-gray-500">
                      <span>By {resource.author}</span>
                      <span className="mx-2">•</span>
                      <span>{new Date(resource.created_at).toLocaleDateString()}</span>
                    </div>
                    <motion.div 
                      className="text-sm text-gray-500"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                    >
                      <span className="font-medium">Related Courses: </span>
                      {getCourseTitles(resource.related_courses)}
                    </motion.div>
                  </motion.div>
                </div>
              </motion.div>
            ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <motion.div 
            className="flex items-center justify-between mt-8 px-4 py-3 bg-white border border-gray-200 rounded-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="flex items-center text-sm text-gray-500">
              <span>
                Showing {indexOfFirstResource + 1} to {Math.min(indexOfLastResource, resources.length)} of {resources.length} resources
              </span>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Previous Button */}
              <motion.button
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
                  currentPage === 1
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                whileHover={currentPage === 1 ? {} : { scale: 1.05 }}
                whileTap={currentPage === 1 ? {} : { scale: 0.95 }}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </motion.button>

              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNumber) => (
                  <motion.button
                    key={pageNumber}
                    onClick={() => handlePageClick(pageNumber)}
                    className={`w-10 h-10 rounded-lg transition-colors ${
                      pageNumber === currentPage
                        ? 'bg-secondary-500 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    {pageNumber}
                  </motion.button>
                ))}
              </div>

              {/* Next Button */}
              <motion.button
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors ${
                  currentPage === totalPages
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                whileHover={currentPage === totalPages ? {} : { scale: 1.05 }}
                whileTap={currentPage === totalPages ? {} : { scale: 0.95 }}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default StudentResourcesPage;