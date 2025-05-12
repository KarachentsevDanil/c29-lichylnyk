# Збирається з кореня репозиторію: docker build -f services/payments/Dockerfile .
FROM node:22-slim
WORKDIR /app
COPY . .
RUN npm ci --no-audit --no-fund \
  && npm run build -w @lichylnyk/telemetry -w @lichylnyk/payments

ARG SERVICE_VERSION=dev
ENV NODE_ENV=production \
    OTEL_SERVICE_NAME=payments \
    SERVICE_VERSION=${SERVICE_VERSION} \
    PORT=3101
WORKDIR /app/services/payments
EXPOSE 3101
HEALTHCHECK --interval=5s --timeout=2s --retries=6 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3101/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["sh", "-c", "node dist/migrate.js && exec node --require @lichylnyk/telemetry/register dist/server.js"]
