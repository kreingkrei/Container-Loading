# ── Stage 1: Build ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

# Generate Prisma client (does not need a live DB)
COPY prisma ./prisma
RUN npx prisma generate

# Compile TypeScript
COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build

# ── Stage 2: Production deps ────────────────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# ── Stage 3: Runtime ────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Production node_modules
COPY --from=deps /app/node_modules ./node_modules

# Prisma generated client (platform-specific binaries from the builder)
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma/client ./node_modules/@prisma/client

# Prisma CLI (needed for migrate deploy in entrypoint)
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder /app/node_modules/.bin/prisma ./node_modules/.bin/prisma

# Compiled application
COPY --from=builder /app/dist ./dist

# Prisma schema + migration files (required by migrate deploy)
COPY prisma ./prisma

# package.json (Prisma reads prisma.schema path from it)
COPY package.json ./

# Entrypoint
COPY entrypoint.sh ./
RUN chmod +x entrypoint.sh && chown -R appuser:appgroup /app

USER appuser
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3001/api/v1/health || exit 1

ENTRYPOINT ["./entrypoint.sh"]
