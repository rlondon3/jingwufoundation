/**
 * Production server for www.jingwupai.org (replaces Caddy).
 *
 * - Serves the built SPA from dist/, with long-lived caching for hashed assets.
 * - A missing file (anything with an extension) is a real 404, never index.html,
 *   so a stale asset hash cannot turn into a white screen.
 * - Every page request gets index.html with that route's title, description,
 *   canonical, Open Graph/Twitter tags and JSON-LD already in <head>, built from
 *   src/seo/ (the same code React Helmet uses after hydration).
 * - Unknown routes and missing posts/publications answer 404 with noindex.
 * - /robots.txt and /sitemap.xml are generated here.
 *
 * Built with `vite build --ssr server/index.ts --outDir dist-server`; no runtime
 * dependencies beyond Node itself.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { injectHead } from '../src/seo/head';
import {
	STATIC_ROUTES,
	blogPostSeo,
	courseSeo,
	isPublicCourse,
	isIndexableResource,
	isPrivatePath,
	noindexSeo,
	appSeo,
	pressArchiveSeo,
	curriculumSeo,
	notFoundSeo,
	shopResourceSeo,
	classDocumentSeo,
	mediaVideoSeo,
	type MediaVideoLike,
	type BlogPostLike,
	type CourseLike,
	type SeoData,
	type ShopResourceLike,
} from '../src/seo/routes';
import { PRESS_ARCHIVE_PATH } from '../src/content/pressArchive';
import { SITE_URL } from '../src/seo/site';
import { publicationIdFromParam, publicationPath } from '../src/seo/publications';
import { coursePath, findCourseByParam } from '../src/seo/courses';
import { CLASS_DOCUMENTS, classDocument, classDocumentPath } from '../src/utils/classDocuments';
import { mediaVideoIdFromParam, mediaVideoPath } from '../src/content/media';
import {
	articleBody,
	articlesBody,
	disciplesBody,
	type DiscipleBody,
	elearningBody,
	type ElearningOffer,
	type PlatformReviewBody,
	mediaBody,
	mediaVideoBody,
	type VideoBody,
	classesBody,
	courseBody,
	injectBody,
	publicationBody,
	publicationsBody,
	type ClassBody,
	classDocumentBody,
	type CourseBody,
	type FeedbackBody,
} from './body';

const PORT = Number(process.env.PORT) || 3000;
const DIST = resolve(process.env.DIST_DIR || 'dist');
// Written by scripts/prerender.mjs; kept out of dist/ so it isn't served
const PRERENDER_FILE = resolve(process.env.PRERENDER_FILE || 'dist-server/prerender.json');
const API_BASE = (
	process.env.API_BASE_URL ||
	import.meta.env.VITE_API_BASE_URL ||
	'https://api.jingwupai.org'
).replace(/\/+$/, '');

const MIME: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.mjs': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.map': 'application/json; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.gif': 'image/gif',
	'.webp': 'image/webp',
	'.avif': 'image/avif',
	'.ico': 'image/vnd.microsoft.icon',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2',
	'.txt': 'text/plain; charset=utf-8',
	'.xml': 'application/xml; charset=utf-8',
	'.pdf': 'application/pdf',
	'.mp4': 'video/mp4',
	'.webm': 'video/webm',
	'.mp3': 'audio/mpeg',
};
const COMPRESSIBLE = /^(text\/|application\/(json|xml|javascript)|image\/svg)/;

// ---------------------------------------------------------------------------
// API data, cached briefly so crawlers don't hammer the backend
// ---------------------------------------------------------------------------

class UpstreamError extends Error {}

const cache = new Map<string, { expires: number; value: unknown }>();
const OK_TTL = 5 * 60_000;
const MISS_TTL = 60_000;

/** GET JSON from the API. Resolves null on 404; throws UpstreamError otherwise. */
const apiGet = async <T>(path: string): Promise<T | null> => {
	const hit = cache.get(path);
	if (hit && hit.expires > Date.now()) return hit.value as T | null;

	let res: Response;
	try {
		res = await fetch(`${API_BASE}${path}`, {
			headers: { accept: 'application/json', 'user-agent': 'jingwupai-web-ssr' },
			signal: AbortSignal.timeout(4000),
		});
	} catch (err) {
		throw new UpstreamError(`GET ${path}: ${(err as Error).message}`);
	}
	if (res.status === 404) {
		cache.set(path, { expires: Date.now() + MISS_TTL, value: null });
		return null;
	}
	if (!res.ok) throw new UpstreamError(`GET ${path}: HTTP ${res.status}`);
	const value = (await res.json()) as T;
	cache.set(path, { expires: Date.now() + OK_TTL, value });
	return value;
};

