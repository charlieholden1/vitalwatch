FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files first (layer cache optimization)
COPY package*.json ./

# Install production dependencies only
RUN npm ci --only=production

# Copy source code
COPY . .

# Expose backend port
EXPOSE 4000

# Start the server
CMD ["node", "src/server.js"]
