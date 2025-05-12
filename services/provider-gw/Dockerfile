# Збирається з кореня репозиторію: docker build -f services/provider-gw/Dockerfile .
FROM node:22-slim
WORKDIR /app
COPY . .
RUN npm ci --no-audit --no-fund \
  && npm run build -w @lichylnyk/telemetry -w @lichylnyk/provider-gw

ARG SERVICE_VERSION=dev
ENV NODE_ENV=production \
    OTEL_SERVICE_NAME=provider-gw \
    SERVICE_VERSION=${SERVICE_VERSION} \
    PORT=3102
WORKDIR /app/services/provider-gw
EXPOSE 3102
HEALTHCHECK --interval=5s --timeout=2s --retries=6 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3102/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["sh", "-c", "node dist/migrate.js && exec node --require @lichylnyk/telemetry/register dist/server.js"]
