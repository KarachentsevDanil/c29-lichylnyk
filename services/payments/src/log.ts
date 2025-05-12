import { Writable } from "node:stream";
import pino from "pino";

// Події з полями клієнта пишемо лише в OpenTelemetry (OTLP → колектор).
// У stdout їх немає: там тільки старт сервісу й помилки Fastify.
const discard = new Writable({ write: (_chunk, _encoding, done) => done() });

export const events = pino({ base: undefined }, discard);
