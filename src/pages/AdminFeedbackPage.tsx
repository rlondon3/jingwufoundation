import { MessageSquareHeart } from 'lucide-react';
import VideoFeedbackCard from '../components/admin/VideoFeedbackCard';
import CourseReviewsCard from '../components/admin/CourseReviewsCard';
import PlatformReviewsCard from '../components/admin/PlatformReviewsCard';
import TestimonialsCard from '../components/admin/TestimonialsCard';

/** Admin: everything members tell us, moved off the dashboard. */
const AdminFeedbackPage = () => (
	<div className='min-h-screen bg-gray-50'>
		<div className='max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
			<div className='bg-white rounded-lg shadow-sm p-6 mb-6'>
				<h1 className='text-2xl font-bold text-gray-900 flex items-center gap-2'>
					<MessageSquareHeart className='w-6 h-6' />
					Feedback
				</h1>
				<p className='text-gray-600'>Reviews, practice-video feedback and testimonials.</p>
			</div>

			{/* Yearly members' practice videos: these need a reply */}
			<VideoFeedbackCard className='mb-8' />

			<CourseReviewsCard />

			{/* Members' reviews of the platform, for /elearning */}
			<PlatformReviewsCard />

			<TestimonialsCard />
		</div>
	</div>
);

export default AdminFeedbackPage;
