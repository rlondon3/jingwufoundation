/**
 * A header background photo that isn't cropped on wide screens: the whole
 * photo at the header's height, with a blurred copy of it filling the sides.
 * Phones (where the photo fits the shape anyway) get it full-bleed.
 */
const PhotoBackdrop = ({ src, position = 'center' }: { src: string; position?: string }) => (
	<>
		<div
			aria-hidden
			className='absolute inset-0 bg-cover bg-no-repeat md:scale-110 md:blur-md'
			style={{ backgroundImage: `url(${src})`, backgroundPosition: position }}
		/>
		<div
			aria-hidden
			className='absolute inset-0 hidden md:block bg-contain bg-center bg-no-repeat'
			style={{ backgroundImage: `url(${src})` }}
		/>
	</>
);

export default PhotoBackdrop;
