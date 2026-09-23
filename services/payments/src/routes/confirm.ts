import type { FastifyInstance } from "fastify";
import type { BillsRepo } from "../bills";
import { events } from "../log";
import { toKop } from "../money";
import type { ProviderGwClient } from "../provider-gw-client";

export interface ConfirmDeps {
  bills: BillsRepo;
  providerGw: ProviderGwClient;
}

interface ConfirmBody {
  bill_id: string;
  amount?: number;
  idempotency_key: string;
  account: string;
  customer_phone: string;
  customer_email: string;
  address: string;
  comment?: string;
}

const schema = {
  body: {
    type: "object",
    required: ["bill_id", "idempotency_key", "account", "customer_phone", "customer_email", "address"],
    properties: {
      bill_id: { type: "string", minLength: 1 },
      amount: { type: "number", exclusiveMinimum: 0 },
      idempotency_key: { type: "string", minLength: 1 },
      account: { type: "string" },
      customer_phone: { type: "string" },
      customer_email: { type: "string" },
      address: { type: "string" },
      comment: { type: "string", maxLength: 500 },
    },
  },
} as const;

export function confirmRoute(app: FastifyInstance, { bills, providerGw }: ConfirmDeps): void {
  app.post<{ Body: ConfirmBody }>("/payments/confirm", { schema }, async (req, reply) => {
    const body = req.body;
    const customer = {
      account: body.account,
      customer_phone: body.customer_phone,
      customer_email: body.customer_email,
      address: body.address,
      comment: body.comment ?? "",
    };

    const bill = await bills.find(body.bill_id);
    if (!bill) return reply.code(404).send({ error: "bill_not_found" });

    // Часткова оплата: amount менший за суму рахунку.
    const amountKop = body.amount === undefined ? bill.amountKop : toKop(body.amount);
    if (amountKop < 1 || amountKop > bill.amountKop) {
      return reply.code(400).send({ error: "invalid_amount" });
    }

    let res;
    try {
      res = await providerGw.charge({
        bill_id: bill.id,
        amount_kop: amountKop,
        idempotency_key: body.idempotency_key,
        account: customer.account,
        customer_phone: customer.customer_phone,
        address: customer.address,
        comment: customer.comment,
      });
    } catch {
      events.warn({ payment_id: null, status: "error", ...customer }, "payment failed");
      return reply.code(503).send({ error: "provider_unavailable" });
    }

    if (res.status !== "succeeded") {
      events.info({ payment_id: res.payment_id, status: res.status, ...customer }, "payment failed");
      return reply.code(402).send(res);
    }
    events.info({ payment_id: res.payment_id, status: res.status, ...customer }, "payment confirmed");
    return res;
  });
}
