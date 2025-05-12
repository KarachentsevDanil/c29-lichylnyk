import { FastifyOtelInstrumentation } from "@fastify/otel";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg";
import { PinoInstrumentation } from "@opentelemetry/instrumentation-pino";
import { UndiciInstrumentation } from "@opentelemetry/instrumentation-undici";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor } from "@opentelemetry/sdk-logs";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { metricViews } from "./views";

// Експорт OTLP/HTTP; адресу колектора задає OTEL_EXPORTER_OTLP_ENDPOINT,
// ім'я сервісу — OTEL_SERVICE_NAME, решту атрибутів ресурсу — OTEL_RESOURCE_ATTRIBUTES.
export function startTelemetry(): NodeSDK {
  const sdk = new NodeSDK({
    resource: resourceFromAttributes({
      "service.version": process.env.SERVICE_VERSION ?? "dev",
    }),
    traceExporter: new OTLPTraceExporter(),
    metricReaders: [
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter(),
        exportIntervalMillis: Number(process.env.OTEL_METRIC_EXPORT_INTERVAL ?? 10_000),
      }),
    ],
    views: metricViews,
    logRecordProcessors: [new BatchLogRecordProcessor({ exporter: new OTLPLogExporter() })],
    instrumentations: [
      // Вихідні запити сервісів ідуть через fetch, їх веде UndiciInstrumentation.
      new HttpInstrumentation({
        ignoreIncomingRequestHook: (req) => req.url === "/health",
        disableOutgoingRequestInstrumentation: true,
      }),
      new UndiciInstrumentation(),
      new FastifyOtelInstrumentation({ registerOnInitialization: true, ignorePaths: "/health" }),
      new PgInstrumentation(),
      new PinoInstrumentation(),
    ],
  });
  sdk.start();

  // Сервіс на SIGTERM закриває сервер і пул; коли подій більше немає,
  // відправляємо те, що лишилось у буферах, і процес завершується.
  let flushed = false;
  process.on("beforeExit", () => {
    if (flushed) return;
    flushed = true;
    void sdk.shutdown();
  });
  return sdk;
}
