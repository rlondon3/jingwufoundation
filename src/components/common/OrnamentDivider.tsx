import React from 'react';

/** A styled divider: a gold line fading out at both ends, with a small diamond in the middle */
const OrnamentDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
	<div role='separator' className={`flex items-center gap-3 ${className}`}>
		<span className='h-px flex-1 bg-gradient-to-r from-transparent via-primary-300 to-primary-500' />
		<span className='w-2 h-2 rotate-45 rounded-[1px] bg-primary-500 shadow-sm' />
		<span className='h-px flex-1 bg-gradient-to-l from-transparent via-primary-300 to-primary-500' />
	</div>
);

export default OrnamentDivider;
