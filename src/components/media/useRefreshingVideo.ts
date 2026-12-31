import { useEffect, useRef, useState } from 'react';
import type { SyntheticEvent } from 'react';

type VideoEvent = SyntheticEvent<HTMLVideoElement>;

/** Which video a link plays: a play link names it in public_id; otherwise the address without its query */
const videoOf = (url?: string) => {
	if (!url) return '';
	try {
		const u = new URL(url);
		return u.searchParams.get('public_id') ?? u.origin + u.pathname;
	} catch {
		return url;
	}
};
const sameVideo = (a?: string, b?: string) => !!a && !!b && videoOf(a) === videoOf(b);

/**
 * Private videos play through links that expire after 20 minutes. When the
 * link runs out (the video errors), ask the server for a fresh one and carry
 * on from the same second, playing again if it was playing. Spread the
 * returned handlers onto the <video>.
 */
export const useRefreshingVideo = (src: string | undefined, fetchFresh?: () => Promise<string | null | undefined>) => {
	const [current, setCurrent] = useState(src);
	// A new link to the same video (the page reloaded its data) keeps the one playing
	useEffect(() => setCurrent((cur) => (sameVideo(cur, src) ? cur : src)), [src]);
	const playing = useRef(false);
	const resume = useRef<{ at: number; play: boolean } | null>(null);
	const lastTry = useRef(0);

	return {
		src: current,
		onPlay: () => {
			playing.current = true;
		},
		onPause: () => {
			playing.current = false;
		},
		onError: async (e: VideoEvent) => {
			// At most one try every 15 s, so a video that's really broken doesn't loop
			if (!fetchFresh || Date.now() - lastTry.current < 15000) return;
			lastTry.current = Date.now();
			resume.current = { at: e.currentTarget.currentTime, play: playing.current };
			const fresh = await fetchFresh().catch(() => null);
			if (fresh) setCurrent(fresh);
		},
		onLoadedMetadata: (e: VideoEvent) => {
			const r = resume.current;
			if (!r) return;
			resume.current = null;
			e.currentTarget.currentTime = r.at;
			if (r.play) e.currentTarget.play().catch(() => {});
		},
	};
};
