/**
 * Writes dist-server/prerender.json: build-time HTML for the public pages whose text
 * lives in the code, plus the header/footer shell (see src/prerender.tsx).
 * Runs after `vite build --ssr src/prerender.tsx --outDir dist-prerender`.
 */
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// The pages read saved login state while rendering; there is none at build time
const store = new Map();
globalThis.localStorage = {
	getItem: (k) => store.get(k) ?? null,
	setItem: (k, v) => store.set(k, String(v)),
	removeItem: (k) => store.delete(k),
	clear: () => store.clear(),
};

const { render, PRERENDERED_ROUTES, SHELL_SLOT } = await import(
	pathToFileURL(resolve('dist-prerender/prerender.js')).href
);

const pages = {};
for (const route of PRERENDERED_ROUTES) pages[route] = render(route);
pages.__shell = render('/__shell');
if (!pages.__shell.includes(SHELL_SLOT))
	throw new Error('prerender: shell slot missing');

await writeFile('dist-server/prerender.json', JSON.stringify(pages));
console.log(
	`prerender: ${Object.keys(pages).length} pages -> dist-server/prerender.json`,
);
