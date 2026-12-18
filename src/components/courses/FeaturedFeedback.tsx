import React from 'react';
import { Quote } from 'lucide-react';
import {
	DEFAULT_FEATURED_HEADING,
	type FeaturedFeedback as FeaturedFeedbackData,
} from '../../services/guidedFeedbackService';

/**
 * Student quotes an admin featured for a course (Guided Feedback), grouped
 * by question. Shown on the public course page and to non-enrolled visitors
 * of the course in the app.
 */
const FeaturedFeedback: React.FC<{
	feedback: FeaturedFeedbackData;
	/** Shown under the heading, e.g. the admin preview note */
	note?: React.ReactNode;
	/** One column and tighter spacing, for the course page's sidebar */
	compact?: boolean;
}> = ({ feedback, note, compact = false }) => (
	<>
		<h2 className={compact ? 'text-lg font-semibold mb-4' : 'text-xl font-semibold mb-6'}>
			{feedback.heading || DEFAULT_FEATURED_HEADING}
		</h2>
		{note}
		<div className={compact ? 'space-y-6' : 'space-y-8'}>
			{feedback.questions.map((question) => (
				<div key={question.question_id}>
					<h3 className='text-sm font-medium text-gray-500 italic mb-3'>
						{question.question_text}
					</h3>
					<div className={compact ? 'space-y-3' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}>
						{question.responses.map((response) => (
							<figure
								key={response.id}
								className={`${compact ? 'p-4 text-sm' : 'p-5'} bg-primary-50 border border-primary-100 rounded-lg`}
							>
								<Quote className='w-5 h-5 text-primary-400 mb-2' />
								<blockquote className='text-gray-800 leading-relaxed whitespace-pre-line'>
									{response.text}
								</blockquote>
								<figcaption className='mt-3 text-sm text-primary-700 font-medium'>
									— {response.name}
								</figcaption>
							</figure>
						))}
					</div>
				</div>
			))}
		</div>
	</>
);

export default FeaturedFeedback;
