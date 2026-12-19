import { useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { presenceService } from '../../services/presenceService';

const EVERY = 60 * 1000;

/**
 * Tells the server a signed-in member has the site open: on sign-in, then
 * once a minute while the tab is showing, and on coming back to the tab.
 * Feeds the admin's "online now" and "online today" counts. Renders nothing.
 */
const Heartbeat = () => {
	const { user } = useAuth();
	const memberId = user && !user.isAdmin ? user.id : null;

	useEffect(() => {
		if (!memberId) return;
		let last = 0;
		const beat = () => {
			if (document.visibilityState !== 'visible' || Date.now() - last < EVERY - 5000) return;
			last = Date.now();
			presenceService.heartbeat().catch(() => {});
		};
		beat();
		const timer = window.setInterval(beat, EVERY);
		document.addEventListener('visibilitychange', beat);
		return () => {
			window.clearInterval(timer);
			document.removeEventListener('visibilitychange', beat);
		};
	}, [memberId]);

	return null;
};

export default Heartbeat;
