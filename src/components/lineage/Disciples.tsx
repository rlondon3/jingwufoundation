import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { CardName } from '../common/Named';
import RichContent from '../common/RichContent';
import type { Disciple, VideoKind } from '../../services/discipleService';

/** A player address from the server (only known video players are accepted there) */
export const VideoFrame = ({ src, kind, title }: { src: string; kind: VideoKind; title: string }) => (
	<div className='aspect-video bg-black rounded-lg overflow-hidden'>
		{kind === 'file' ? (
			<video src={src} controls playsInline preload='metadata' className='w-full h-full' aria-label={title} />
		) : (
			<iframe
				src={src}
				title={title}
				className='w-full h-full'
				allow='accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'
				allowFullScreen
				referrerPolicy='strict-origin-when-cross-origin'
			/>
		)}
	</div>
);

const initials = (name: string) =>
	name
		.split(/\s+/)
		.filter((w) => /^[A-Za-z]/.test(w))
		.slice(0, 2)
		.map((w) => w[0].toUpperCase())
		.join('');

/** The round photo, or the name's initials while there's no photo */
export const DisciplePhoto = ({ d, className }: { d: Pick<Disciple, 'name' | 'photo_url'>; className: string }) =>
	d.photo_url ? (
		<img src={d.photo_url} alt={d.name} loading='lazy' className={`${className} rounded-full object-cover shrink-0`} />
	) : (
		<div
			aria-hidden='true'
			className={`${className} rounded-full shrink-0 bg-secondary-50 text-secondary-600 flex items-center justify-center font-semibold`}
		>
			{initials(d.name)}
		</div>
	);

/**
 * A disciple's square card: round photo, name and focus centered. It opens
 * their popup only when they have a biography.
 */
export const DiscipleCard = ({ d, onOpen }: { d: Disciple; onOpen: (d: Disciple) => void }) => {
	const content = (
		<>
			<DisciplePhoto d={d} className='w-16 h-16 sm:w-20 md:w-24 sm:h-20 md:h-24 border-2 border-secondary-200 text-lg' />
			<div className='mt-2 sm:mt-3 min-w-0 w-full'>
				<CardName
					en={d.name}
					py={d.pinyin ?? undefined}
					zh={d.chinese_name ?? undefined}
					nameClass='text-sm sm:text-base md:text-lg font-semibold text-gray-900 leading-snug'
					subClass='text-xs text-gray-700'
					zhClass='text-sm'
				/>
				{d.focus && (
					<p className='text-[11px] uppercase tracking-wide text-secondary-600 mt-1 leading-tight'>{d.focus}</p>
				)}
			</div>
		</>
	);
	const box =
		'w-full aspect-square flex flex-col items-center justify-center text-center p-3 rounded-lg border border-gray-200 bg-white shadow-sm';
	return d.bio ? (
		<button
			type='button'
			onClick={() => onOpen(d)}
			className={`${box} transition-[border-color,box-shadow] duration-300 hover:border-secondary-500 hover:shadow-md focus-visible:border-secondary-500 focus-visible:shadow-md`}
		>
			{content}
		</button>
	) : (
		<div className={box}>{content}</div>
	);
};

/** A jìmíng dìzǐ (记名弟子) under the cards: just the name; with a biography it opens the popup */
export const DiscipleName = ({ d, onOpen }: { d: Disciple; onOpen: (d: Disciple) => void }) => {
	const content = (
		<>
			<span className='font-medium'>{d.name}</span>
			{d.chinese_name && (
				<span lang='zh' className='font-chinese ml-1.5 text-secondary-600'>
					{d.chinese_name}
				</span>
			)}
		</>
	);
	return d.bio ? (
		<button
			type='button'
			onClick={() => onOpen(d)}
			className='text-base md:text-lg text-gray-800 hover:text-secondary-700 underline decoration-secondary-300 underline-offset-4 hover:decoration-secondary-600 transition-colors'
		>
			{content}
		</button>
	) : (
		<span className='text-base md:text-lg text-gray-800'>{content}</span>
	);
};

/** A disciple's popup, styled like the Ancestral Teachers' popups */
export const DiscipleModal = ({ d, onClose }: { d: Disciple; onClose: () => void }) => {
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [onClose]);

	return (
		<div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4' onClick={onClose}>
			<motion.div
				initial={{ opacity: 0, scale: 0.8 }}
				animate={{ opacity: 1, scale: 1 }}
				role='dialog'
				aria-modal='true'
				aria-label={d.name}
				onClick={(e) => e.stopPropagation()}
				className='bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto relative'
			>
				<button
					type='button'
					onClick={onClose}
					aria-label='Close'
					className='absolute top-4 right-4 z-10 p-2 bg-black/10 hover:bg-black/20 rounded-full transition-colors'
				>
					<X className='w-5 h-5' />
				</button>
				<div className='p-6'>
					<div className='text-center mb-6'>
						<DisciplePhoto d={d} className='w-28 h-28 mx-auto mb-4 border-4 border-secondary-500/30 text-2xl' />
						<CardName
							en={d.name}
							py={d.pinyin ?? undefined}
							zh={d.chinese_name ?? undefined}
							nameClass='text-2xl font-bold text-gray-900 mb-1'
							subClass='text-lg text-gray-600 mb-1'
							zhClass='text-xl'
						/>
						{d.focus && <p className='text-gray-500'>{d.focus}</p>}
					</div>
					{d.bio && (
						<RichContent html={d.bio} className='prose prose-lg text-gray-700 leading-relaxed' />
					)}
					{d.video_src && (
						<div className='mt-6'>
							<VideoFrame src={d.video_src} kind={d.video_kind} title={`${d.name}: video`} />
						</div>
					)}
				</div>
			</motion.div>
		</div>
	);
};
