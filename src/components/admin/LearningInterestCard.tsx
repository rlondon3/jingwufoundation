import { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import learningInterestService, {
	LEARNING_INTEREST_OPTIONS,
	type LearningInterestCounts,
} from '../../services/learningInterestService';

/**
 * Admin dashboard: how many members chose each answer to "What would you
 * like to learn?" (sign-up and the sign-in pop-up). Admins aren't counted.
 */
const LearningInterestCard = () => {
	const [counts, setCounts] = useState<LearningInterestCounts | null>(null);
	const [error, setError] = useState(false);

	useEffect(() => {
		learningInterestService
			.counts()
			.then(setCounts)
			.catch(() => setError(true));
	}, []);

	const answered = counts
		? LEARNING_INTEREST_OPTIONS.reduce((sum, { value }) => sum + counts[value], 0)
		: 0;

	return (
		<div className='bg-white rounded-xl shadow-lg p-6 h-full'>
			<div className='flex items-center gap-2 mb-1'>
				<GraduationCap className='w-5 h-5 text-primary-600' />
				<h2 className='text-lg font-semibold text-gray-900'>What members want to learn</h2>
			</div>
			<p className='text-sm text-gray-500 mb-4'>From sign-up and the sign-in question.</p>

			{error ? (
				<p className='text-sm text-red-600'>Couldn't load the answers.</p>
			) : !counts ? (
				<p className='text-sm text-gray-500'>Loading…</p>
			) : (
				<>
					<ul className='space-y-3'>
						{LEARNING_INTEREST_OPTIONS.map(({ value, label }) => {
							const n = counts[value];
							const share = answered ? Math.round((n / answered) * 100) : 0;
							return (
								<li key={value}>
									<div className='flex justify-between text-sm mb-1'>
										<span className='font-medium text-gray-800'>{label}</span>
										<span className='text-gray-600 tabular-nums'>
											{n}
											{answered > 0 && <span className='text-gray-400'> · {share}%</span>}
										</span>
									</div>
									<div className='h-2 rounded-full bg-gray-100 overflow-hidden'>
										<div
											className={`h-full rounded-full ${value === 'not_sure' ? 'bg-gray-400' : 'bg-secondary-500'}`}
											style={{ width: `${share}%` }}
										/>
									</div>
								</li>
							);
						})}
					</ul>
					<p className='text-xs text-gray-500 mt-4'>
						{answered} answered · {counts.unanswered} not answered yet
					</p>
				</>
			)}
		</div>
	);
};

export default LearningInterestCard;
