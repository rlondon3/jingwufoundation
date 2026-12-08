import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { injectHead } from './src/seo/head'
import { STATIC_ROUTES } from './src/seo/routes'

// Fill index.html's SEO block with the homepage metadata from src/seo/. The
// production server (server/index.ts) swaps it per route; this default covers
// `vite dev` and any request the server cannot resolve.
const seoHead = (): Plugin => ({
  name: 'jingwu-seo-head',
  transformIndexHtml: (html) => injectHead(html, STATIC_ROUTES['/']),
})

// https://vitejs.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), seoHead()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  // The server build (server/index.ts) serves dist/; it needs no public/ copy
  build: { copyPublicDir: !isSsrBuild },
  // Server-side builds bundle their dependencies: dist-server runs without
  // node_modules, and the prerender build avoids CommonJS interop issues
  ssr: { noExternal: true },
}))
