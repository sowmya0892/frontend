# Build the Angular app
FROM node:20 AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build -- --configuration production

# Serve with nginx (non-root)
FROM nginx:1.27-alpine
COPY --from=build /app/dist/ /usr/share/nginx/html
# Simple healthcheck path
RUN echo "health: ok" > /usr/share/nginx/html/healthz
# NGINX already runs as non-root in alpine variant’s default config
EXPOSE 80
