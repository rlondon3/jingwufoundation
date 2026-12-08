import React, { useState } from 'react';
import { CheckCircle, Loader2 } from 'lucide-react';
import newsletterService, { apiError } from '../../services/newsletterService';
import { trackEvent } from '../../utils/analytics';

/**
 * Pre-signup for a Coming soon course. It is the newsletter sign-up (the
 * course opening is announced there); the source records which course.
 */
const ComingSoonSignup: React.FC<{
	courseId: string;
	title: string;
	/** The course has a launch code, sent with the welcome email */
	hasLaunchCode?: boolean;
}> = ({ courseId, title, hasLaunchCode = false }) => {
	const [email, setEmail] = useState('');
	// Honeypot: hidden from people, filled in by bots
	const [website, setWebsite] = useState('');
	const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>(
		'idle',
	);
	const [message, setMessage] = useState('');

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		setStatus('sending');
		try {
			await newsletterService.subscribe(
				email.trim(),
				`course-${courseId}`,
				website,
			);
			setStatus('done');
			trackEvent('newsletter_signup', {
				location: 'coming_soon',
				course_id: courseId,
			});
		} catch (error) {
			setStatus('error');
			setMessage(apiError(error, 'Something went wrong. Please try again.'));
		}
	};

	if (status === 'done') {
		return (
			<div
				role='status'
				className='flex items-start gap-2 text-sm text-gray-700'
			>
				<CheckCircle className='w-5 h-5 shrink-0 text-green-500' />
				<p>
					{hasLaunchCode
						? `You're on the list. Your launch code for ${title} is in your inbox.`
						: `You're on the list. We'll announce ${title} in our newsletter; check your inbox for the welcome email.`}
				</p>
			</div>
		);
	}

	return (
		<form onSubmit={submit} className='relative'>
			<p className='text-sm text-gray-700 mb-2'>
				{hasLaunchCode
					? "Sign up for our newsletter to receive your launch discount code. We'll also tell you when the course opens."
					: "Get notified when it opens. You'll join our newsletter."}
			</p>
			<div className='flex gap-2'>
				<input
					type='email'
					required
					autoComplete='email'
					placeholder='Your email address'
					aria-label={`Email address for ${title} updates`}
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					className='flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-secondary-500'
				/>
				<button
					type='submit'
					disabled={status === 'sending'}
					className='inline-flex items-center gap-1 px-4 py-2 bg-secondary-500 text-white text-sm font-medium rounded-lg hover:bg-secondary-600 disabled:opacity-60 transition-colors'
				>
					{status === 'sending' && <Loader2 className='w-4 h-4 animate-spin' />}
					{hasLaunchCode ? 'Send my code' : 'Notify me'}
				</button>
			</div>
			{status === 'error' && (
				<p role='alert' className='text-sm text-red-600 mt-2'>
					{message}
				</p>
			)}
			<div
				aria-hidden='true'
				className='absolute -left-[10000px] w-px h-px overflow-hidden'
			>
				<label>
					Website
					<input
						type='text'
						name='website'
						tabIndex={-1}
						autoComplete='off'
						value={website}
						onChange={(e) => setWebsite(e.target.value)}
					/>
				</label>
			</div>
		</form>
	);
};

export default ComingSoonSignup;
