/**
 * Blog posts are often stored as complete HTML documents with their own
 * <title> and <meta> tags. Injected into the page body, those become a second,
 * conflicting set of metadata. Strip them at render time; the stored article
 * (and its <style>, which the layout depends on) is left untouched.
 */
export const stripDocumentHead = (html: string): string =>
	html
		.replace(/<!DOCTYPE[^>]*>/gi, '')
		.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '')
		.replace(/<meta\b[^>]*>/gi, '')
		.replace(/<link\b[^>]*\brel=["']?canonical["']?[^>]*>/gi, '');

/** Readable text from stored HTML (course descriptions are whole documents). */
export const htmlToText = (html: string): string =>
	html
		.replace(/<(head|style|script|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
		.replace(/<!--[\s\S]*?-->/g, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/\s+/g, ' ')
		.trim();
