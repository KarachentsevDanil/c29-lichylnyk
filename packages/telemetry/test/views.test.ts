import {
  AggregationTemporality,
  DataPointType,
  InMemoryMetricExporter,
  MeterProvider,
  PeriodicExportingMetricReader,
  type MetricData,
} from "@opentelemetry/sdk-metrics";
import { describe, expect, it } from "vitest";
import { metricViews } from "../src/views";

async function exported(record: (provider: MeterProvider) => void): Promise<MetricData[]> {
  const exporter = new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE);
  const reader = new PeriodicExportingMetricReader({ exporter, exportIntervalMillis: 60_000 });
  const provider = new MeterProvider({ views: metricViews, readers: [reader] });
  record(provider);
  await reader.forceFlush();
  const metrics = exporter.getMetrics().flatMap((rm) => rm.scopeMetrics.flatMap((sm) => sm.metrics));
  await provider.shutdown();
  return metrics;
}

async function exportedNames(record: (provider: MeterProvider) => void): Promise<string[]> {
  return (await exported(record)).map((m) => m.descriptor.name);
}

describe("metricViews", () => {
  it("не експортує метрики пулу з'єднань", async () => {
    const names = await exportedNames((provider) => {
      const meter = provider.getMeter("@opentelemetry/instrumentation-pg");
      meter.createUpDownCounter("db.client.connection.count").add(1);
      meter.createUpDownCounter("db.client.connection.pending_requests").add(1);
    });
    expect(names).toEqual([]);
  });

  it("лишає HTTP-метрики й тривалість запитів до БД", async () => {
    const names = await exportedNames((provider) => {
      provider.getMeter("http").createHistogram("http.server.request.duration").record(0.1);
      provider.getMeter("pg").createHistogram("db.client.operation.duration").record(0.01);
    });
    expect(names.sort()).toEqual(["db.client.operation.duration", "http.server.request.duration"]);
  });

  it("рахує запити до 2 с і довші за 2 с у різних бакетах", async () => {
    const [metric] = await exported((provider) => {
      const duration = provider.getMeter("http").createHistogram("http.server.request.duration", { unit: "s" });
      duration.record(1.9);
      duration.record(2.1);
    });
    if (metric?.dataPointType !== DataPointType.HISTOGRAM) throw new Error("немає гістограми");
    const { boundaries, counts } = metric.dataPoints[0].value.buckets;
    const upTo2 = boundaries.indexOf(2);
    expect(upTo2).toBeGreaterThan(-1);
    expect(counts[upTo2]).toBe(1);
    expect(counts[upTo2 + 1]).toBe(1);
  });
});
