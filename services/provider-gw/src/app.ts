import Fastify, { LogController, type FastifyInstance } from "fastify";
import { charge, type ChargeDeps, type ChargeResult } from "./charge";
import { events } from "./log";
import { runWithPoolWait, type PoolWait } from "./pool-wait";
import { PROVIDER, ProviderError } from "./provider-client";
import { formatPaymentId } from "./repo";

interface ChargeBody {
  bill_id: string;
  amount_kop: number;
  idempotency_key: string;
  account: string;
  customer_phone: string;
  address: string;
  comment?: string;
}

const chargeSchema = {
  body: {
    type: "object",
    required: ["bill_id", "amount_kop", "idempotency_key", "account", "customer_phone", "address"],
    properties: {
      bill_id: { type: "string", minLength: 1 },
      amount_kop: { type: "integer", minimum: 1 },
      idempotency_key: { type: "string", minLength: 1 },
      account: { type: "string" },
      customer_phone: { type: "string" },
      address: { type: "string" },
      comment: { type: "string" },
    },
  },
} as const;

type Outcome = "ok" | "pool_timeout" | "provider_error" | "error";

function isPoolTimeout(err: unknown): boolean {
  for (let e: unknown = err; e instanceof Error; e = e.cause) {
    if (e.message.includes("timeout exceeded when trying to connect")) return true;
  }
  return false;
}

export function buildApp(deps: ChargeDeps, { logger = true } = {}): FastifyInstance {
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

  app.post<{ Body: ChargeBody }>("/charge", { schema: chargeSchema }, async (req, reply) => {
    const body = req.body;
    const poolWait: PoolWait = { ms: 0 };
    let outcome: Outcome = "error";
    let result: ChargeResult | undefined;
    let failed: ProviderError | undefined;
    try {
      result = await runWithPoolWait(poolWait, () =>
        charge(
          { billId: body.bill_id, amountKop: body.amount_kop, idempotencyKey: body.idempotency_key },
          deps,
        ),
      );
      outcome = "ok";
      return { payment_id: formatPaymentId(result.paymentId), status: result.status };
    } catch (err) {
      if (isPoolTimeout(err)) {
        outcome = "pool_timeout";
        return reply.code(500).send({ error: "pool_timeout" });
      }
      if (err instanceof ProviderError) {
        outcome = "provider_error";
        failed = err;
        return reply.code(502).send({ error: "provider_error" });
      }
      throw err;
    } finally {
      const paymentId = result?.paymentId ?? failed?.paymentId;
      events.info(
        {
          outcome,
          provider: PROVIDER,
          pool_wait_ms: Math.round(poolWait.ms),
          provider_ms: result?.providerMs ?? failed?.providerMs ?? null,
          payment_id: paymentId === undefined ? null : formatPaymentId(paymentId),
          account: body.account,
          customer_phone: body.customer_phone,
          address: body.address,
          comment: body.comment ?? "",
        },
        "charge",
      );
    }
  });

  return app;
}
