import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { Class } from '../../services/classService';
import { convertToEmbedUrl } from '../../utils/classes';
import RichContent from '../common/RichContent';
import { safeHref } from '../../utils/safeHtml';

/**
 * A class's description in a pop-up, opened from its card on the Classes
 * page, with the class video (the card's Media button) above it.
 */
const ClassDescriptionModal: React.FC<{ classItem: Class; onClose: () => void }> = ({ classItem, onClose }) => {
	const closeButton = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		closeButton.current?.focus();
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
		};
		document.addEventListener('keydown', onKey);
		// Keep the page behind from scrolling
		const overflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.removeEventListener('keydown', onKey);
			document.body.style.overflow = overflow;
		};
	}, [onClose]);

	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			className='fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4'
			onClick={(e) => {
				if (e.target === e.currentTarget) onClose();
			}}
		>
			<motion.div
				initial={{ scale: 0.95, opacity: 0 }}
				animate={{ scale: 1, opacity: 1 }}
				exit={{ scale: 0.95, opacity: 0 }}
				role='dialog'
				aria-modal='true'
				aria-labelledby='class-description-title'
				className='bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col'
			>
				<div className='flex items-start justify-between gap-4 p-6 pb-3 border-b border-gray-100'>
					<div>
						<p className='text-xs font-medium text-secondary-600 uppercase tracking-wide'>Description</p>
						<h3 id='class-description-title' className='text-xl font-bold text-gray-900'>
							{classItem.class_name}
						</h3>
					</div>
					<button
						ref={closeButton}
						type='button'
						onClick={onClose}
						className='p-1 text-gray-500 hover:text-gray-800 rounded'
						aria-label='Close'
					>
						<X className='w-5 h-5' />
					</button>
				</div>
				<div className='p-6 pt-4 overflow-y-auto'>
					{classItem.video_embed_url && (
						<div className='aspect-video w-full mb-5 rounded-lg overflow-hidden bg-gray-900'>
							<iframe
								src={safeHref(convertToEmbedUrl(classItem.video_embed_url))}
								className='w-full h-full'
								allowFullScreen
								title={`${classItem.class_name} video`}
								allow='encrypted-media; picture-in-picture'
							/>
						</div>
					)}
					<RichContent html={classItem.description} className='text-gray-700' />
				</div>
			</motion.div>
		</motion.div>
	);
};

export default ClassDescriptionModal;