interface BlogPostApi extends BlogPostLike {
	status?: string;
}
interface ResourceApi extends ShopResourceLike {
	updated_at?: string | null;
}

const listPosts = async () =>
	((await apiGet<BlogPostApi[]>('/blog/posts')) ?? []).filter((p) => !p.status || p.status === 'published');
const listResources = async () => (await apiGet<ResourceApi[]>('/resources')) ?? [];
interface CourseApi extends CourseLike {
	updated_at?: string | null;
	created_at?: string | null;
}
const listCourses = async () => ((await apiGet<CourseApi[]>('/courses')) ?? []).filter(isPublicCourse);
/** Published videos only: the API lists nothing else publicly */
const listVideos = async () => (await apiGet<MediaVideoLike[]>('/media/videos')) ?? [];

// ---------------------------------------------------------------------------
// Route -> metadata
// ---------------------------------------------------------------------------

interface Resolved {
	status: number;
	seo: SeoData;
	/** Permanent redirect to this path instead (e.g. a course's numbered address) */
	redirect?: string;
	/** Page content for the initial HTML, so crawlers can read it without JavaScript */
	body?: string;
}

// Build-time HTML (scripts/prerender.mjs): the pages whose text lives in the
// code, and the header/footer shell that API-built pages are placed in.
let prerendered: Record<string, string> = {};
const SHELL_SLOT = '<div id="ssr-slot"></div>';
const DISCIPLES_SSR_SLOT = '<div id="disciples-ssr"></div>';
const inShell = (content: string) =>
	prerendered.__shell ? prerendered.__shell.replace(SHELL_SLOT, () => content) : content;

/** Content for the listing pages. Optional: without it the page still serves. */
const listingBody = async (path: string): Promise<string | undefined> => {
	try {
		if (path === '/articles') return inShell(articlesBody(await listPosts()));
		if (path === '/elearning') {
			const [offer, reviews] = await Promise.all([
				apiGet<ElearningOffer>('/membership'),
				apiGet<{ reviews: PlatformReviewBody[] }>('/platform-reviews'),
			]);
			return inShell(elearningBody(offer, reviews?.reviews ?? []));
		}
		if (path === '/lineage' && prerendered[path]) {
			// The disciples come from the API (the app's LineageChart renders this slot until they load)
			const disciples = (await apiGet<DiscipleBody[]>('/disciples')) ?? [];
			return prerendered[path].replace(DISCIPLES_SSR_SLOT, () => disciplesBody(disciples));
		}
		if (path === '/media') return inShell(mediaBody((await apiGet<VideoBody[]>('/media/videos')) ?? []));
		if (path === '/publications')
			return inShell(publicationsBody((await listResources()).filter(isIndexableResource)));
		if (path === '/classes') {
			const [classes, courses] = await Promise.all([apiGet<ClassBody[]>('/classes'), listCourses()]);
			return inShell(
				classesBody(
					classes ?? [],
					courses.filter((c) => c.is_published),
					courses.filter((c) => !c.is_published)
				)
			);
		}
	} catch (err) {
		console.error(`body ${path}:`, (err as Error).message);
	}
	return prerendered[path];
};

