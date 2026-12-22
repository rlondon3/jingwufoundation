import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MessageSquareQuote, Star, X } from 'lucide-react';
import platformReviewService, { ReviewAnswer, ReviewPrompt, platformReviewError } from '../../services/platformReviewService';

import FeedbackNotice from '../feedbackLicense/FeedbackNotice';
/**
 * Asks a member for a review of Jing Wu Pai E-Learning, on their dashboard,
 * when it's their turn (after the lessons set by the admin, or when the
 * admin asks). Stars and the review can be shown on /elearning once
 * approved; answers to any other questions are for the instructor only.
 */
const PlatformReviewPrompt = () => {
	const [prompt, setPrompt] = useState<ReviewPrompt>(null);
	const [rating, setRating] = useState(0);
	const [text, setText] = useState('');
	const [answers, setAnswers] = useState<Record<number, ReviewAnswer>>({});
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [done, setDone] = useState(false);

	useEffect(() => {
		platformReviewService
			.prompt()
			.then(setPrompt)
			.catch(() => setPrompt(null));
	}, []);
	if (!prompt) return null;

	const close = () => setPrompt(null);
	const later = () => {
		platformReviewService.later().catch(() => {});
		close();
	};
	const decline = () => {
		platformReviewService.decline().catch(() => {});
		close();
	};
	const answer = (a: ReviewAnswer) => setAnswers((all) => ({ ...all, [a.question_id]: { ...all[a.question_id], ...a } }));

	const send = async (e: React.FormEvent) => {
		e.preventDefault();
		setSaving(true);
		setError('');
		try {
			await platformReviewService.submit(rating, text, Object.values(answers));
			setDone(true);
		} catch (err) {
			setError(platformReviewError(err, 'Could not send your review.'));
		} finally {
			setSaving(false);
		}
	};

	return createPortal(
		<div className='fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4' role='dialog' aria-label='Review Jing Wu Pai E-Learning'>
			<div className='max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl'>
				<div className='flex items-start justify-between gap-3'>
					<p className='m-0 flex items-center gap-2 text-lg font-semibold text-gray-900'>
						<MessageSquareQuote className='h-5 w-5 text-secondary-600' />
						{done ? 'Thank you!' : 'How is your training going?'}
					</p>
					<button onClick={done ? close : later} className='rounded-lg p-1 text-gray-500 hover:bg-gray-100' aria-label='Close'>
						<X className='h-5 w-5' />
					</button>
				</div>

				{done ? (
					<>
						<p className='m-0 mt-3 text-gray-700'>Your review means a lot. It may be shared with others on the E-Learning page, with your first name and last initial.</p>
						<button onClick={close} className='mt-5 rounded-lg bg-secondary-500 px-4 py-2 font-medium text-white hover:bg-secondary-600'>
							Done
						</button>
					</>
				) : (
					<form onSubmit={send}>
						<p className='m-0 mt-2 text-gray-700'>Would you share a few words about Jing Wu Pai E-Learning?</p>
						<div className='mt-4 flex gap-1' role='radiogroup' aria-label='Your rating'>
							{[1, 2, 3, 4, 5].map((n) => (
								<button
									key={n}
									type='button'
									role='radio'
									aria-checked={rating === n}
									aria-label={`${n} star${n === 1 ? '' : 's'}`}
									onClick={() => setRating(n)}
									className='p-0.5'
								>
									<Star className={`h-8 w-8 ${n <= rating ? 'fill-secondary-500 text-secondary-500' : 'text-gray-300 hover:text-secondary-300'}`} />
								</button>
							))}
						</div>
						<label className='mt-4 block text-sm font-medium text-gray-800'>
							Your review
							<textarea
								value={text}
								onChange={(e) => setText(e.target.value)}
								rows={4}
								maxLength={2000}
								placeholder='What has training with us online been like for you?'
								className='mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal focus:border-secondary-500 focus:ring-secondary-500'
							/>
							<FeedbackNotice className='mt-1' />
						</label>
						{prompt.questions.map((q) => (
							<div key={q.id} className='mt-4 text-sm'>
								<p className='m-0 font-medium text-gray-800'>
									{q.question_text}
									{q.is_required && <span className='text-red-600'> *</span>}
								</p>
								{q.question_type === 'yes_no' ? (
									<div className='mt-1 flex gap-4'>
										{[true, false].map((v) => (
											<label key={String(v)} className='flex items-center gap-1.5'>
												<input
													type='radio'
													name={`q${q.id}`}
													checked={answers[q.id]?.response_boolean === v}
													onChange={() => answer({ question_id: q.id, response_boolean: v })}
												/>
												{v ? 'Yes' : 'No'}
											</label>
										))}
									</div>
								) : (
									<>
										<textarea
											rows={2}
											maxLength={2000}
											value={answers[q.id]?.response_text || ''}
											onChange={(e) => answer({ question_id: q.id, response_text: e.target.value })}
											className='mt-1 w-full rounded-lg border border-gray-300 px-3 py-2'
										/>
										<FeedbackNotice className='mt-1' />
									</>
								)}
							</div>
						))}
						{error && <p className='m-0 mt-3 text-sm text-red-700'>{error}</p>}
						<div className='mt-5 flex flex-wrap items-center gap-3'>
							<button
								type='submit'
								disabled={saving || !rating || text.trim().length < 10}
								className='rounded-lg bg-secondary-500 px-4 py-2 font-medium text-white hover:bg-secondary-600 disabled:opacity-50'
							>
								{saving ? 'Sending…' : 'Send review'}
							</button>
							<button type='button' onClick={later} className='text-sm text-gray-600 hover:text-gray-900'>
								Later
							</button>
							<button type='button' onClick={decline} className='text-sm text-gray-500 hover:text-gray-800'>
								No thanks
							</button>
						</div>
					</form>
				)}
			</div>
		</div>,
		document.body
	);
};

export default PlatformReviewPrompt;
