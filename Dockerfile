# syntax=docker/dockerfile:1.7

FROM oven/bun:1.5.0-alpine@sha256:7e147893b5d516a55e86dddb9e2613c9ff255533f43d88ae870f5fc86e897645 AS builder

WORKDIR /app

COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

COPY README.md RELEASE_NOTES.md index.html site.ts theme.ts releaseNotes.ts tsconfig.json tsconfig.build.json typedoc.json ./
COPY vite.config.lib.ts vite.config.site.ts ./
COPY scripts/build-types.ts ./scripts/
COPY docs ./docs
COPY example ./example
COPY public ./public
COPY src ./src
COPY types ./types

RUN bun run build

FROM nginx/nginx-unprivileged:1.31.9-alpine-slim@sha256:75e85a09b0f25bd46d49a9fd85589ffa70b0459c8ed5ee0dc6596fd642e1f829 AS runtime

LABEL org.opencontainers.image.title="PumpRoom SDK" \
      org.opencontainers.image.description="Browser SDK and integration documentation for PumpRoom" \
      org.opencontainers.image.source="https://github.com/Inzhenerka/PumpRoom-SDK"

COPY --chown=101:101 nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --chown=101:101 nginx/app.conf.template /etc/nginx/pumproom/sdk/app.conf.template
COPY --chown=101:101 --chmod=755 scripts/generate-nginx-config.sh /docker-entrypoint.d/40-generate-nginx-config.sh
COPY --chown=101:101 --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8012

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O - http://127.0.0.1:8012/healthz >/dev/null || exit 1
