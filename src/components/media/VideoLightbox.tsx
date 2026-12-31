import React, { useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * A video in a large window over the page: dark backdrop, close button,
 * previous/next arrows, Escape and arrow keys. Used by the Media page and the
 * dashboard's playlists; each supplies its own player and caption. With a
 * sidebar (the playlists), that sits on the right instead of the arrows.
 * Render it inside <AnimatePresence> for the fade in and out.
 */
const VideoLightbox = ({
	label,
	itemKey,
	index,
	count,
	onIndex,
	onClose,
	player,
	children,
	sidebar,
}: {
	/** The dialog's name for screen readers: the video's title */
	label: string;
	/** Changes with the video, to replay the entrance animation */
	itemKey: string | number;
	index: number;
	count: number;
	onIndex: (i: number) => void;
	onClose: () => void;
	/** Fills the 16:9 frame */
	player: React.ReactNode;
	/** Under the video, white text on the dark backdrop */
	children?: React.ReactNode;
	/** On the right (under the video on phones), replacing the arrows */
	sidebar?: React.ReactNode;
}) => {
	const closeRef = useRef<HTMLButtonElement>(null);
	const many = count > 1 && !sidebar;
	const step = useCallback((d: number) => onIndex((index + d + count) % count), [index, onIndex, count]);

	useEffect(() => {
		closeRef.current?.focus();
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
			else if (many && e.key === 'ArrowRight') step(1);
			else if (many && e.key === 'ArrowLeft') step(-1);
		};
		window.addEventListener('keydown', onKey);
		return () => {
			document.body.style.overflow = prev;
			window.removeEventListener('keydown', onKey);
		};
	}, [many, onClose, step]);

	const arrow =
		'absolute top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 text-white hover:bg-white/25 hidden sm:block';

	return (
		<motion.div
			role='dialog'
			aria-modal='true'
			aria-label={label}
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			className={`fixed inset-0 z-50 bg-black/90 backdrop-blur-sm ${
				sidebar
					? 'overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row lg:items-center gap-6 p-4 pt-16 sm:px-8 lg:pl-10 lg:pr-6 lg:py-6'
					: 'flex items-center justify-center p-4 sm:px-20'
			}`}
			onClick={onClose}
		>
			<motion.div
				key={itemKey}
				initial={{ scale: 0.96, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				transition={{ type: 'spring', stiffness: 260, damping: 26 }}
				className={sidebar ? 'w-full lg:flex-1 min-w-0 lg:max-h-full lg:overflow-y-auto' : 'w-full max-w-5xl'}
				onClick={(e) => e.stopPropagation()}
			>
				{/* As wide as fits, but never taller than the screen leaves room for */}
				<div
					className='relative w-full aspect-video max-h-[75vh] mx-auto bg-black rounded-lg overflow-hidden shadow-2xl'
					style={{ maxWidth: 'calc(75vh * 16 / 9)' }}
				>
					{player}
				</div>
				{children && <div className='mt-4 text-white text-center mx-auto max-w-3xl'>{children}</div>}
			</motion.div>
			{sidebar && (
				// Outside the animated part, so it keeps its place when the video changes
				<aside
					className='w-full lg:w-80 xl:w-96 shrink-0 lg:self-stretch lg:mt-10 lg:overflow-y-auto overscroll-contain rounded-lg bg-gray-900 border border-white/10 shadow-2xl'
					onClick={(e) => e.stopPropagation()}
				>
					{sidebar}
				</aside>
			)}

			<button
				ref={closeRef}
				type='button'
				onClick={onClose}
				aria-label='Close video'
				className='absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/25'
			>
				<X className='w-6 h-6' />
			</button>
			{many && (
				<>
					<button
						type='button'
						onClick={(e) => {
							e.stopPropagation();
							step(-1);
						}}
						aria-label='Previous video'
						className={`${arrow} left-4`}
					>
						<ChevronLeft className='w-7 h-7' />
					</button>
					<button
						type='button'
						onClick={(e) => {
							e.stopPropagation();
							step(1);
						}}
						aria-label='Next video'
						className={`${arrow} right-4`}
					>
						<ChevronRight className='w-7 h-7' />
					</button>
				</>
			)}
		</motion.div>
	);
};

export default VideoLightbox;
