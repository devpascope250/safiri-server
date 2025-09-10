FROM node:22-alpine

WORKDIR /app

# Install system dependencies
RUN apk add --no-cache \
    openssl \
    python3 \
    make \
    g++

# Copy package files
COPY package*.json ./
COPY ./prisma/ ./prisma/

# Install dependencies
RUN npm install

# Install Prisma CLI and generate client
RUN npm install -g prisma
RUN npx prisma generate

# Copy source code and scripts
COPY . .
COPY scripts/ ./scripts/
RUN chmod +x ./scripts/init-db.sh ./scripts/entrypoint.sh

# Build TypeScript
RUN npm run build

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:5000/health || exit 1

EXPOSE 5000

# Use the init script and then start the app
CMD ["./scripts/entrypoint.sh"]
