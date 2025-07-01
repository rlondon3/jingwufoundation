import { Star, X } from 'lucide-react';
import type { Course } from '../../types';

interface CourseProgressViewProps {
	course: Course;
	onClose: () => void;
}

const CourseProgressView = ({ course, onClose }: CourseProgressViewProps) => {
	const formatDate = (dateString: string) => {
		return new Date(dateString).toLocaleString();
	};

	const getStudentProgress = (course: Course) => {
		// Use the enrollment data from the course
		const enrolledStudents = course.enrollmentData || [];

		return enrolledStudents.map((enrollment: any) => {
			return {
				student: {
					id: enrollment.user_id,
					name: enrollment.user_name || 'Unknown User',
					email: enrollment.email || '',
					avatar: enrollment.user_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(enrollment.user_name || 'User')}&background=random&size=64`
				},
				progress: enrollment.progress || 0,
				lastModule: 'N/A',
				lastLogin: enrollment.start_date 
					? formatDate(enrollment.start_date)
					: 'Never',
				rating: 0,
			};
		});
	};

	const studentProgress = getStudentProgress(course);

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-6'>
			<div className='bg-white rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto'>
				<div className='sticky top-0 bg-white p-4 border-b border-gray-200 flex items-center justify-between'>
					<div>
						<h2 className='text-xl font-semibold'>{course.title}</h2>
						<p className='text-sm text-gray-500'>Student Progress Overview</p>
					</div>
					<button
						onClick={onClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
					>
						<X className='w-6 h-6' />
					</button>
				</div>

				<div className='p-4'>
					<div className='overflow-x-auto'>
						<table className='w-full'>
							<thead>
								<tr className='text-left text-sm text-gray-500 border-b border-gray-200'>
									<th className='pb-2'>Student</th>
									<th className='pb-2'>Last Module</th>
									<th className='pb-2'>Last Login</th>
									<th className='pb-2'>Rating</th>
									<th className='pb-2'>Progress</th>
								</tr>
							</thead>
							<tbody className='divide-y divide-gray-100'>
								{studentProgress.map(
									({ student, lastModule, lastLogin, rating, progress }) => (
										<tr
											key={student?.id}
											className='text-sm'
										>
											<td className='py-3'>
												<div className='flex items-center gap-2'>
													<img
														src={student?.avatar}
														alt={student?.name}
														className='w-8 h-8 rounded-full object-cover'
													/>
													<div>
														<p className='font-medium'>{student?.name}</p>
														<p className='text-gray-500'>{student?.email}</p>
													</div>
												</div>
											</td>
											<td className='py-3'>{lastModule}</td>
											<td className='py-3'>{lastLogin}</td>
											<td className='py-3'>
												<div className='flex items-center gap-1'>
													<Star className='w-4 h-4 text-yellow-400 fill-current' />
													<span>{rating}</span>
												</div>
											</td>
											<td className='py-3'>
												<div className='flex items-center'>
													<div className='w-16 bg-gray-200 rounded-full h-2 mr-2'>
														<div 
															className='bg-secondary-500 h-2 rounded-full'
															style={{ width: `${Math.min(progress, 100)}%` }}
														></div>
													</div>
													<span className='text-sm font-medium'>{progress}%</span>
												</div>
											</td>
										</tr>
									)
								)}
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</div>
	);
};

export default CourseProgressView;
