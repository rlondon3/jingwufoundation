/** Small helpers for text-editor HTML, kept out of the (lazy-loaded) editor itself */

export const escapeHtml = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * HTML as is; plain text (older descriptions written before the editor) as
 * paragraphs, with blank lines between them and single line breaks kept.
 */
export const toRichHtml = (value?: string | null) => {
	if (!value) return '';
	if (/<[a-z][\s\S]*>/i.test(value)) return value;
	return value
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.filter(Boolean)
		.map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
		.join('');
};

/**
 * A news body written in the text editor (HTML, cleaned by the server when
 * saved), as opposed to an older plain-text one. Same test as the server's
 * isHtmlBody (utilis/newsletterTemplate.js), which decides what it cleans.
 */
export const isHtmlNewsBody = (body?: string | null) => /<(p|h[1-6]|ul|ol|div|blockquote|table|br)\b/i.test(body || '');

/** True when editor HTML has no text, video, table or divider in it */
export const isEmptyRichHtml = (html: string) =>
	!/<(iframe|hr|table)\b/i.test(html) && !html.replace(/<[^>]*>/g, '').replace(/&nbsp;|\s/g, '');
