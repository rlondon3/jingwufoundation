import React, { useEffect, useId, useState } from 'react';
import { CheckCircle, Loader2 } from 'lucide-react';
import newsletterService, { apiError } from '../../services/newsletterService';
import { trackEvent } from '../../utils/analytics';

interface Props {
	/**
	 * hero: on the homepage photo; footer: the footer column; card: the light
	 * widget beside (or, on phones, after) each article
	 */
	variant: 'hero' | 'footer' | 'card';
	/** Recorded with the subscriber, e.g. 'article-22' (defaults by variant) */
	source?: string;
}

/**
 * Newsletter sign-up. New subscribers get a welcome email with a single-use
 * code for one free ebook.
 */
const NewsletterSignup = ({ variant, source }: Props) => {
	// Unique per form: a page can show the same variant twice (sidebar + phone)
	const inputId = `newsletter-email-${variant}-${useId().replace(/:/g, '')}`;
	const [email, setEmail] = useState('');
	// Honeypot: hidden from people, filled in by bots
	const [website, setWebsite] = useState('');
	const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>(
		'idle',
	);
	const [message, setMessage] = useState('');
	const hero = variant === 'hero';
	const card = variant === 'card';
	// Mention the free ebook only while the offer is running
	const [offer, setOffer] = useState(false);
	useEffect(() => {
		newsletterService.offerActive().then(setOffer);
	}, []);

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		setStatus('sending');
		try {
			await newsletterService.subscribe(
				email.trim(),
				source || (variant === 'hero' ? 'home' : variant),
				website,
			);
			setStatus('done');
			trackEvent('newsletter_signup', { location: variant });
		} catch (error) {
			setStatus('error');
			setMessage(apiError(error, 'Something went wrong. Please try again.'));
		}
	};

	if (status === 'done' && card) {
		return (
			<div
				role='status'
				className='flex items-start gap-2 text-gray-700 font-sans'
			>
				<CheckCircle className='w-5 h-5 shrink-0 mt-0.5 text-secondary-500' />
				<p className='m-0 p-0 indent-0 text-left text-sm leading-relaxed'>
					Thank you for subscribing. Check your inbox for your welcome email.
				</p>
			</div>
		);
	}

	if (status === 'done') {
		return (
			<div
				role='status'
				className={`flex items-start gap-2 ${hero ? 'justify-center text-white' : 'text-white/80'}`}
			>
				<CheckCircle className='w-5 h-5 shrink-0 mt-0.5 text-secondary-500' />
				<p
					className={`m-0 indent-0 leading-relaxed font-sans ${hero ? 'text-base text-left' : 'text-sm'}`}
				>
					Thank you for subscribing. Check your inbox for your welcome email.
				</p>
			</div>
		);
	}

	const honeypot = (
		// No label text: text-only readers would show it as a stray word
		<div
			aria-hidden='true'
			className='absolute -left-[10000px] w-px h-px overflow-hidden'
		>
			<input
				type='text'
				name='website'
				tabIndex={-1}
				autoComplete='off'
				value={website}
				onChange={(e) => setWebsite(e.target.value)}
			/>
		</div>
	);

	const input = (
		<input
			id={inputId}
			type='email'
			name='email'
			required
			autoComplete='email'
			placeholder='Your email address'
			value={email}
			onChange={(e) => setEmail(e.target.value)}
			className={
				card
					? 'w-full m-0 px-3 py-2 rounded-md bg-white border border-gray-300 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-secondary-500 font-sans'
					: hero
						? 'flex-1 min-w-0 px-4 py-3 rounded-lg bg-white/10 border border-white/30 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-secondary-500'
						: 'w-full px-3 py-2 rounded-md bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-secondary-500'
			}
		/>
	);

	// A real label, so the field shows up in text-only and screen-reader views
	const label = (
		<label htmlFor={inputId} className='sr-only'>
			Email address
		</label>
	);

	const button = (
		<button
			type='submit'
			disabled={status === 'sending'}
			className={`inline-flex items-center justify-center gap-2 bg-secondary-500 text-white font-medium hover:bg-secondary-600 disabled:opacity-60 transition-colors ${
				hero
					? 'px-6 py-3 rounded-lg'
					: 'w-full m-0 px-4 py-2 rounded-md font-sans'
			}`}
		>
			{status === 'sending' && <Loader2 className='w-4 h-4 animate-spin' />}
			Subscribe
		</button>
	);

	const error = status === 'error' && (
		<p
			role='alert'
			className={`m-0 mt-2 indent-0 text-left text-sm ${card ? 'text-red-600' : hero ? 'text-red-300' : 'text-red-400'}`}
		>
			{message}
		</p>
	);

	if (hero) {
		return (
			<form onSubmit={submit} className='relative max-w-md mx-auto'>
				<p className='m-0 mb-3 p-0 indent-0 text-center text-base leading-relaxed text-white/90 font-sans'>
					{offer
						? 'Subscribe to our newsletter and receive a free ebook of your choice.'
						: 'Subscribe to our newsletter for research, new publications and news.'}
				</p>
				{label}
				<div className='flex flex-col sm:flex-row gap-2'>
					{input}
					{button}
				</div>
				{error}
				{honeypot}
			</form>
		);
	}

	if (card) {
		return (
			<form onSubmit={submit} className='relative font-sans'>
				<p className='m-0 mb-4 p-0 indent-0 text-left text-sm leading-relaxed text-gray-600'>
					{offer
						? 'Research, new publications and news. Subscribe and receive a free ebook of your choice.'
						: 'Research, new publications and news, by email.'}
				</p>
				{label}
				<div className='space-y-2'>
					{input}
					{button}
				</div>
				{error}
				{honeypot}
			</form>
		);
	}

	return (
		<form onSubmit={submit} className='relative'>
			<p className='text-white/60 mb-4'>
				Research, new publications and news.
				{offer && ' Subscribe and receive a free ebook of your choice.'}
			</p>
			{label}
			<div className='space-y-2'>
				{input}
				{button}
			</div>
			{error}
			{honeypot}
		</form>
	);
};

export default NewsletterSignup;
