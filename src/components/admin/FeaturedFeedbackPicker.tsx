import React, { useState, useEffect } from 'react';
import { Quote } from 'lucide-react';
import guidedFeedbackService, {
	FeedbackTextResponse,
	DEFAULT_FEATURED_HEADING,
} from '../../services/guidedFeedbackService';
import { useToast } from '../../contexts/ToastContext';
import RichContent from '../common/RichContent';

interface FeaturedFeedbackPickerProps {
	courseId: number;
}

/**
 * Pick which written guided-feedback answers appear as quotes on the
 * course page, and set that section's heading.
 */
const FeaturedFeedbackPicker: React.FC<FeaturedFeedbackPickerProps> = ({ courseId }) => {
	const { showToast } = useToast();
	const [loading, setLoading] = useState(true);
	const [responses, setResponses] = useState<FeedbackTextResponse[]>([]);
	const [heading, setHeading] = useState('');
	const [savedHeading, setSavedHeading] = useState('');
	const [savingHeading, setSavingHeading] = useState(false);
	const [updatingId, setUpdatingId] = useState<number | null>(null);

	useEffect(() => {
		setLoading(true);
		Promise.all([
			guidedFeedbackService.getCourseTextResponses(courseId),
			guidedFeedbackService.getFeaturedFeedback(courseId),
		])
			.then(([allResponses, featured]) => {
				setResponses(allResponses);
				setHeading(featured.heading || '');
				setSavedHeading(featured.heading || '');
			})
			.catch(() => showToast('Failed to load answers', 'error'))
			.finally(() => setLoading(false));
	}, [courseId]);

	const toggleFeatured = async (response: FeedbackTextResponse) => {
		setUpdatingId(response.id);
		try {
			await guidedFeedbackService.setResponseFeatured(response.id, !response.is_featured);
			setResponses((prev) =>
				prev.map((r) => (r.id === response.id ? { ...r, is_featured: !r.is_featured } : r))
			);
		} catch {
			showToast('Failed to update answer', 'error');
		} finally {
			setUpdatingId(null);
		}
	};

	const saveHeading = async () => {
		setSavingHeading(true);
		try {
			await guidedFeedbackService.setFeaturedHeading(courseId, heading);
			setSavedHeading(heading.trim());
			showToast('Heading saved', 'success');
		} catch {
			showToast('Failed to save heading', 'error');
		} finally {
			setSavingHeading(false);
		}
	};

	if (loading) {
		return (
			<div className='flex justify-center items-center h-32'>
				<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-600'></div>
			</div>
		);
	}

	// Group answers under their question, keeping the server's order
	const groups = responses.reduce<
		{ questionId: number; questionText: string; isActive: boolean; items: FeedbackTextResponse[] }[]
	>((acc, r) => {
		const group = acc.find((g) => g.questionId === r.question_id);
		if (group) group.items.push(r);
		else
			acc.push({
				questionId: r.question_id,
				questionText: r.question_text,
				isActive: r.question_is_active,
				items: [r],
			});
		return acc;
	}, []);
	const featuredCount = responses.filter((r) => r.is_featured).length;

	return (
		<div className='space-y-6'>
			<div>
				<h3 className='text-lg font-semibold mb-1'>Course Page Quotes</h3>
				<p className='text-sm text-gray-600'>
					Tick answers to show them at the end of the course page for people who haven't
					enrolled. They appear under their question, with the student's first name and last
					initial. {featuredCount} selected.
				</p>
			</div>

			<div>
				<label className='block text-sm font-medium text-gray-700 mb-1'>Section heading</label>
				<div className='flex flex-col sm:flex-row gap-2'>
					<input
						type='text'
						value={heading}
						maxLength={150}
						onChange={(e) => setHeading(e.target.value)}
						placeholder={DEFAULT_FEATURED_HEADING}
						className='flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent'
					/>
					<button
						onClick={saveHeading}
						disabled={savingHeading || heading.trim() === savedHeading}
						className='px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50'
					>
						{savingHeading ? 'Saving…' : 'Save heading'}
					</button>
				</div>
				<p className='text-xs text-gray-500 mt-1'>Leave blank to use the default.</p>
			</div>

			{groups.length === 0 ? (
				<div className='text-center py-8 text-gray-500'>
					No written answers yet. They'll appear here once students answer a text question.
				</div>
			) : (
				groups.map((group) => (
					<div key={group.questionId} className='border border-gray-200 rounded-lg'>
						<div className='p-4 bg-gray-50 border-b border-gray-200 rounded-t-lg'>
							<h4 className='font-medium text-gray-900'>{group.questionText}</h4>
							<p className='text-xs text-gray-500 mt-1'>
								{group.items.length} answers
								{!group.isActive && ' · older version of this question'}
							</p>
						</div>
						<div className='divide-y divide-gray-100'>
							{group.items.map((r) => (
								<label
									key={r.id}
									className={`flex items-start gap-3 p-4 cursor-pointer transition-colors ${
										r.is_featured ? 'bg-amber-50' : 'hover:bg-gray-50'
									}`}
								>
									<input
										type='checkbox'
										checked={r.is_featured}
										disabled={updatingId === r.id}
										onChange={() => toggleFeatured(r)}
										className='mt-1 rounded text-primary-600 focus:ring-primary-500'
									/>
									<div className='flex-1 min-w-0'>
										<RichContent html={r.response_text} className='text-sm text-gray-800' />
										<p className='text-xs text-gray-500 mt-1'>
											{r.user_name} · {new Date(r.created_at).toLocaleDateString()}
										</p>
									</div>
									{r.is_featured && (
										<span className='flex items-center gap-1 text-xs text-amber-800'>
											<Quote className='w-3 h-3' />
											On course page
										</span>
									)}
								</label>
							))}
						</div>
					</div>
				))
			)}
		</div>
	);
};

export default FeaturedFeedbackPicker;
