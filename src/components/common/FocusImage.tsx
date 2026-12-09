import React, { useCallback, useEffect, useRef, useState } from 'react';

/** "X% Y%" -> { x, y } as fractions, or null */
const parseFocus = (focus?: string | null) => {
	const m = /^(\d{1,3})% (\d{1,3})%$/.exec(focus || '');
	return m ? { x: Number(m[1]) / 100, y: Number(m[2]) / 100 } : null;
};

/**
 * The CSS position that centres a focus point in a box showing an image with
 * object-fit / background-size "cover", as far as the image allows (it
 * stops at the image's edges). Plain "X% Y%" object-position does not do
 * this: it lines the point up with the same relative spot in the box, so a
 * point near the top of a tall image lands against the box's top edge.
 */
export const centredCoverPosition = (
	focus: string | null | undefined,
	natural: { width: number; height: number },
	box: { width: number; height: number },
): string | undefined => {
	const point = parseFocus(focus);
	if (
		!point ||
		!natural.width ||
		!natural.height ||
		!box.width ||
		!box.height
	) {
		return undefined;
	}
	const scale = Math.max(
		box.width / natural.width,
		box.height / natural.height,
	);
	const axis = (p: number, imageSize: number, boxSize: number) => {
		const scaled = imageSize * scale;
		const overflow = scaled - boxSize;
		if (overflow <= 0.5) return 50;
		const offset = Math.min(Math.max(p * scaled - boxSize / 2, 0), overflow);
		return Math.round((offset / overflow) * 1000) / 10;
	};
	return `${axis(point.x, natural.width, box.width)}% ${axis(point.y, natural.height, box.height)}%`;
};

/**
 * The cover position for an element showing `src`, kept up to date as the
 * element resizes. Use for background-image boxes; `<FocusImage>` wraps it
 * for <img>.
 */
export const useCoverFocus = <T extends HTMLElement>(
	src: string | undefined,
	focus: string | null | undefined,
) => {
	const ref = useRef<T>(null);
	const [natural, setNatural] = useState<{
		width: number;
		height: number;
	} | null>(null);
	const [position, setPosition] = useState<string | undefined>();

	// Natural size of the image (an <img> reports it itself; backgrounds don't)
	useEffect(() => {
		setNatural(null);
		if (!src || !parseFocus(focus)) return;
		const probe = new Image();
		probe.onload = () =>
			setNatural({ width: probe.naturalWidth, height: probe.naturalHeight });
		probe.src = src;
		return () => {
			probe.onload = null;
		};
	}, [src, focus]);

	const update = useCallback(() => {
		const el = ref.current;
		if (!el || !natural) return setPosition(undefined);
		setPosition(
			centredCoverPosition(focus, natural, {
				width: el.clientWidth,
				height: el.clientHeight,
			}),
		);
	}, [focus, natural]);

	useEffect(() => {
		update();
		const el = ref.current;
		if (!el || !('ResizeObserver' in window)) return;
		const observer = new ResizeObserver(update);
		observer.observe(el);
		return () => observer.disconnect();
	}, [update]);

	return { ref, position };
};

/**
 * An object-cover <img> that keeps `focus` (the point chosen in the editor's
 * focus picker) centred in view.
 */
const FocusImage: React.FC<
	React.ImgHTMLAttributes<HTMLImageElement> & { focus?: string | null }
> = ({ focus, style, src, ...props }) => {
	const { ref, position } = useCoverFocus<HTMLImageElement>(src, focus);
	return (
		<img
			ref={ref}
			src={src}
			style={{ ...style, ...(position && { objectPosition: position }) }}
			{...props}
		/>
	);
};

/**
 * For boxes that show the image as a background (background-size: cover):
 * renders `children(ref, position)` so the box can attach the ref and use
 * the position as its background-position.
 */
export const CoverFocus = <T extends HTMLElement>({
	src,
	focus,
	children,
}: {
	src?: string;
	focus?: string | null;
	children: (
		ref: React.RefObject<T>,
		position: string | undefined,
	) => React.ReactElement;
}) => {
	const { ref, position } = useCoverFocus<T>(src, focus);
	return children(ref, position);
};

export default FocusImage;
