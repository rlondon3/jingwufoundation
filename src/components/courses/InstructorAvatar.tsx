import { useState } from 'react';
import { SITE_LOGO } from '../../constants/brand';

/**
 * The picture beside the instructor's name on course cards and pages: the
 * admin's profile picture when there is one, otherwise (or if that image is
 * missing) the Jing Wu logo.
 */
const InstructorAvatar = ({ src, alt, className }: { src?: string; alt: string; className: string }) => {
	const [failed, setFailed] = useState(false);
	const photo = src && !failed ? src : null;
	return (
		<img
			src={photo || SITE_LOGO}
			alt={alt}
			onError={() => setFailed(true)}
			className={`${className} rounded-full ${photo ? 'object-cover' : 'object-contain bg-white ring-1 ring-gray-200'}`}
		/>
	);
};

export default InstructorAvatar;
