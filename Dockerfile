# bleak-web container image.
#
# Build: docker build -t bleak-web .
# Run:   docker compose up -d        (serves the SPA on host port 3000)
#
# Multi-stage build:
#   1. node:22-alpine — installs the npm workspace and builds the SvelteKit
#      SPA (adapter-static output in apps/web/build).
#   2. node:22-alpine (runtime) — a dependency-free Node static server
#      (deploy/server.mjs) serves the SPA on port 3000 with the SPA
#      fallback for every route. TLS and /api routing live on the host's
#      nginx (https -> http:3000 for the site, https -> http:8989 for the API).

FROM node:22-alpine AS build
WORKDIR /app

# svelte-check/vite need more than Node's default heap (Node sizes it by
# detected RAM — on small VPSes ~500 MB, which OOMs: exit 134).
ENV NODE_OPTIONS="--max-old-space-size=2048"

# Install the exact workspace graph first (cacheable layer). Whole
# workspace directories are copied so the image matches whatever the
# workspaces currently are (e.g. apps/helper disappears with tz14 —
# nothing in this file hardcodes it).
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/ packages/
COPY apps/ apps/
RUN npm ci

# npm silently skips an optional platform package when its single tarball
# fetch fails (no retry, npm/cli#4828 family) — the install layer still
# "succeeds", BuildKit caches it, and every later build then dies at
# [lightningcss minify] / rolldown with "Cannot find module
# '*.linux-x64-musl.node'". Gate this layer on the native bindings actually
# LOADING; if one is missing, install it directly (version pinned to the
# parent package's own version) and re-verify. A cached layer is therefore
# always a healthy install.
RUN node -e "const {MUSL,familySync}=require('detect-libc');let p=[process.platform,process.arch];if(process.platform==='linux')p.push(familySync()===MUSL?'musl':'gnu');require('./node_modules/lightningcss/node/index.js');require('@rolldown/binding-'+p.join('-'));console.log('native bindings OK ('+p.join('-')+')')" \
 || ( echo ">> npm skipped an optional platform package; installing it directly" \
   && S="$(node -e "const {MUSL,familySync}=require('detect-libc');let p=[process.platform,process.arch];if(process.platform==='linux')p.push(familySync()===MUSL?'musl':'gnu');console.log(p.join('-'))")" \
   && npm install --no-save --no-audit --no-fund \
        "lightningcss-$S@$(node -p "require('./node_modules/lightningcss/package.json').version")" \
        "@rolldown/binding-$S@$(node -p "require('./node_modules/rolldown/package.json').version")" \
   && node -e "require('./node_modules/lightningcss/node/index.js')" \
   && node -e "const {MUSL,familySync}=require('detect-libc');let p=[process.platform,process.arch];if(process.platform==='linux')p.push(familySync()===MUSL?'musl':'gnu');require('@rolldown/binding-'+p.join('-'))" \
   && echo ">> native bindings healed" )

# Root build script: typechecks and builds every workspace
# (@bleak/api-client, @bleak/web, and any other current workspace).
RUN npm run build

FROM node:22-alpine
WORKDIR /srv

COPY deploy/server.mjs ./server.mjs
COPY --from=build /app/apps/web/build ./public

ENV PORT=3000 \
    NODE_ENV=production
EXPOSE 3000

CMD ["node", "server.mjs"]
