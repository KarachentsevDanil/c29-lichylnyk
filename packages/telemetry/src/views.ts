import { AggregationType, type ViewOptions } from "@opentelemetry/sdk-metrics";

// Межі бакетів тривалості вхідного HTTP-запиту, у секундах. Оплата чекає
// постачальника ~1.3 с, тому між 1 і 3 с межі частіші, ніж за замовчуванням
// (там лише 1 і 2.5): інакше p95 і частку запитів, довших за 2 с, не порахувати.
export const httpServerDurationBoundaries = [
  0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 5, 7.5, 10,
];

export const metricViews: ViewOptions[] = [
  // Метрики пулу з'єднань (db.client.connection.*) не експортуємо.
  { instrumentName: "db.client.connection.*", aggregation: { type: AggregationType.DROP } },
  {
    instrumentName: "http.server.request.duration",
    aggregation: {
      type: AggregationType.EXPLICIT_BUCKET_HISTOGRAM,
      options: { boundaries: httpServerDurationBoundaries },
    },
  },
];
