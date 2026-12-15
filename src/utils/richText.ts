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
