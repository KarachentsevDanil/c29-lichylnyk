import Fastify, { type FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ProviderError, svitloenerhoClient } from "../src/provider-client";

const payment = { id: 500123, billId: "b_000042", amountKop: 45_000, idempotencyKey: "k-1" };

describe("svitloenerhoClient", () => {
  let provider: FastifyInstance;
  let baseUrl: string;
  const received: unknown[] = [];
  let reply: { code: number; body: unknown; delayMs: number } = { code: 200, body: {}, delayMs: 0 };

  beforeAll(async () => {
    provider = Fastify();
    provider.post("/v2/charge", async (req, res) => {
      received.push(req.body);
      await new Promise((r) => setTimeout(r, reply.delayMs));
      return res.code(reply.code).send(reply.body);
    });
    baseUrl = await provider.listen({ host: "127.0.0.1", port: 0 });
  });

  afterAll(() => provider.close());

  it("надсилає платіж і повертає статус постачальника з часом відповіді", async () => {
    reply = { code: 200, body: { status: "succeeded" }, delayMs: 10 };
    const res = await svitloenerhoClient(baseUrl).charge(payment);
    expect(res).toMatchObject({ paymentId: 500123, status: "succeeded" });
    expect(res.providerMs).toBeGreaterThanOrEqual(5);
    expect(received.at(-1)).toEqual({ payment_id: "p_500123", bill_id: "b_000042", amount_kop: 45_000 });
  });

  it("передає відмову постачальника як declined", async () => {
    reply = { code: 200, body: { status: "declined" }, delayMs: 0 };
    const res = await svitloenerhoClient(baseUrl).charge(payment);
    expect(res.status).toBe("declined");
  });

  it("на 5xx кидає ProviderError з id платежу", async () => {
    reply = { code: 503, body: { error: "busy" }, delayMs: 0 };
    const err = await svitloenerhoClient(baseUrl).charge(payment).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ProviderError);
    expect((err as ProviderError).paymentId).toBe(500123);
  });

  it("на таймаут кидає ProviderError", async () => {
    reply = { code: 200, body: { status: "succeeded" }, delayMs: 300 };
    await expect(svitloenerhoClient(baseUrl, 50).charge(payment)).rejects.toBeInstanceOf(ProviderError);
  });
});
