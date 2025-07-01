import React, { useState } from 'react';
import { Users, Lock, MessageSquare, Edit, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ChatWindow from './ChatWindow';

interface EnrolledCourseDetails {
  courseId: string;
  courseName: string;
  progress: number;
  startDate: string;
}

interface Privacy {
  profile: 'public' | 'private';
  progress: 'public' | 'private';
  courses: 'public' | 'private';
}

interface Student {
  id: string;
  name: string;
  email: string;
  avatar: string;
  progress?: number;
  privacy: Privacy;
  enrolledCoursesDetails?: EnrolledCourseDetails[];
  role?: string;
  city?: string;
  country?: string;
  martialArt?: string;
  experience?: number;
  username?: string;
  martial_art?: string;
  current_courses?: any[];
}

interface StudentListProps {
  students: Student[];
  isAdminView: boolean;
  currentUserId: string;
  onEditUser?: (user: Student) => void;
  onDeleteUser?: (user: Student) => void;
}

const StudentList = ({ students, isAdminView, currentUserId, onEditUser, onDeleteUser }: StudentListProps) => {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [hoveredStudent, setHoveredStudent] = useState<string | null>(null);
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);

  const instructors = students.filter(student => student.role === 'admin');
  const regularStudents = students.filter(student => student.role !== 'admin');

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  const renderStudentInfo = (student: Student) => {
    if (isAdminView || student.privacy.profile === 'public' || student.role === 'admin') {
      return (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h3 className="font-medium">{student.name}</h3>
          <p className="text-sm text-gray-500">{student.email}</p>
        </motion.div>
      );
    }
    return (
      <motion.div 
        className="flex items-center gap-2"
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <Lock className="w-4 h-4 text-gray-400" />
        <span className="text-gray-500">Private Profile</span>
      </motion.div>
    );
  };

  const renderProgress = (student: Student) => {
    // Don't show progress bars for student view
    if (!isAdminView) return null;
    
    if (student.role === 'admin') return null;

    return (
      <div className="space-y-4 min-w-[300px]">
        {student.enrolledCoursesDetails?.map((course, index) => (
          <motion.div 
            key={course.courseId}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="w-full"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">{course.courseName}</span>
              <span className="text-sm text-gray-500">{course.progress}%</span>
            </div>
            <motion.div 
              className="w-full h-2 bg-gray-100 rounded-full overflow-hidden"
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.5 }}
            >
              <motion.div
                className="h-full bg-secondary-500 rounded-full origin-left"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: course.progress / 100 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              />
            </motion.div>
          </motion.div>
        ))}
      </div>
    );
  };

  const canStartChat = (student: Student) => {
    return (
      student.role === 'admin' ||
      student.privacy.profile === 'public' ||
      isAdminView
    );
  };

  const renderStudentList = (students: Student[], title: string) => (
    <motion.div 
      className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div 
        className="p-4 border-b border-gray-200"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Users className="w-4 h-4" />
            <span>{students.length}</span>
          </div>
        </div>
      </motion.div>

      <motion.div 
        className="divide-y divide-gray-200"
        variants={container}
        initial="hidden"
        animate="show"
      >
        <AnimatePresence>
          {students.map((student, index) => (
            <motion.div
              key={student.id}
              variants={item}
              className="p-4 cursor-pointer"
              initial={{ opacity: 0, y: 20 }}
              animate={{ 
                opacity: 1, 
                y: 0,
                height: expandedStudent === student.id ? 'auto' : 'auto'
              }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ 
                scale: 1.02,
                backgroundColor: 'rgba(0, 0, 0, 0.02)',
                transition: { duration: 0.2 }
              }}
              onHoverStart={() => setHoveredStudent(student.id)}
              onHoverEnd={() => setHoveredStudent(null)}
              onClick={() => setExpandedStudent(expandedStudent === student.id ? null : student.id)}
            >
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-4 min-w-[250px]">
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 400, damping: 17 }}
                  >
                    {isAdminView || student.privacy.profile === 'public' || student.role === 'admin' ? (
                      <motion.img
                        src={student.avatar}
                        alt={student.name}
                        className="w-10 h-10 rounded-full object-cover"
                        whileHover={{ rotate: 5 }}
                      />
                    ) : (
                      <motion.div 
                        className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center"
                        whileHover={{ rotate: 5 }}
                      >
                        <Users className="w-6 h-6 text-gray-400" />
                      </motion.div>
                    )}
                  </motion.div>
                  {renderStudentInfo(student)}
                </div>

                <div className="flex items-center justify-between flex-1 gap-4">
                  {renderProgress(student)}
                  <div className="flex items-center gap-2 ml-auto">
                    {isAdminView && (
                      <>
                        <motion.button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditUser?.(student);
                          }}
                          className="p-2 text-gray-500 hover:text-blue-500 transition-colors"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          title="Edit User"
                        >
                          <Edit className="w-4 h-4" />
                        </motion.button>
                        <motion.button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteUser?.(student);
                          }}
                          className="p-2 text-gray-500 hover:text-red-500 transition-colors"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          title="Delete User"
                        >
                          <Trash2 className="w-4 h-4" />
                        </motion.button>
                      </>
                    )}
                    {student.id !== currentUserId && canStartChat(student) && (
                      <motion.button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudent(student);
                        }}
                        className="p-2 text-gray-500 hover:text-primary-500 transition-colors"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        title="Send Message"
                      >
                        <MessageSquare className="w-5 h-5" />
                      </motion.button>
                    )}
                  </div>
                </div>
              </div>

              {/* Expanded Profile Details */}
              <AnimatePresence>
                {(hoveredStudent === student.id || expandedStudent === student.id) && 
                 (isAdminView || student.privacy.profile === 'public') && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="space-y-4">
                      {isAdminView ? (
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <h4 className="font-medium text-gray-900 mb-2">Profile Information</h4>
                            <div className="space-y-2 text-sm">
                              {student.username && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Username:</span>
                                  <span className="font-medium">{student.username}</span>
                                </div>
                              )}
                              {student.city && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">City:</span>
                                  <span className="font-medium">{student.city}</span>
                                </div>
                              )}
                              {student.country && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Country:</span>
                                  <span className="font-medium">{student.country}</span>
                                </div>
                              )}
                              {(student.martialArt || student.martial_art) && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Martial Art:</span>
                                  <span className="font-medium">{student.martialArt || student.martial_art}</span>
                                </div>
                              )}
                              {student.experience !== undefined && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Experience:</span>
                                  <span className="font-medium">{student.experience} years</span>
                                </div>
                              )}
                              {student.current_courses && student.current_courses.length > 0 && (
                                <div className="flex justify-between">
                                  <span className="text-gray-600">Current Courses:</span>
                                  <span className="font-medium">{student.current_courses.length}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <div>
                            <h4 className="font-medium text-gray-900 mb-2">Privacy Settings</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Profile:</span>
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  student.privacy.profile === 'public' 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {student.privacy.profile}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Progress:</span>
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  student.privacy.progress === 'public' 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {student.privacy.progress}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Courses:</span>
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  student.privacy.courses === 'public' 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {student.privacy.courses}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center">
                          <h4 className="font-medium text-gray-900 mb-2">Profile Information</h4>
                          <div className="space-y-2 text-sm">
                            {student.country && (
                              <div className="flex justify-center">
                                <span className="text-gray-600">Country:&nbsp;</span>
                                <span className="font-medium">{student.country}</span>
                              </div>
                            )}
                            {(student.martialArt || student.martial_art) && (
                              <div className="flex justify-center">
                                <span className="text-gray-600">Martial Art:&nbsp;</span>
                                <span className="font-medium">{student.martialArt || student.martial_art}</span>
                              </div>
                            )}
                            {student.experience !== undefined && (
                              <div className="flex justify-center">
                                <span className="text-gray-600">Experience:&nbsp;</span>
                                <span className="font-medium">{student.experience} years</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                      
                      {/* Course Progress Section */}
                      {student.enrolledCoursesDetails && student.enrolledCoursesDetails.length > 0 && (
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Course Progress</h4>
                          <div className="space-y-3">
                            {student.enrolledCoursesDetails.map((course, index) => (
                              <div key={index} className="bg-white p-3 rounded border">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-sm font-medium text-gray-900">{course.courseName}</span>
                                  <span className="text-sm text-gray-600">{course.progress}%</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div 
                                    className="bg-secondary-500 h-2 rounded-full transition-all duration-300" 
                                    style={{ width: `${course.progress}%` }}
                                  ></div>
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  Started: {new Date(course.startDate).toLocaleDateString()}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );

  return (
    <>
      {instructors.length > 0 && renderStudentList(instructors, 'Instructors')}
      {renderStudentList(regularStudents, isAdminView ? 'All Students' : 'Course Students')}

      {selectedStudent && (
        <ChatWindow
          recipient={selectedStudent}
          currentUserId={currentUserId}
          onClose={() => setSelectedStudent(null)}
        />
      )}
    </>
  );
};

export default StudentList;