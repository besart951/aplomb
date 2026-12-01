# syntax=docker/dockerfile:1

# --- build: web app (static) + API (one bundled file) with the Vite+ toolchain ---
FROM ghcr.io/voidzero-dev/vite-plus:latest AS build
WORKDIR /app
COPY --chown=vp:vp package.json pnpm-lock.yaml pnpm-workspace.yaml .node-version ./
COPY --chown=vp:vp packages/core/package.json packages/core/
COPY --chown=vp:vp packages/client/package.json packages/client/
COPY --chown=vp:vp apps/web/package.json apps/web/
COPY --chown=vp:vp apps/server/package.json apps/server/
COPY --chown=vp:vp apps/desktop/package.json apps/desktop/
RUN vp install --frozen-lockfile --ignore-scripts
COPY --chown=vp:vp . .
RUN vp run @aplomb/web#build && vp run @aplomb/server#build
RUN cp "$(vp env which node | head -1)" /tmp/node

# --- runtime: Node.js + one JS file + static files, no shell, non-root ---
FROM gcr.io/distroless/cc-debian12:nonroot AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=8787 WEB_DIST=/app/web
COPY --from=build /tmp/node /usr/local/bin/node
COPY --from=build /app/apps/server/dist/main.mjs ./main.mjs
COPY --from=build /app/apps/web/build ./web
EXPOSE 8787
ENTRYPOINT ["/usr/local/bin/node", "main.mjs"]
