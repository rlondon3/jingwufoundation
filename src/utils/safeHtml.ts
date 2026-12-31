import DOMPurify from 'dompurify';

/**
 * HTML written in the admin editors (blog posts, lessons, resources, ebooks,
 * course descriptions), cleaned just before it's shown. Keeps formatting,
 * styles, images and https embeds; removes anything that could run code:
 * <script>, event handlers (onerror=...), javascript: links, forms, <object>.
 * If an admin account were ever taken over, its content still couldn't run
 * code in visitors' browsers.
 */
let hooked = false;
const setup = () => {
	if (hooked || !DOMPurify.isSupported) return;
	hooked = true;
	DOMPurify.addHook('uponSanitizeElement', (node, data) => {
		// Embeds only over https (video players, maps...); they run on their own site
		if (data.tagName === 'iframe') {
			const src = (node as Element).getAttribute?.('src') || '';
			if (!/^https:\/\//i.test(src)) node.parentNode?.removeChild(node);
		}
	});
	DOMPurify.addHook('afterSanitizeAttributes', (node) => {
		if ((node as Element).tagName === 'A' && (node as Element).getAttribute('target') === '_blank') {
			(node as Element).setAttribute('rel', 'noopener noreferrer');
		}
	});
};

/** Fallback where there's no browser (prerendering): drop the risky parts by pattern */
const stripRisky = (html: string) =>
	html
		.replace(/<(script|object|embed|form)\b[\s\S]*?<\/\1\s*>/gi, '')
		.replace(/<(script|object|embed|base|meta|link)\b[^>]*>/gi, '')
		.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
		.replace(/(href|src|xlink:href|action|formaction)\s*=\s*(["']?)\s*(javascript|vbscript|data:text\/html)[^"'\s>]*\2/gi, '$1="#"');

export const safeHtml = (html?: string | null): string => {
	const value = String(html ?? '');
	if (!value) return '';
	setup();
	if (!DOMPurify.isSupported) return stripRisky(value);
	return DOMPurify.sanitize(value, {
		// Parse everything as page content, so <style> blocks from whole-page
		// HTML (ebooks, some posts) are kept rather than dropped with <head>
		FORCE_BODY: true,
		ADD_TAGS: ['iframe'],
		ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'target', 'scrolling', 'loading'],
		FORBID_TAGS: ['form', 'input', 'button', 'textarea', 'select', 'object', 'embed', 'base', 'meta', 'link'],
	});
};

/**
 * A link or embed address typed in the admin (button links, stage links,
 * video embeds): only web, mail and phone links, or site paths. Anything else
 * (javascript:, data:) becomes undefined, so the link does nothing.
 */
export const safeHref = (url?: string | null): string | undefined => {
	const value = String(url ?? '').trim();
	if (!value) return undefined;
	if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
	if (/^\/(?![/\\])/.test(value) || value.startsWith('#') || value.startsWith('?')) return value;
	// "www.example.com" style, no scheme: treat as https
	if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#]|$)/i.test(value)) return `https://${value}`;
	return undefined;
};
