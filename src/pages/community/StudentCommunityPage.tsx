import React from 'react';
import { motion } from 'framer-motion';
import StudentList from '../../components/community/StudentList';
import communityData from '../../data/community.json';
import coursesData from '../../data/courses.json';

const StudentCommunityPage = () => {
  const currentUser = communityData.students[1];
  
  const studentsByCourse = currentUser.enrolledCourses.map(enrollment => {
    const course = coursesData.courses.find(c => c.id === enrollment.courseId);
    const fellowStudents = communityData.students
      .filter(student => 
        student.id !== currentUser.id && 
        student.enrolledCourses?.some(e => e.courseId === enrollment.courseId)
      )
      .map(student => ({
        ...student,
        progress: student.enrolledCourses?.find(e => e.courseId === enrollment.courseId)?.progress || 0
      }));

    return {
      courseId: enrollment.courseId,
      courseName: course?.title || 'Unknown Course',
      students: fellowStudents
    };
  });

  const allStudents = communityData.students
    .filter(student => student.id !== currentUser.id)
    .map(student => ({
      ...student,
      progress: student.enrolledCourses?.[0]?.progress || 0
    }));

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

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <motion.h1 
          className="text-2xl font-bold mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          My Learning Community
        </motion.h1>

        <motion.div 
          className="space-y-8"
          variants={container}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={item}>
            <motion.h2 
              className="text-xl font-semibold mb-4"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              All Members
            </motion.h2>
            <StudentList 
              students={allStudents} 
              isAdminView={false}
              currentUserId={currentUser.id}
            />
          </motion.div>

          {studentsByCourse.map((course, index) => (
            <motion.div 
              key={course.courseId} 
              variants={item}
              transition={{ delay: index * 0.1 }}
            >
              <motion.h2 
                className="text-xl font-semibold mb-4"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
              >
                {course.courseName} - Fellow Students
              </motion.h2>
              <StudentList 
                students={course.students} 
                isAdminView={false}
                currentUserId={currentUser.id}
              />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default StudentCommunityPage;