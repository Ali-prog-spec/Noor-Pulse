# API server image (the web app is a static Vite build served by any static host, or by Vercel).
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile && pnpm --filter @workspace/api-server run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /app/artifacts/api-server/dist ./dist
EXPOSE 8080
HEALTHCHECK CMD wget -qO- http://localhost:8080/api/healthz || exit 1
CMD ["node", "--enable-source-maps", "dist/index.mjs"]
