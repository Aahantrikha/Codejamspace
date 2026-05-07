# Backend Dockerfile for GCP Cloud Run
# Multi-stage build for better reliability

# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including dev dependencies for build)
RUN npm install

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Stage 2: Production
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev

# Copy built files from builder stage
COPY --from=builder /app/dist ./dist

# Copy production environment file if it exists
COPY .env.production* ./

# Expose port (Cloud Run uses PORT env var)
EXPOSE 8080

# Start server
CMD ["node", "dist/server.js"]
