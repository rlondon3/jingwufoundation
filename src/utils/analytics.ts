// Type declarations for Google Analytics
declare global {
	interface Window {
		dataLayer: any[];
		gtag: (...args: any[]) => void;
	}
}

export const GA_MEASUREMENT_ID = 'G-NWBT0FV76X';

// Initialize GA4
export const initGA = () => {
	// Load gtag script
	const script = document.createElement('script');
	script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
	script.async = true;
	document.head.appendChild(script);

	// Initialize dataLayer and gtag
	window.dataLayer = window.dataLayer || [];
	function gtag(...args: any[]) {
		window.dataLayer.push(args);
	}
	window.gtag = gtag;

	gtag('js', new Date());
	gtag('config', GA_MEASUREMENT_ID, {
		page_title: document.title,
		page_location: window.location.href,
	});
};

// Track page views (for route changes)
export const trackPageView = (path: string, title: string) => {
	if (typeof window.gtag !== 'undefined') {
		// Get basic geography info from browser
		const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		const language = navigator.language;
		
		window.gtag('config', GA_MEASUREMENT_ID, {
			page_path: path,
			page_title: title,
			custom_map: {
				'custom_parameter_1': 'timezone',
				'custom_parameter_2': 'language'
			}
		});

		// Send additional geography data as event
		window.gtag('event', 'page_view_geo', {
			timezone: timezone,
			language: language,
			user_agent: navigator.userAgent.substring(0, 100), // Truncate for privacy
			screen_resolution: `${screen.width}x${screen.height}`,
			page_path: path
		});
	}
};

// Track custom events
export const trackEvent = (eventName: string, parameters: Record<string, any> = {}) => {
	if (typeof window.gtag !== 'undefined') {
		window.gtag('event', eventName, parameters);
	}
};
