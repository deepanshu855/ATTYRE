FROM node:24-alpine AS frontend_builder
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
ARG SITE_ORIGIN
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY backend/src/ ./src/
COPY backend/server.js ./
COPY --from=frontend_builder /app/frontend/dist/ /app/frontend/dist/
USER node
EXPOSE 3000
CMD ["node", "server.js"]
