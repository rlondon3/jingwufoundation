import React from 'react';
import { X } from 'lucide-react';
import type { Lesson } from '../../types';
import VideoEditor from './VideoEditor';
import ArticleEditor from './ArticleEditor';
import QuizEditor from './QuizEditor';
import courseService from '../../services/courseService';

interface LessonEditorProps {
	lesson: Lesson;
	moduleId: string;
	onUpdate: (updates: Partial<Lesson>) => void;
	onClose: () => void;
}

/** An ISO time as a datetime-local value (the admin's own time zone) */
const toLocalInput = (iso?: string | null) => {
	if (!iso) return '';
	const d = new Date(iso);
	return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const LessonEditor = ({
	lesson,
	moduleId,
	onUpdate,
	onClose,
}: LessonEditorProps) => {
	const [title, setTitle] = React.useState(lesson.title);
	const [duration, setDuration] = React.useState(lesson.duration);
	const [currentContent, setCurrentContent] = React.useState(lesson.content);
	// Weekly releases: closed to students until this time (empty = open now)
	const [opensOn, setOpensOn] = React.useState(toLocalInput(lesson.publishAt));
	const renderContentEditor = () => {
		const handleContentUpdate = (content: Lesson['content']) => {
			setCurrentContent(content); // Update local state with current content
		};

		switch (lesson.type) {
			case 'video':
				return (
					<VideoEditor
						content={currentContent}
						onChange={handleContentUpdate}
					/>
				);
			case 'article':
				return (
					<ArticleEditor
						content={currentContent}
						onChange={handleContentUpdate}
					/>
				);
			case 'quiz':
				return (
					<QuizEditor
						content={currentContent}
						onChange={handleContentUpdate}
					/>
				);
			default:
				return null;
		}
	};

	const handleSave = async () => {
		try {
			// Map content based on lesson type - use CURRENT content from editors
			let content_url = '';
			let content_text = '';

			if (lesson.type === 'video') {
				content_url = currentContent?.videoUrl || '';
				content_text = currentContent?.description || ''; // Video description goes to content_text
			} else if (lesson.type === 'article') {
				content_url = ''; // Articles don't have URLs
				content_text = currentContent?.text || ''; // Article content goes to content_text
			} else if (lesson.type === 'quiz') {
				content_url = '';
				content_text = JSON.stringify(currentContent?.questions || []); // Quiz questions as JSON
			}

			// Prepare lesson updates for API call with all required fields
			const updates = {
				module_id: parseInt(moduleId), // Required by backend validation
				title,
				lesson_type: lesson.type, // Required by backend validation
				content_url,
				content_text,
				duration_minutes:
					lesson.type === 'video' ? parseInt(duration.split(' ')[0]) || 0 : 0,
				order_sequence: lesson.order_sequence || 1, // Use existing order sequence from lesson
				is_required: true,
				publish_at: opensOn ? new Date(opensOn).toISOString() : null,
			};

			// Call the API to update the lesson
			await courseService.updateLesson(lesson.id, updates);

			// Call parent onUpdate to update local state with all changes
			onUpdate({
				title,
				duration: lesson.type === 'video' ? duration : lesson.duration,
				content: currentContent,
				publishAt: opensOn ? new Date(opensOn).toISOString() : null,
			});
			onClose();
		} catch (error) {
			console.error('Error saving lesson:', error);
			alert('Failed to save lesson. Please try again.');
		}
	};

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
			<div className='bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-hidden'>
				<div className='flex items-center justify-between p-4 border-b border-gray-200'>
					<h2 className='text-lg font-semibold'>
						Edit {lesson.type.charAt(0).toUpperCase() + lesson.type.slice(1)}{' '}
						Lesson
					</h2>
					<button
						onClick={onClose}
						className='text-gray-400 hover:text-gray-600 transition-colors'
					>
						<X className='w-5 h-5' />
					</button>
				</div>

				<div className='p-4 space-y-4 overflow-y-auto max-h-[calc(90vh-8rem)]'>
					<div>
						<label className='block text-sm font-medium text-gray-700 mb-1'>
							Lesson Title
						</label>
						<input
							type='text'
							value={title}
							onChange={(e) => {
								setTitle(e.target.value);
							}}
							className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
						/>
					</div>

					<div>
						<label htmlFor='lesson-opens-on' className='block text-sm font-medium text-gray-700 mb-1'>
							Opens to students
						</label>
						<div className='flex flex-wrap items-center gap-2'>
							<input
								id='lesson-opens-on'
								type='datetime-local'
								value={opensOn}
								onChange={(e) => setOpensOn(e.target.value)}
								className='px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
							/>
							{opensOn && (
								<button type='button' onClick={() => setOpensOn('')} className='text-sm text-gray-600 underline'>
									Open now instead
								</button>
							)}
						</div>
						<p className='m-0 mt-1 text-xs text-gray-500'>
							Leave empty to open it as soon as it's saved. Set a date to release it later, e.g. one lesson a week.
						</p>
					</div>

					{lesson.type === 'video' && (
						<div>
							<label className='block text-sm font-medium text-gray-700 mb-1'>
								Duration
							</label>
							<input
								type='text'
								value={duration}
								onChange={(e) => {
									setDuration(e.target.value);
								}}
								className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent'
								placeholder='e.g., 10:30'
							/>
						</div>
					)}

					{renderContentEditor()}
				</div>

				<div className='flex items-center justify-end gap-2 p-4 border-t border-gray-200'>
					<button
						onClick={onClose}
						className='px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors'
					>
						Cancel
					</button>
					<button
						onClick={handleSave}
						className='px-4 py-2 bg-secondary-500 text-white rounded-lg hover:bg-secondary-600 transition-colors'
					>
						Save Changes
					</button>
				</div>
			</div>
		</div>
	);
};

export default LessonEditor;
