import Fastify, { LogController, type FastifyInstance } from "fastify";
import { confirmRoute, type ConfirmDeps } from "./routes/confirm";

export function buildApp(deps: ConfirmDeps, { logger = true } = {}): FastifyInstance {
  // У stdout — старт і помилки, без рядків на кожен запит.
  // Під час зупинки дообробляємо запити, що вже прийшли: перемикання версій без 5xx.
  const app = Fastify({
    logger,
    logController: new LogController({ disableRequestLogging: true }),
    return503OnClosing: false,
  });
  app.addHook("onError", async (req, _reply, err) => {
    req.log.error({ err }, "request failed");
  });

  app.get("/health", async () => ({ ok: true }));
  confirmRoute(app, deps);
  return app;
}
