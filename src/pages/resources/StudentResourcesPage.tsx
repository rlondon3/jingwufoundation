import React from 'react';
import { FileText, Video, Music, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import resourcesData from '../../data/resources.json';
import coursesData from '../../data/courses.json';
import userData from '../../data/users.json';
import AudioPlayer from '../../components/resources/AudioPlayer';

const StudentResourcesPage = () => {
  const student = userData.users.find(user => !user.isAdmin);
  const resources = resourcesData.resources;

  const getCourseTitles = (courseIds: string[]) => {
    return courseIds
      .map(id => coursesData.courses.find(c => c.id === id)?.title)
      .filter(Boolean)
      .join(', ');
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

  const renderResourceContent = (resource) => {
    switch (resource.type) {
      case 'blog':
        return (
          <motion.div 
            className="prose max-w-none"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <p className="text-gray-600">{resource.content}</p>
            <motion.button 
              className="text-secondary-500 hover:text-secondary-600 font-medium"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Read More
            </motion.button>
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
                src={resource.videoUrl}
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
              src={resource.audioUrl}
              title={resource.title}
              duration={resource.duration}
            />
          </motion.div>
        );
      default:
        return null;
    }
  };

  const getResourceIcon = (type) => {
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

        <motion.div 
          className="space-y-8"
          variants={container}
          initial="hidden"
          animate="show"
        >
          <AnimatePresence>
            {resources.map((resource, index) => (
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
                <div className="p-6">
                  <motion.div 
                    className="flex items-center gap-3 mb-4"
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <motion.div
                      whileHover={{ rotate: 360 }}
                      transition={{ duration: 0.5 }}
                    >
                      {getResourceIcon(resource.type)}
                    </motion.div>
                    <h2 className="text-xl font-semibold">{resource.title}</h2>
                  </motion.div>

                  {renderResourceContent(resource)}

                  <motion.div 
                    className="mt-4 pt-4 border-t border-gray-100 flex flex-col gap-2"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                  >
                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <div>
                        <span>By {resource.author}</span>
                        <span className="mx-2">•</span>
                        <span>{new Date(resource.createdAt).toLocaleDateString()}</span>
                      </div>
                      {resource.type === 'audio' && (
                        <motion.button 
                          className="flex items-center gap-2 text-secondary-500 hover:text-secondary-600"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <Download className="w-4 h-4" />
                          Download Audio
                        </motion.button>
                      )}
                    </div>
                    <motion.div 
                      className="text-sm text-gray-500"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 }}
                    >
                      <span className="font-medium">Related Courses: </span>
                      {getCourseTitles(resource.relatedCourses)}
                    </motion.div>
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
};

export default StudentResourcesPage;