# Multi-stage Dockerfile for UrumSima Lead Intelligence Platform

FROM node:22-bookworm-slim AS base
WORKDIR /app

# Install system dependencies required by Prisma and SSL certificates
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS deps
WORKDIR /app

COPY package.json package-lock.json* ./
COPY prisma ./prisma/

# Install all dependencies and generate Prisma client
RUN npm ci
RUN npx prisma generate

FROM deps AS builder
WORKDIR /app

COPY . .

# Set dummy DATABASE_URL for Next.js build time
ENV DATABASE_URL="postgresql://postgres:postgres@postgres:5432/urumsima_leads"
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

# Copy node modules and generated prisma client
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json ./package.json
COPY --from=deps /app/prisma ./prisma

# Copy built application and project files
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/src ./src
COPY --from=builder /app/workers ./workers
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/tailwind.config.ts ./tailwind.config.ts
COPY --from=builder /app/postcss.config.js ./postcss.config.js

RUN mkdir -p /app/public /app/storage /app/storage/whatsapp-session

EXPOSE 3000

CMD ["npm", "run", "start"]

