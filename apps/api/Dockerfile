# Multi-stage Dockerfile for Smart Perishable Inventory Engine API
FROM node:20-alpine AS builder
RUN apk add --no-cache openssl

WORKDIR /app

# Copy dependency definitions
COPY package*.json tsconfig.json ./

# Install all dependencies including devDependencies for build
RUN npm install

# Copy source code and Prisma schema (if exists)
COPY src ./src
COPY prisma ./prisma/

# Generate Prisma client if schema exists and compile TypeScript
RUN if [ -f "./prisma/schema.prisma" ]; then npx prisma generate; fi && npm run build

# Stage 2: Production runner
FROM node:20-alpine AS runner
RUN apk add --no-cache openssl

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

# Install production dependencies only
COPY package*.json ./
RUN npm install --omit=dev

# Copy compiled files and prisma schema from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma/
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

EXPOSE 4000

# Script to run migrations if schema exists, then start server
CMD ["sh", "-c", "if [ -f \"./prisma/schema.prisma\" ]; then npx prisma migrate deploy; fi && node dist/index.js"]
