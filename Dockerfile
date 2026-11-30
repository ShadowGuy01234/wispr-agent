FROM node:20-alpine AS builder
WORKDIR /app

COPY client/package*.json ./client/
COPY server/package*.json ./server/
RUN npm ci --prefix client && npm ci --prefix server

COPY shared ./shared
COPY client ./client
COPY server ./server

RUN npm run build --prefix client
RUN npm run build --prefix server

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY server/package*.json ./server/
RUN npm ci --omit=dev --prefix server

COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

EXPOSE 3000
CMD ["node", "server/dist/server/index.js"]