const resolveRoute = async (path: string): Promise<Resolved> => {
	const fixed = STATIC_ROUTES[path];
	if (fixed) return { status: 200, seo: fixed, body: await listingBody(path) };

	if (path === '/app') return { status: 200, seo: appSeo() };
	if (path === PRESS_ARCHIVE_PATH) return { status: 200, seo: pressArchiveSeo() };
	if (path === '/curriculum') return { status: 200, seo: curriculumSeo() };
	if (/^\/curriculum\/[a-z0-9-]+$/.test(path)) return { status: 200, seo: noindexSeo('Curriculum | Jing Wu Pai') };
	// Opened with the disciples' code; never indexed
	if (path === '/disciples') return { status: 200, seo: noindexSeo('For disciples | Jing Wu Pai') };
	if (/^\/disciples\/syllabus\/[a-z0-9-]+$/.test(path)) return { status: 200, seo: noindexSeo('Syllabus | Jing Wu Pai') };
	if (isPrivatePath(path)) return { status: 200, seo: noindexSeo() };

	const blog = /^\/articles\/([^/]+)$/.exec(path);
	if (blog) {
		const post = await apiGet<BlogPostApi>(`/blog/post/${encodeURIComponent(blog[1])}`);
		if (!post || (post.status && post.status !== 'published')) {
			// An old address (title changed, slug fixed) moves to the current one
			const moved = post ? null : await apiGet<{ slug: string }>(`/blog/redirect/${encodeURIComponent(blog[1])}`);
			if (moved?.slug && moved.slug !== blog[1]) {
				return { status: 301, seo: notFoundSeo(), redirect: `/articles/${encodeURIComponent(moved.slug)}` };
			}
			return { status: 404, seo: notFoundSeo() };
		}
		return { status: 200, seo: blogPostSeo(post), body: inShell(articleBody(post)) };
	}

	const resource = /^\/publications\/([^/]+)$/.exec(path);
	const resourceId = resource && publicationIdFromParam(resource[1]);
	if (resourceId) {
		const r = await apiGet<ResourceApi>(`/resources/${resourceId}`);
		// The page shows "Resource not found" for anything not on sale; match it.
		if (!r || !isIndexableResource(r)) return { status: 404, seo: notFoundSeo() };
		return { status: 200, seo: shopResourceSeo(r), body: inShell(publicationBody(r)) };
	}

	const classDoc = /^\/classes\/(\d+)\/(syllabus|grading-rubric)$/.exec(path);
	const docDef = classDoc && classDocument(classDoc[2]);
	if (classDoc && docDef) {
		// The API hides unpublished classes; an empty document means no page
		const k = await apiGet<ClassBody>(`/classes/${classDoc[1]}`);
		if (!k || !k[docDef.column]) return { status: 404, seo: notFoundSeo() };
		return { status: 200, seo: classDocumentSeo(k, docDef), body: inShell(classDocumentBody(k, docDef)) };
	}

	const video = /^\/media\/([^/]+)$/.exec(path);
	const videoId = video && mediaVideoIdFromParam(video[1]);
	if (video) {
		const v = videoId ? (await listVideos()).find((x) => x.id === videoId) : undefined;
		if (!v) return { status: 404, seo: notFoundSeo() };
		// A renamed video's old wording moves to the current address
		if (mediaVideoPath(v) !== path) return { status: 301, seo: notFoundSeo(), redirect: mediaVideoPath(v) };
		return { status: 200, seo: mediaVideoSeo(v), body: inShell(mediaVideoBody(v)) };
	}

	// One course's reviews (opened from the rating on its card): not indexed
	const reviews = /^\/courses\/([^/]+)\/reviews$/.exec(path);
	if (reviews) {
		const c = findCourseByParam(await listCourses(), reviews[1]);
		if (!c || !c.is_published) return { status: 404, seo: notFoundSeo() };
		const own = `${coursePath(c)}/reviews`;
		if (own !== path) return { status: 301, seo: notFoundSeo(), redirect: own };
		return { status: 200, seo: noindexSeo(`Reviews: ${c.title} | Jing Wu Pai`) };
	}

	const course = /^\/courses\/([^/]+)$/.exec(path);
	if (course) {
		const c = findCourseByParam(await listCourses(), course[1]);
		if (!c) return { status: 404, seo: notFoundSeo() };
		if (coursePath(c) !== path) return { status: 301, seo: notFoundSeo(), redirect: coursePath(c) };
		// The detail adds the outline; lesson content is never public
		const [detail, feedback] = await Promise.all([
			apiGet<CourseBody>(`/courses/${c.id}`),
			apiGet<FeedbackBody>(`/courses/${c.id}/featured-feedback`).catch(() => null),
		]);
		return { status: 200, seo: courseSeo(c), body: inShell(courseBody(detail ?? c, feedback)) };
	}

	return { status: 404, seo: notFoundSeo() };
};

// ---------------------------------------------------------------------------
// robots.txt and sitemap.xml
// ---------------------------------------------------------------------------

const ROBOTS_TXT = `# ${SITE_URL}
User-agent: *
Allow: /
Disallow: /app/

Sitemap: ${SITE_URL}/sitemap.xml
`;

const xmlEscape = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const day = (iso?: string | null) => (iso ? new Date(iso).toISOString().slice(0, 10) : undefined);

