import React from 'react';
import { Crosshair } from 'lucide-react';

/** Default focus: the centre of the image */
export const DEFAULT_THUMBNAIL_FOCUS = '50% 50%';

const parse = (focus?: string) => {
	const m = /^(\d{1,3})% (\d{1,3})%$/.exec(focus || '');
	return m ? { x: Number(m[1]), y: Number(m[2]) } : { x: 50, y: 50 };
};

/**
 * Pick which part of a course thumbnail stays in view when the course card
 * and the course banner crop it. Click (or drag across) the full image to set
 * the point; the previews show both crops as students will see them.
 */
const ThumbnailFocusPicker: React.FC<{
	src: string;
	focus?: string;
	onChange: (focus: string) => void;
}> = ({ src, focus, onChange }) => {
	const { x, y } = parse(focus);
	const position = `${x}% ${y}%`;

	const setFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
		const box = e.currentTarget.getBoundingClientRect();
		const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
		onChange(
			`${clamp(((e.clientX - box.left) / box.width) * 100)}% ${clamp(
				((e.clientY - box.top) / box.height) * 100,
			)}%`,
		);
	};

	return (
		<div className='space-y-3'>
			<p className='text-sm text-gray-600 flex items-center gap-1'>
				<Crosshair className='w-4 h-4' />
				Click the part of the image to keep in view (for example, faces).
			</p>
			<div className='flex flex-wrap gap-4 items-start'>
				{/* Whole image; the point marks the focus */}
				<div
					role='slider'
					aria-label='Thumbnail focus point'
					aria-valuetext={`${x}% across, ${y}% down`}
					aria-valuenow={y}
					tabIndex={0}
					onPointerDown={(e) => {
						e.currentTarget.setPointerCapture(e.pointerId);
						setFromPointer(e);
					}}
					onPointerMove={(e) => e.buttons === 1 && setFromPointer(e)}
					onKeyDown={(e) => {
						const step = e.shiftKey ? 10 : 2;
						const moves: Record<string, [number, number]> = {
							ArrowLeft: [-step, 0],
							ArrowRight: [step, 0],
							ArrowUp: [0, -step],
							ArrowDown: [0, step],
						};
						const move = moves[e.key];
						if (!move) return;
						e.preventDefault();
						const clamp = (n: number) => Math.min(100, Math.max(0, n));
						onChange(`${clamp(x + move[0])}% ${clamp(y + move[1])}%`);
					}}
					className='relative inline-block cursor-crosshair select-none touch-none rounded-lg overflow-hidden border border-gray-300 focus:outline-none focus:ring-2 focus:ring-secondary-500'
				>
					<img
						src={src}
						alt=''
						draggable={false}
						className='block max-w-[16rem] max-h-48 w-auto h-auto'
					/>
					<span
						className='absolute w-5 h-5 -ml-2.5 -mt-2.5 rounded-full border-2 border-white bg-secondary-500/70 shadow pointer-events-none'
						style={{ left: `${x}%`, top: `${y}%` }}
					/>
				</div>

				<div className='space-y-2'>
					<div>
						<p className='text-xs text-gray-500 mb-1'>Course card</p>
						<img
							src={src}
							alt=''
							className='w-48 h-24 object-cover rounded border border-gray-200'
							style={{ objectPosition: position }}
						/>
					</div>
					<div>
						<p className='text-xs text-gray-500 mb-1'>Course banner</p>
						<img
							src={src}
							alt=''
							className='w-72 h-16 object-cover rounded border border-gray-200'
							style={{ objectPosition: position }}
						/>
					</div>
					{position !== DEFAULT_THUMBNAIL_FOCUS && (
						<button
							type='button'
							onClick={() => onChange(DEFAULT_THUMBNAIL_FOCUS)}
							className='text-xs text-secondary-600 hover:underline'
						>
							Reset to centre
						</button>
					)}
				</div>
			</div>
		</div>
	);
};

export default ThumbnailFocusPicker;
