import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { BookOpen, CreditCard, Crown, Loader2, X } from 'lucide-react';
import api from '../../services/api';
import { safeHtml } from '../../utils/safeHtml';

export type EbookRead = {
	id?: number;
	title: string;
	access: 'full' | 'preview';
	html: string;
	chapters: string[];
	chapters_shown: number;
	price?: number | string | null;
	watermark: string;
};

const stop = (e: Event) => e.preventDefault();

/**
 * Reads an ebook online with the Series Pass. The book is drawn in a shadow
 * root (its own styles stay inside) and is hard to lift: no selecting,
 * copying, right-click, dragging or printing, the reader's email across the
 * pages, and the page blurs when the window loses focus. A screenshot can't
 * be stopped by a web page; the watermark is what makes one traceable.
 */
const EbookReader = ({
	id,
	data,
	onClose,
	onBuy,
}: {
	id?: number;
	data?: EbookRead;
	onClose: () => void;
	onBuy?: (method: 'stripe' | 'paypal') => void;
}) => {
	const [book, setBook] = useState<EbookRead | null>(data || null);
	const [error, setError] = useState('');
	const [hidden, setHidden] = useState(false);
	const host = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (data || !id) return;
		api
			.get(`/ebooks/${id}/read`)
			.then((r) => setBook(r.data))
			.catch((e) => setError(e?.response?.data?.error || 'Could not open the ebook.'));
	}, [id, data]);

	// Draw the book in a shadow root, with copying shut off
	useEffect(() => {
		const el = host.current;
		if (!el || !book) return;
		const root = el.shadowRoot || el.attachShadow({ mode: 'open' });
		root.innerHTML = `<style>:host{all:initial;display:block}.reader{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.reader img{pointer-events:none}</style><div class="reader">${safeHtml(book.html)}</div>`;
		const events = ['copy', 'cut', 'contextmenu', 'selectstart', 'dragstart'];
		events.forEach((ev) => root.addEventListener(ev, stop));
		return () => events.forEach((ev) => root.removeEventListener(ev, stop));
	}, [book]);

	// Keys, printing and leaving the window
	useEffect(() => {
		const keys = (e: KeyboardEvent) => {
			const k = e.key.toLowerCase();
			if (k === 'escape') return onClose();
			if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'a', 'p', 's', 'u'].includes(k)) e.preventDefault();
			if (k === 'printscreen') {
				setHidden(true);
				navigator.clipboard?.writeText('').catch(() => {});
			}
		};
		const away = () => setHidden(true);
		const back = () => setHidden(document.hidden);
		const vis = () => setHidden(document.hidden || !document.hasFocus());
		const noPrint = document.createElement('style');
		noPrint.textContent = '@media print { body { display: none !important; } }';
		document.head.appendChild(noPrint);
		window.addEventListener('keydown', keys, true);
		window.addEventListener('blur', away);
		window.addEventListener('focus', back);
		document.addEventListener('visibilitychange', vis);
		document.addEventListener('copy', stop);
		document.addEventListener('contextmenu', stop);
		document.body.style.overflow = 'hidden';
		return () => {
			noPrint.remove();
			window.removeEventListener('keydown', keys, true);
			window.removeEventListener('blur', away);
			window.removeEventListener('focus', back);
			document.removeEventListener('visibilitychange', vis);
			document.removeEventListener('copy', stop);
			document.removeEventListener('contextmenu', stop);
			document.body.style.overflow = '';
		};
	}, [onClose]);

	const mark = book?.watermark || '';
	const tile = mark
		? `url("data:image/svg+xml;utf8,${encodeURIComponent(
				`<svg xmlns='http://www.w3.org/2000/svg' width='360' height='220'><text x='20' y='120' transform='rotate(-25 180 110)' font-family='sans-serif' font-size='15' fill='rgba(120,60,20,0.13)'>${mark.replace(/[<&>'"]/g, '')}</text></svg>`
			)}")`
		: undefined;

	return createPortal(
		<div className='fixed inset-0 z-[70] flex flex-col bg-stone-100' role='dialog' aria-label={book?.title || 'Ebook'}>
			<div className='flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3'>
				<p className='m-0 flex min-w-0 items-center gap-2 font-semibold text-gray-900'>
					<BookOpen className='h-5 w-5 shrink-0 text-secondary-600' />
					<span className='truncate'>{book?.title || 'Ebook'}</span>
					{book?.access === 'preview' && (
						<span className='shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800'>
							Preview · {book.chapters_shown} of {book.chapters.length} chapters
						</span>
					)}
				</p>
				<button onClick={onClose} className='rounded-lg p-2 text-gray-500 hover:bg-gray-100' aria-label='Close'>
					<X className='h-5 w-5' />
				</button>
			</div>

			<div className='relative flex-1 overflow-y-auto'>
				{!book && !error && (
					<div className='flex h-full items-center justify-center text-gray-500'>
						<Loader2 className='mr-2 h-5 w-5 animate-spin' /> Opening…
					</div>
				)}
				{error && <p className='m-8 text-center text-red-700'>{error}</p>}
				{book && (
					<div className='relative mx-auto max-w-4xl bg-white shadow-sm' onContextMenu={(e) => e.preventDefault()}>
						<div ref={host} className={hidden ? 'blur-xl transition' : 'transition'} />
						{tile && <div className='pointer-events-none absolute inset-0' style={{ backgroundImage: tile }} aria-hidden />}
						{book.access === 'preview' && (
							<div className='border-t border-gray-200 bg-primary-50/60 p-8 text-center'>
								<p className='m-0 text-lg font-semibold text-primary-900'>That's the end of the preview</p>
								<p className='m-0 mt-1 text-gray-700'>
									{book.chapters.length - book.chapters_shown} more chapter
									{book.chapters.length - book.chapters_shown === 1 ? '' : 's'}
									{book.chapters.slice(book.chapters_shown, book.chapters_shown + 3).length
										? `: ${book.chapters.slice(book.chapters_shown, book.chapters_shown + 3).join(', ')}${
												book.chapters.length - book.chapters_shown > 3 ? '…' : ''
											}`
										: ''}
								</p>
								{onBuy && (
									<div className='mt-4 flex flex-wrap justify-center gap-2'>
										<button
											onClick={() => onBuy('stripe')}
											className='inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 font-medium text-white hover:bg-primary-700'
										>
											<CreditCard className='h-4 w-4' /> Buy it{book.price ? ` · $${book.price}` : ''}
										</button>
										<button
											onClick={() => onBuy('paypal')}
											className='rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700'
										>
											PayPal
										</button>
									</div>
								)}
								<p className='m-0 mt-3 text-sm text-gray-600'>
									<Crown className='mr-1 inline h-4 w-4 text-secondary-600' />
									Or read every ebook in full with the{' '}
									<Link to='/app' onClick={onClose} className='font-medium text-primary-700 hover:underline'>
										Yearly Series Pass
									</Link>
									.
								</p>
							</div>
						)}
					</div>
				)}
				{hidden && book && (
					<div className='pointer-events-none fixed inset-0 flex items-center justify-center'>
						<p className='rounded-lg bg-white/90 px-4 py-2 text-gray-700 shadow'>Click to keep reading</p>
					</div>
				)}
			</div>
		</div>,
		document.body
	);
};

export default EbookReader;