const buildSitemap = async (): Promise<string> => {
	const [posts, resources, courses] = await Promise.all([listPosts(), listResources(), listCourses()]);
	const latestPost = posts
		.map((p) => p.updated_at || p.published_at || p.created_at)
		.sort()
		.pop();

	const entries: { loc: string; lastmod?: string }[] = Object.values(STATIC_ROUTES).map((seo) => ({
		loc: seo.canonical!,
		lastmod: seo.canonical === `${SITE_URL}/articles` ? day(latestPost) : undefined,
	}));
	for (const p of posts) {
		entries.push({ loc: blogPostSeo(p).canonical!, lastmod: day(p.updated_at || p.published_at || p.created_at) });
	}
	for (const r of resources.filter(isIndexableResource)) {
		entries.push({ loc: shopResourceSeo(r).canonical!, lastmod: day(r.updated_at || r.created_at) });
	}
	for (const c of courses) {
		entries.push({ loc: courseSeo(c).canonical!, lastmod: day(c.updated_at || c.created_at) });
	}
	for (const v of await listVideos().catch(() => [])) {
		entries.push({ loc: mediaVideoSeo(v).canonical!, lastmod: day(v.updated_at || v.published_at || v.created_at) });
	}
	// Syllabus and grading rubric pages of published classes
	const classes = (await apiGet<ClassBody[]>('/classes').catch(() => null)) ?? [];
	for (const k of classes) {
		for (const d of CLASS_DOCUMENTS.filter((x) => k[`has_${x.column}`])) {
			entries.push({ loc: `${SITE_URL}${classDocumentPath(k.id, d.kind)}` });
		}
	}

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
	.map(
		(e) =>
			`  <url><loc>${xmlEscape(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`
	)
	.join('\n')}
