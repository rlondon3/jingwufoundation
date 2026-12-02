/**
 * One description of the <head> tags a page gets, shared by the server
 * (string HTML) and <Seo> (React Helmet). Tags managed by Helmet carry
 * data-rh="true" so Helmet replaces them in place instead of duplicating them.
 */
import { ROBOTS_INDEX, ROBOTS_NOINDEX, type SeoData } from './routes';
import { SITE_NAME, siteJsonLd } from './site';

export interface MetaTag {
	key: 'name' | 'property';
	name: string;
	content: string;
}

export const metaTags = (seo: SeoData): MetaTag[] => {
	const tags: MetaTag[] = [
		{ key: 'name', name: 'description', content: seo.description },
		{ key: 'name', name: 'robots', content: seo.robots === 'index' ? ROBOTS_INDEX : ROBOTS_NOINDEX },
	];
	if (seo.keywords) tags.push({ key: 'name', name: 'keywords', content: seo.keywords });
	tags.push(
		{ key: 'property', name: 'og:site_name', content: SITE_NAME },
		{ key: 'property', name: 'og:locale', content: 'en_US' },
		{ key: 'property', name: 'og:type', content: seo.ogType },
		{ key: 'property', name: 'og:title', content: seo.title },
		{ key: 'property', name: 'og:description', content: seo.description },
		{ key: 'property', name: 'og:image', content: seo.image }
	);
	if (seo.imageAlt) tags.push({ key: 'property', name: 'og:image:alt', content: seo.imageAlt });
	if (seo.canonical) tags.push({ key: 'property', name: 'og:url', content: seo.canonical });
	tags.push(
		{ key: 'name', name: 'twitter:card', content: 'summary_large_image' },
		{ key: 'name', name: 'twitter:title', content: seo.title },
		{ key: 'name', name: 'twitter:description', content: seo.description },
		{ key: 'name', name: 'twitter:image', content: seo.image }
	);
	if (seo.imageAlt) tags.push({ key: 'name', name: 'twitter:image:alt', content: seo.imageAlt });
	return tags.concat(seo.extraMeta ?? []);
};

/** JSON for a <script type="application/ld+json">, safe to inline in HTML. */
export const jsonLdText = (data: unknown) =>
	JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

const escapeAttr = (value: string) =>
	value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');

const escapeText = (value: string) =>
	value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const SEO_START = '<!--seo:start-->';
export const SEO_END = '<!--seo:end-->';

/** The SEO block of the initial HTML <head>, between SEO_START and SEO_END. */
export const renderHead = (seo: SeoData): string => {
	const lines = [
		SEO_START,
		`<title>${escapeText(seo.title)}</title>`,
		...metaTags(seo).map(
			(t) => `<meta data-rh="true" ${t.key}="${escapeAttr(t.name)}" content="${escapeAttr(t.content)}" />`
		),
	];
	if (seo.canonical) {
		lines.push(`<link data-rh="true" rel="canonical" href="${escapeAttr(seo.canonical)}" />`);
	}
	// Site-wide Organization/WebSite graph: not Helmet-managed, never removed.
	lines.push(`<script type="application/ld+json">${jsonLdText(siteJsonLd())}</script>`);
	for (const data of seo.jsonLd) {
		lines.push(`<script data-rh="true" type="application/ld+json">${jsonLdText(data)}</script>`);
	}
	lines.push(SEO_END);
	return lines.join('\n\t\t');
};

/** Replace the SEO block of a built index.html with this page's metadata. */
export const injectHead = (template: string, seo: SeoData): string => {
	const start = template.indexOf(SEO_START);
	const end = template.indexOf(SEO_END);
	if (start === -1 || end === -1) throw new Error('index.html is missing the SEO markers');
	return template.slice(0, start) + renderHead(seo) + template.slice(end + SEO_END.length);
};
