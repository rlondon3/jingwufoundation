/** Shared entrance and hover animations for the lineage and classes sections */
export const fadeInUp = {
	hidden: { opacity: 0, y: 60, scale: 0.95 },
	visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.8, ease: 'easeOut' } },
};

export const staggerContainer = {
	hidden: { opacity: 0 },
	visible: { opacity: 1, transition: { staggerChildren: 0.2, delayChildren: 0.1 } },
};

export const cardVariants = {
	hidden: { opacity: 0, scale: 0.8, y: 50 },
	visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.8, ease: 'easeOut' } },
	hover: { scale: 1.05, y: -10, transition: { duration: 0.3, ease: 'easeInOut' } },
};