</urlset>
`;
};

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

const send = (
	req: IncomingMessage,
	res: ServerResponse,
	status: number,
	type: string,
	body: Buffer | string,
	headers: Record<string, string> = {}
) => {
	let buf = typeof body === 'string' ? Buffer.from(body) : body;
	const out: Record<string, string> = {
		'content-type': type,
		'x-content-type-options': 'nosniff',
		// Browser rules that can't break the site's own scripts: no plugins, no
		// <base> pointing elsewhere, and no framing by other sites (clickjacking).
		// Reset links carry a code, so other sites only ever see our origin.
		'content-security-policy': "object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
		'x-frame-options': 'SAMEORIGIN',
		'referrer-policy': 'strict-origin-when-cross-origin',
		vary: 'Accept-Encoding',
		...headers,
	};
	if (buf.length > 1024 && COMPRESSIBLE.test(type) && /\bgzip\b/.test(String(req.headers['accept-encoding']))) {
		buf = gzipSync(buf);
		out['content-encoding'] = 'gzip';
	}
	out['content-length'] = String(buf.length);
	res.writeHead(status, out);
	res.end(req.method === 'HEAD' ? undefined : buf);
};

const fileCache = new Map<string, Buffer>();
const readStatic = async (file: string): Promise<Buffer | null> => {
	const cached = fileCache.get(file);
	if (cached) return cached;
	try {
		if (!(await stat(file)).isFile()) return null;
		const data = await readFile(file);
		fileCache.set(file, data);
		return data;
	} catch {
		return null;
	}
};

let template = '';

const handle = async (req: IncomingMessage, res: ServerResponse) => {
	if (req.method !== 'GET' && req.method !== 'HEAD') {
		return send(req, res, 405, 'text/plain; charset=utf-8', 'Method Not Allowed', { allow: 'GET, HEAD' });
	}

	const reqUrl = new URL(req.url || '/', 'http://localhost');
	let path: string;
	try {
		path = decodeURIComponent(reqUrl.pathname);
	} catch {
		return send(req, res, 400, 'text/plain; charset=utf-8', 'Bad Request');
	}

	if (path === '/robots.txt') {
		return send(req, res, 200, MIME['.txt'], ROBOTS_TXT, { 'cache-control': 'public, max-age=3600' });
	}
	if (path === '/sitemap.xml') {
		try {
			return send(req, res, 200, MIME['.xml'], await buildSitemap(), { 'cache-control': 'public, max-age=3600' });
		} catch (err) {
			console.error('sitemap:', (err as Error).message);
			return send(req, res, 503, 'text/plain; charset=utf-8', 'Sitemap temporarily unavailable', { 'retry-after': '120' });
		}
	}

	// Static files. Anything with an extension is a file request: 404 if missing.
	const ext = extname(path).toLowerCase();
	if (ext && ext !== '.html') {
		const file = normalize(join(DIST, path));
		if (!file.startsWith(DIST + sep)) return send(req, res, 400, 'text/plain; charset=utf-8', 'Bad Request');
		const data = await readStatic(file);
		if (!data) return send(req, res, 404, 'text/plain; charset=utf-8', 'Not Found', { 'cache-control': 'no-store' });
		const immutable = path.startsWith('/assets/');
		return send(req, res, 200, MIME[ext] || 'application/octet-stream', data, {
			'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
		});
	}

	// Publications used to live under /shop and articles under /blog; keep old links working.
	const oldItem = /^\/shop\/resource\/(\d+)\/?$/.exec(path);
	// Books with a readable address: the numbered one redirects to it
	const numbered = /^\/publications\/(\d+)\/?$/.exec(path);
	const renamedTo =
		numbered && publicationPath(numbered[1]) !== `/publications/${numbered[1]}` ? publicationPath(numbered[1]) : null;
	const oldPost = /^\/blog\/([^/]+?)\/?$/.exec(path);
	const moved = /^\/shop\/?$/.test(path)
		? '/publications'
		: oldItem
			? publicationPath(oldItem[1])
			: renamedTo
				? renamedTo
				: /^\/training\/?$/.test(path)
					? '/classes'
				: /^\/courses\/?$/.test(path)
					? '/classes#online-courses'
					: /^\/blog\/?$/.test(path)
				? '/articles'
				: oldPost
					? `/articles/${encodeURIComponent(oldPost[1])}`
					: null;
	if (moved) {
		res.writeHead(301, { location: moved + reqUrl.search, 'cache-control': 'public, max-age=86400' });
		return res.end();
	}

	// "//other.site" or "/\other.site" would make the redirect below leave the
	// site (browsers read both as another host). Collapse leading slashes first.
	if (/^[/\\]{2,}/.test(path)) {
		res.writeHead(301, { location: encodeURI(path.replace(/^[/\\]+/, '/').replace(/\\/g, '/')) + reqUrl.search });
		return res.end();
	}

	// One URL per page: drop trailing slashes and /index.html.
	const clean = path.replace(/\/index\.html$/, '/').replace(/(.)\/+$/, '$1');
	if (clean !== path) {
		res.writeHead(301, { location: clean + reqUrl.search, 'cache-control': 'public, max-age=3600' });
		return res.end();
	}

	let resolved: Resolved;
	try {
		resolved = await resolveRoute(path);
	} catch (err) {
		// API unreachable: tell crawlers to come back later rather than index a
		// page with the wrong metadata. Browsers still get the working app shell.
		console.error('route metadata:', (err as Error).message);
		return send(req, res, 503, MIME['.html'], template, { 'cache-control': 'no-store', 'retry-after': '120' });
	}

	if (resolved.redirect) {
		res.writeHead(301, { location: resolved.redirect + reqUrl.search, 'cache-control': 'public, max-age=3600' });
		return res.end();
	}

	const headers: Record<string, string> = { 'cache-control': 'no-cache' };
	if (resolved.seo.robots === 'noindex') headers['x-robots-tag'] = 'noindex, nofollow';
	const head = injectHead(template, resolved.seo);
	return send(req, res, resolved.status, MIME['.html'], resolved.body ? injectBody(head, resolved.body) : head, headers);
};

const main = async () => {
	template = await readFile(join(DIST, 'index.html'), 'utf8');
	try {
		prerendered = JSON.parse(await readFile(PRERENDER_FILE, 'utf8'));
	} catch (err) {
		console.error('prerender.json not loaded; pages will have no initial content:', (err as Error).message);
	}
	injectHead(template, noindexSeo()); // fail fast if the SEO markers are missing

	const server = createServer((req, res) => {
		handle(req, res).catch((err) => {
			console.error('request failed:', err);
			if (!res.headersSent) send(req, res, 500, 'text/plain; charset=utf-8', 'Internal Server Error');
			else res.end();
		});
	});
	server.listen(PORT, () => console.log(`jingwupai web listening on :${PORT} (dist=${DIST}, api=${API_BASE})`));

	const shutdown = () => server.close(() => process.exit(0));
	process.on('SIGTERM', shutdown);
	process.on('SIGINT', shutdown);
};

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
