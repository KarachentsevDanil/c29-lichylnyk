import Fastify, { LogController, type FastifyInstance } from "fastify";
import { events } from "./log";
import { renderPdf } from "./pdf";
import type { ReceiptsRepo } from "./receipts-repo";
import { receiptLines, receiptNumber, TEMPLATE } from "./template";

export interface AppDeps {
  receipts: ReceiptsRepo;
}

const FILE = /^(p_\d+)\.pdf$/;

export function buildApp({ receipts }: AppDeps, { logger = true } = {}): FastifyInstance {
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

  app.get<{ Params: { file: string } }>("/receipts/:file", async (req, reply) => {
    const match = FILE.exec(req.params.file);
    if (!match) return reply.code(404).send({ error: "not_found" });

    const receipt = await receipts.issue(match[1]);
    const pdf = renderPdf(receiptLines(receipt));
    events.info({ payment_id: receipt.paymentId, template: TEMPLATE }, "receipt rendered");
    return reply
      .type("application/pdf")
      .header("content-disposition", `inline; filename="${receiptNumber(receipt)}.pdf"`)
      .send(pdf);
  });

  return app;
}
