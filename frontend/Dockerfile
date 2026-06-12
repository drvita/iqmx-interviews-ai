# --- Base Stage (Stable Node 20) ---
FROM node:20-alpine AS base
WORKDIR /app
# libc6-compat is required for some dependencies in alpine environments
RUN apk add --no-cache libc6-compat

# --- Dependencies Stage ---
# Installs node modules based on package-lock.json
FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci

# --- Build Stage ---
# Compiles the Next.js application in production mode
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Disable Next.js telemetry to improve build performance
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# --- Production Runner Stage ---
# Produces a clean production image running the custom server
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Install production dependencies only (including full next and proxy modules)
COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Copy build output, static assets, and custom server
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/server.js ./server.js

# Set up proper directory permissions
RUN chown -R nextjs:nodejs /app

USER nextjs
EXPOSE 3000
ENV PORT=3000

# Start the custom Next.js server
CMD ["node", "server.js"]
