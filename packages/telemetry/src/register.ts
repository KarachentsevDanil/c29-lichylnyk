// Підключається до процесу сервісу через `node --require @lichylnyk/telemetry/register`,
// до завантаження fastify, pg і pino, щоб інструментації встигли їх обгорнути.
import { startTelemetry } from "./sdk";

startTelemetry();
