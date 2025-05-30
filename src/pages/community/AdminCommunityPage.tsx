import React from 'react';
import StudentList from '../../components/community/StudentList';
import communityData from '../../data/community.json';
import coursesData from '../../data/courses.json';

const AdminCommunityPage = () => {
  const currentUser = communityData.students[0]; // Sifu is the first student

  const students = communityData.students
    .filter(student => student.id !== currentUser.id)
    .map(student => {
      const enrolledCoursesDetails = student.enrolledCourses?.map(enrollment => {
        const course = coursesData.courses.find(c => c.id === enrollment.courseId);
        return {
          ...enrollment,
          courseName: course?.title || 'Unknown Course'
        };
      });

      return {
        ...student,
        enrolledCoursesDetails
      };
    });

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold">Community Management</h1>
        </div>

        <div className="grid grid-cols-1 gap-6">
          <StudentList 
            students={students} 
            isAdminView={true}
            currentUserId={currentUser.id}
          />
        </div>
      </div>
    </div>
  );
};

export default AdminCommunityPage;