# Stage 1: Build the React app
FROM node:18-alpine AS build

WORKDIR /app

# Accept build-time API URL (passed from docker-compose or docker build --build-arg)
ARG REACT_APP_API_URL=http://localhost:4000
ENV REACT_APP_API_URL=$REACT_APP_API_URL

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve with nginx
FROM nginx:alpine

# Copy built app to nginx html directory
COPY --from=build /app/build /usr/share/nginx/html

# Optional: custom nginx config for React Router (handles client-side routing)
RUN echo 'server { \
  listen 80; \
  root /usr/share/nginx/html;