import { useEffect, useState } from 'react';
import { ChevronRight, GraduationCap, X } from 'lucide-react';
import learningInterestService, {
	LEARNING_INTEREST_OPTIONS,
	type LearningInterest,
	type LearningInterestCounts,
	type LearningInterestMember,
} from '../../services/learningInterestService';

type Choice = LearningInterest | 'unanswered';
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString() : '');

/** Who chose one answer: name, username, email and when they answered */
const MembersDialog = ({ interest, label, onClose }: { interest: Choice; label: string; onClose: () => void }) => {
	const [members, setMembers] = useState<LearningInterestMember[] | null>(null);
	const [error, setError] = useState(false);
	useEffect(() => {
		learningInterestService
			.members(interest)
			.then(setMembers)
			.catch(() => setError(true));
	}, [interest]);
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [onClose]);

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4' onClick={onClose}>
			<div
				className='bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[80vh] flex flex-col'
				onClick={(e) => e.stopPropagation()}
				role='dialog'
				aria-modal='true'
				aria-labelledby='interest-members-title'
			>
				<div className='flex items-start justify-between p-5 border-b'>
					<div>
						<h3 id='interest-members-title' className='text-lg font-semibold text-gray-900'>
							{label}
						</h3>
						{members && (
							<p className='text-sm text-gray-500'>
								{members.length} member{members.length === 1 ? '' : 's'}
							</p>
						)}
					</div>
					<button type='button' onClick={onClose} className='text-gray-400 hover:text-gray-600' aria-label='Close'>
						<X className='w-5 h-5' />
					</button>
				</div>
				<div className='overflow-y-auto p-2'>
					{error ? (
						<p className='p-3 text-sm text-red-600'>Couldn't load the members.</p>
					) : !members ? (
						<p className='p-3 text-sm text-gray-500'>Loading…</p>
					) : !members.length ? (
						<p className='p-3 text-sm text-gray-500'>No one yet.</p>
					) : (
						<ul className='divide-y'>
							{members.map((m) => (
								<li key={m.id} className='px-3 py-2.5 flex items-start justify-between gap-3'>
									<div className='min-w-0'>
										<p className='font-medium text-gray-900 truncate'>{m.name || m.username}</p>
										<p className='text-sm text-gray-500 truncate'>
											{m.name ? `@${m.username} · ` : ''}
											{m.email}
										</p>
									</div>
									<span className='text-xs text-gray-500 whitespace-nowrap pt-1'>
										{interest === 'unanswered' ? `Joined ${day(m.joined_at)}` : day(m.answered_at)}
									</span>
								</li>
							))}
						</ul>
					)}
				</div>
			</div>
		</div>
	);
};

/**
 * Admin dashboard: how many members chose each answer to "What would you
 * like to learn?" (sign-up and the sign-in pop-up). Admins aren't counted.
 */
const LearningInterestCard = () => {
	const [counts, setCounts] = useState<LearningInterestCounts | null>(null);
	const [error, setError] = useState(false);
	const [open, setOpen] = useState<{ interest: Choice; label: string } | null>(null);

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
			<p className='text-sm text-gray-500 mb-4'>From sign-up and the sign-in question. Click one to see who.</p>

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
									<button
										type='button'
										onClick={() => setOpen({ interest: value, label })}
										className='w-full text-left group rounded-md -mx-1 px-1 py-0.5 hover:bg-gray-50'
									>
									<div className='flex justify-between text-sm mb-1'>
										<span className='font-medium text-gray-800 group-hover:text-secondary-700 inline-flex items-center gap-1'>
											{label}
											<ChevronRight className='w-3.5 h-3.5 text-gray-400 group-hover:text-secondary-600' />
										</span>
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
									</button>
								</li>
							);
						})}
					</ul>
					<p className='text-xs text-gray-500 mt-4'>
						{answered} answered ·{' '}
						<button
							type='button'
							onClick={() => setOpen({ interest: 'unanswered', label: 'Not answered yet' })}
							className='underline hover:text-secondary-700'
						>
							{counts.unanswered} not answered yet
						</button>
					</p>
				</>
			)}
			{open && <MembersDialog interest={open.interest} label={open.label} onClose={() => setOpen(null)} />}
		</div>
	);
};

export default LearningInterestCard;
