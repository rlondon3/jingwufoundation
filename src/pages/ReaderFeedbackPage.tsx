import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import Seo from '../components/seo/Seo';
import { noindexSeo } from '../seo/routes';
import publicationFeedbackService, {
	apiError,
	type ReaderAnswer,
	type ReaderForm,
} from '../services/publicationFeedbackService';

/**
 * /reader-feedback/:token: where a reader answers questions about a
 * publication, from the private link in their email. No account needed.
 * On finishing they see (and are emailed) their one-time discount code.
 */

const formatDate = (iso?: string) =>
	iso
		? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
		: '';

const ReaderFeedbackPage = () => {
	const { token = '' } = useParams<{ token: string }>();
	const [form, setForm] = useState<ReaderForm | null>(null);
	const [loadError, setLoadError] = useState('');
	const [name, setName] = useState('');
	const [text, setText] = useState<Record<number, string>>({});
	const [yesNo, setYesNo] = useState<Record<number, boolean>>({});
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState('');
	const [done, setDone] = useState<{ code: string | null; expires?: string; percent: number } | null>(null);

	useEffect(() => {
		publicationFeedbackService
			.readerForm(token)
			.then((data) => {
				setForm(data);
				if (data.completed) {
					setDone({ code: data.coupon_code ?? null, expires: data.coupon_expires_at, percent: data.discount_percent });
				}
			})
			.catch((error) => setLoadError(apiError(error, 'This link could not be opened.')));
	}, [token]);

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!form) return;
		setSubmitError('');
		const answers: ReaderAnswer[] = [];
		for (const q of form.questions) {
			if (q.question_type === 'yes_no') {
				if (yesNo[q.id] !== undefined) answers.push({ question_id: q.id, response_boolean: yesNo[q.id] });
			} else if ((text[q.id] || '').trim()) {
				answers.push({ question_id: q.id, response_text: text[q.id].trim() });
			}
		}
		setSubmitting(true);
		try {
			const result = await publicationFeedbackService.submit(token, name, answers);
			setDone({ code: result.coupon_code, expires: result.coupon_expires_at, percent: result.discount_percent });
			window.scrollTo(0, 0);
		} catch (error) {
			setSubmitError(apiError(error, 'Your answers could not be sent. Please try again.'));
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className='min-h-screen bg-gray-50'>
			<Seo data={noindexSeo('Reader questions | Jing Wu Pai')} />
			<div className='max-w-2xl mx-auto px-4 sm:px-6 py-12'>
				{loadError ? (
					<div className='bg-white rounded-xl shadow p-8 text-center'>
						<p className='text-gray-700'>{loadError}</p>
						<Link to='/publications' className='inline-block mt-4 text-secondary-600 hover:underline'>
							See the publications
						</Link>
					</div>
				) : !form ? (
					<p className='text-center text-gray-500'>Loading…</p>
				) : done ? (
					<div className='bg-white rounded-xl shadow p-8 text-center'>
						<CheckCircle className='w-12 h-12 text-green-600 mx-auto mb-4' />
						<h1 className='text-2xl font-bold text-gray-900 mb-2'>Thank you for your answers</h1>
						<p className='text-gray-600 mb-6'>
							Your answers about <em>{form.title}</em> have been received.
						</p>
						{done.code ? (
							<>
								<p className='text-gray-700 mb-3'>
									Your code for <strong>{done.percent}% off</strong> your next ebook or online course:
								</p>
								<div className='mx-auto max-w-xs mb-3 px-4 py-3 border-2 border-dashed border-secondary-400 rounded-lg font-mono text-xl tracking-wider text-gray-900 select-all'>
									{done.code}
								</div>
								<p className='text-sm text-gray-500 mb-6'>
									Enter it at checkout. It works once{done.expires ? `, until ${formatDate(done.expires)}` : ''}. We've also
									emailed it to you.
								</p>
							</>
						) : (
							<p className='text-gray-700 mb-6'>We'll email your discount code to you shortly.</p>
						)}
						<div className='flex flex-wrap justify-center gap-4'>
							<Link
								to='/publications'
								className='px-5 py-2.5 rounded-lg bg-primary-600 text-white font-medium hover:bg-primary-700'
							>
								Browse publications
							</Link>
							<Link
								to='/classes'
								className='px-5 py-2.5 rounded-lg border border-primary-600 text-primary-700 font-medium hover:bg-primary-50'
							>
								Online courses
							</Link>
						</div>
					</div>
				) : (
					<form onSubmit={submit} className='bg-white rounded-xl shadow p-6 sm:p-8'>
						<h1 className='text-2xl font-bold text-gray-900 mb-2'>A few questions about {form.title}</h1>
						<p className='text-gray-600 mb-8'>
							Thank you for reading. When you finish you'll receive a code for{' '}
							<strong>{form.discount_percent}% off</strong> your next ebook or online course.
						</p>

						<div className='space-y-6'>
							{form.questions.map((q, i) => (
								<div key={q.id}>
									<label htmlFor={`q-${q.id}`} className='block font-medium text-gray-900 mb-2'>
										{i + 1}. {q.question_text}
										{q.is_required && <span className='text-red-600'> *</span>}
									</label>
									{q.question_type === 'yes_no' ? (
										<div className='flex gap-3' role='radiogroup' aria-labelledby={`q-${q.id}`}>
											{[true, false].map((value) => (
												<button
													key={String(value)}
													type='button'
													onClick={() => setYesNo((prev) => ({ ...prev, [q.id]: value }))}
													aria-pressed={yesNo[q.id] === value}
													className={`px-5 py-2 rounded-lg border font-medium ${
														yesNo[q.id] === value
															? 'bg-primary-600 border-primary-600 text-white'
															: 'border-gray-300 text-gray-700 hover:bg-gray-50'
													}`}
												>
													{value ? 'Yes' : 'No'}
												</button>
											))}
										</div>
									) : (
										<textarea
											id={`q-${q.id}`}
											rows={4}
											maxLength={3000}
											required={q.is_required}
											value={text[q.id] || ''}
											onChange={(e) => setText((prev) => ({ ...prev, [q.id]: e.target.value }))}
											className='w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent'
										/>
									)}
								</div>
							))}

							<div>
								<label htmlFor='reader-name' className='block font-medium text-gray-900 mb-1'>
									Your name
								</label>
								<p className='text-sm text-gray-500 mb-2'>
									If an answer appears on the book's page, it's shown with your first name and last initial.
								</p>
								<input
									id='reader-name'
									type='text'
									maxLength={100}
									autoComplete='name'
									value={name}
									onChange={(e) => setName(e.target.value)}
									className='w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent'
								/>
							</div>
						</div>

						{submitError && <p className='mt-6 text-red-600'>{submitError}</p>}
						<button
							type='submit'
							disabled={submitting}
							className='mt-8 w-full px-4 py-3 rounded-lg bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-60'
						>
							{submitting ? 'Sending…' : 'Send my answers'}
						</button>
					</form>
				)}
			</div>
		</div>
	);
};

export default ReaderFeedbackPage;
