import React, { useState } from 'react';
import { Users, Lock, MessageSquare } from 'lucide-react';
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
}

interface StudentListProps {
  students: Student[];
  isAdminView: boolean;
  currentUserId: string;
}

const StudentList = ({ students, isAdminView, currentUserId }: StudentListProps) => {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [hoveredStudent, setHoveredStudent] = useState<string | null>(null);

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
    if (student.role === 'admin') return null;

    if (!isAdminView && student.privacy.progress === 'private') {
      return (
        <motion.div 
          className="flex items-center gap-2 text-gray-500"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Lock className="w-4 h-4" />
          <span>Private Progress</span>
        </motion.div>
      );
    }

    if (isAdminView) {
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
    }

    return student.progress !== undefined ? (
      <motion.div 
        className="min-w-[200px]"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium">Overall Progress</span>
          <span className="text-sm text-gray-500">{student.progress}%</span>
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
            animate={{ scaleX: student.progress / 100 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          />
        </motion.div>
      </motion.div>
    ) : null;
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
              className="p-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ 
                scale: 1.02,
                backgroundColor: 'rgba(0, 0, 0, 0.02)',
                transition: { duration: 0.2 }
              }}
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
                  {student.id !== currentUserId && canStartChat(student) && (
                    <motion.button
                      onClick={() => setSelectedStudent(student)}
                      className="p-2 text-gray-500 hover:text-primary-500 transition-colors"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <MessageSquare className="w-5 h-5" />
                    </motion.button>
                  )}
                </div>
              </div>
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