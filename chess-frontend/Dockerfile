# =========================
# Stage 1: Build React app
# =========================
FROM node:26-bookworm-slim AS build

WORKDIR /app

# Copy dependency manifests first
COPY package.json package-lock.json ./

# Install exact dependencies from package-lock.json
RUN npm ci

# Copy application source
COPY . .

# Type-check and build production assets
RUN npm run build


# =========================
# Stage 2: Serve with Nginx
# =========================
FROM nginx/nginx-unprivileged:stable-alpine AS runtime

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy production assets from build stage
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080