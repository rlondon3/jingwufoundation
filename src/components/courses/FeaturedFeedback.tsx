import React, { useLayoutEffect, useRef, useState } from 'react';
import { Quote } from 'lucide-react';
import {
	DEFAULT_FEATURED_HEADING,
	type FeaturedFeedback as FeaturedFeedbackData,
} from '../../services/guidedFeedbackService';
import RichContent from '../common/RichContent';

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
	/** When the admin hasn't set one (publications: "What readers have said") */
	defaultHeading?: string;
	/** Shown when nothing is featured yet (publications: "No reviews at this time.") */
	emptyText?: string;
}> = ({ feedback, note, compact = false, defaultHeading = DEFAULT_FEATURED_HEADING, emptyText }) => {
	// Compact (the sidebar card, which scrolls): the heading sticks to the top
	// of the card and each question sticks under it until the next one takes
	// its place. The questions' offset is the heading's height, which wraps.
	const headingRef = useRef<HTMLHeadingElement>(null);
	const [headingHeight, setHeadingHeight] = useState(0);
	useLayoutEffect(() => {
		const el = headingRef.current;
		if (!compact || !el) return;
		const measure = () => setHeadingHeight(el.offsetHeight);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		return () => observer.disconnect();
	}, [compact]);

	return (
	<>
		<h2
			ref={headingRef}
			className={
				compact
					? 'sticky top-0 z-10 -mx-6 px-6 pt-6 pb-3 bg-white text-lg font-semibold'
					: 'text-xl font-semibold mb-6'
			}
		>
			{feedback.heading || defaultHeading}
		</h2>
		{note}
		{emptyText && feedback.questions.length === 0 && <p className='text-gray-500'>{emptyText}</p>}
		<div className={compact ? 'space-y-6' : 'space-y-8'}>
			{feedback.questions.map((question) => (
				<div key={question.question_id}>
					<h3
						className={
							compact
								? 'sticky z-[5] -mx-6 px-6 py-2 mb-2 bg-white text-sm font-medium text-gray-500 italic'
								: 'text-sm font-medium text-gray-500 italic mb-3'
						}
						style={compact ? { top: headingHeight } : undefined}
					>
						{question.question_text}
					</h3>
					<div className={compact ? 'space-y-3' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}>
						{question.responses.map((response) => (
							<figure
								key={response.id}
								className={`${compact ? 'p-4 text-sm' : 'p-5'} bg-primary-50 border border-primary-100 rounded-lg`}
							>
								<Quote className='w-5 h-5 text-primary-400 mb-2' />
								<blockquote className='text-gray-800 leading-relaxed'>
									<RichContent html={response.text} />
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
};

export default FeaturedFeedback;
