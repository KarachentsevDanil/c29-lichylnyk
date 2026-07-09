import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app";
import { events } from "../src/log";
import { ProviderError, type ProviderClient } from "../src/provider-client";
import type { PaymentsRepo } from "../src/repo";

const body = {
  bill_id: "b_000042",
  amount_kop: 45_000,
  idempotency_key: "k-1",
  account: "4400123987",
  customer_phone: "+380500000011",
  address: "вул. Зразкова, 5, кв. 31",
  comment: "",
};

function repo(insert: PaymentsRepo["insertPayment"] = async (p) => ({ ...p, id: 500001 })): PaymentsRepo {
  const r: PaymentsRepo = {
    insertPayment: insert,
    updatePayment: async () => {},
    transaction: (fn) => fn(r),
  };
  return r;
}

const provider = (charge: ProviderClient["charge"]): ProviderClient => ({ charge });
const ok: ProviderClient["charge"] = async (p) => ({ paymentId: p.id, status: "succeeded", providerMs: 1280 });

function charge(app: ReturnType<typeof buildApp>, payload: object = body) {
  return app.inject({ method: "POST", url: "/charge", payload });
}

afterEach(() => vi.restoreAllMocks());

describe("POST /charge", () => {
  it("списує й відповідає id платежу", async () => {
    const app = buildApp({ db: repo(), providerClient: provider(ok) }, { logger: false });
    const res = await charge(app);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ payment_id: "p_500001", status: "succeeded" });
  });

  it("пише один рядок charge з outcome, таймінгами й полями клієнта", async () => {
    const info = vi.spyOn(events, "info");
    const app = buildApp({ db: repo(), providerClient: provider(ok) }, { logger: false });
    await charge(app);
    expect(info).toHaveBeenCalledTimes(1);
    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({
        outcome: "ok",
        provider: "svitloenerho",
        pool_wait_ms: 0,
        provider_ms: 1280,
        payment_id: "p_500001",
        account: body.account,
        customer_phone: body.customer_phone,
        address: body.address,
        comment: "",
      }),
      "charge",
    );
  });

  it("збій постачальника → 502 і outcome provider_error", async () => {
    const info = vi.spyOn(events, "info");
    const failing = provider(async (p) => {
      throw new ProviderError("svitloenerho responded 503", p.id, 40);
    });
    const app = buildApp({ db: repo(), providerClient: failing }, { logger: false });
    const res = await charge(app);
    expect(res.statusCode).toBe(502);
    expect(info.mock.calls[0][0]).toMatchObject({ outcome: "provider_error", provider_ms: 40, payment_id: "p_500001" });
  });

  it("таймаут пулу → 500 і outcome pool_timeout", async () => {
    const info = vi.spyOn(events, "info");
    const timeout = repo(async () => {
      throw new Error("timeout exceeded when trying to connect");
    });
    const app = buildApp({ db: timeout, providerClient: provider(ok) }, { logger: false });
    const res = await charge(app);
    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ error: "pool_timeout" });
    expect(info.mock.calls[0][0]).toMatchObject({ outcome: "pool_timeout", provider_ms: null, payment_id: null });
  });

  it("без обов'язкових полів → 400", async () => {
    const app = buildApp({ db: repo(), providerClient: provider(ok) }, { logger: false });
    const res = await charge(app, { bill_id: "b_000042" });
    expect(res.statusCode).toBe(400);
  });

  it("сума 0 → 400", async () => {
    const app = buildApp({ db: repo(), providerClient: provider(ok) }, { logger: false });
    const res = await charge(app, { ...body, amount_kop: 0 });
    expect(res.statusCode).toBe(400);
  });
});
