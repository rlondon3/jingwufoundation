import { useLayoutEffect, useState } from 'react';

/**
 * Lines up matching sections of cards that sit side by side.
 *
 * Inside the container, mark each card with `data-align-card` and each
 * section with `data-align="<name>"`. Sections with the same name in cards on
 * the same row all get the height of the tallest, so a card with less in a
 * section (two class days instead of three) keeps the space and everything
 * below stays level. With `acrossRows`, every card is matched, row or not
 * (cards stacked on a phone still come out the same height).
 *
 * Re-measured when the container or any card changes size. Returns a ref for
 * the container; it may appear later (after data loads).
 */
export const useAlignRows = ({ acrossRows = false } = {}) => {
	const [root, setRoot] = useState<HTMLElement | null>(null);
	useLayoutEffect(() => {
		if (!root) return;
		let frame = 0;

		const align = () => {
			const items = [...root.querySelectorAll<HTMLElement>('[data-align]')];
			// Measure everything at its natural height first
			items.forEach((el) => (el.style.minHeight = ''));
			const groups = new Map<string, { el: HTMLElement; h: number }[]>();
			for (const el of items) {
				const card = el.closest<HTMLElement>('[data-align-card]');
				if (!card || !root.contains(card)) continue;
				// Layout position, not screen position: entrance animations move cards for a moment
				const row = acrossRows ? 0 : card.offsetTop;
				const key = `${row}|${el.dataset.align}`;
				const list = groups.get(key) ?? [];
				list.push({ el, h: el.getBoundingClientRect().height });
				groups.set(key, list);
			}
			groups.forEach((list) => {
				if (list.length < 2) return;
				const max = Math.max(...list.map((x) => x.h));
				list.forEach(({ el, h }) => {
					if (h < max) el.style.minHeight = `${Math.ceil(max)}px`;
				});
			});
		};
		const schedule = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(align);
		};

		align();
		// Watch the container and the cards' contents (text wrapping, data loading)
		const resize = new ResizeObserver(schedule);
		resize.observe(root);
		const mutate = new MutationObserver(schedule);
		mutate.observe(root, { childList: true, subtree: true, characterData: true });
		document.fonts?.ready.then(schedule).catch(() => {});
		window.addEventListener('resize', schedule);
		return () => {
			cancelAnimationFrame(frame);
			resize.disconnect();
			mutate.disconnect();
			window.removeEventListener('resize', schedule);
			root.querySelectorAll<HTMLElement>('[data-align]').forEach((el) => (el.style.minHeight = ''));
		};
	}, [root, acrossRows]);
	return setRoot;
};
