# Build the Vite app and its small Node server, then run only the built output.
# The server (server/index.ts) replaces Caddy: it serves dist/, puts each
# route's SEO metadata into the initial HTML, answers real 404s for missing
# assets, and generates robots.txt and sitemap.xml.

FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .

# Railway only passes service variables to the build when declared here
ARG VITE_API_BASE_URL
ARG VITE_CLOUDINARY_CLOUD_NAME
ARG VITE_CLOUDINARY_UPLOAD_PRESET
RUN pnpm run build

# Fail the deploy rather than ship an un-built index.html or one without SEO
RUN grep -q 'src="/assets/' dist/index.html \
 && grep -q '<!--seo:start-->' dist/index.html \
 && test -f dist-server/index.js \
 && test -s dist-server/prerender.json

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-server ./dist-server
# dist-server/index.js is an ES module and needs no node_modules
RUN echo '{"type":"module"}' > package.json
USER node
CMD ["node", "dist-server/index.js"]
