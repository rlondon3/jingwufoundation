# Build the Vite app, then serve only dist/ with Caddy.
# Railway uses this instead of Nixpacks, whose Caddy setup sometimes served
# the un-built repo root (src/main.tsx as text/plain -> white screen).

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

# Fail the deploy rather than ship an un-built index.html
RUN grep -q 'src="/assets/' dist/index.html

FROM caddy:2-alpine
WORKDIR /app
COPY Caddyfile ./Caddyfile
COPY --from=build /app/dist ./dist
CMD ["caddy", "run", "--config", "/app/Caddyfile", "--adapter", "caddyfile"]
