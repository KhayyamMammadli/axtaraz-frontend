# Next.js production image (standalone output). Build context: project root, sources in ./source
FROM node:22-alpine AS deps
WORKDIR /app
COPY source/package.json source/package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# "Nömrəni göstər": the salt of api.axtar.az (its CONTACT_REVEAL_SALT) goes into the obfuscated client (npm prebuild)
ARG CONTACT_REVEAL_SALT
COPY --from=deps /app/node_modules ./node_modules
COPY source/ ./
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
# Several Next processes on one port (WEB_CONCURRENCY, set in docker-compose.yml): see Docker/node/cluster.js
COPY --chown=node:node Docker/node/cluster.js ./cluster.js
USER node
EXPOSE 3000
CMD ["node", "cluster.js"]
