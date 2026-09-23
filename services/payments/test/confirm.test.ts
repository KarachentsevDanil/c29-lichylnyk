import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app";
import type { BillsRepo } from "../src/bills";
import { events } from "../src/log";
import { ProviderGwError, type ProviderGwClient } from "../src/provider-gw-client";

const bill = { id: "b_000042", period: "2026-11", amountKop: 45_000 };
const body = {
  bill_id: "b_000042",
  idempotency_key: "k-1",
  account: "4400123987",
  customer_phone: "+380500000011",
  customer_email: "olena@example.com",
  address: "вул. Зразкова, 5, кв. 31",
  comment: "за маму",
};

const bills: BillsRepo = { find: async (id) => (id === bill.id ? bill : undefined) };

function providerGw(charge: ProviderGwClient["charge"] = async () => ({ payment_id: "p_500001", status: "succeeded" })) {
  return { charge: vi.fn(charge) };
}

function confirm(gw: ProviderGwClient, payload: object = body) {
  const app = buildApp({ bills, providerGw: gw }, { logger: false });
  return app.inject({ method: "POST", url: "/payments/confirm", payload });
}

afterEach(() => vi.restoreAllMocks());

describe("POST /payments/confirm", () => {
  it("списує повну суму рахунку й відповідає id платежу", async () => {
    const gw = providerGw();
    const res = await confirm(gw);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ payment_id: "p_500001", status: "succeeded" });
    expect(gw.charge).toHaveBeenCalledWith(
      expect.objectContaining({ bill_id: "b_000042", amount_kop: 45_000, idempotency_key: "k-1" }),
    );
  });

  it("пише payment confirmed з полями клієнта", async () => {
    const info = vi.spyOn(events, "info");
    await confirm(providerGw());
    expect(info).toHaveBeenCalledWith(
      {
        payment_id: "p_500001",
        status: "succeeded",
        account: body.account,
        customer_phone: body.customer_phone,
        customer_email: body.customer_email,
        address: body.address,
        comment: body.comment,
      },
      "payment confirmed",
    );
  });

  it("невідомий рахунок → 404", async () => {
    const res = await confirm(providerGw(), { ...body, bill_id: "b_999999" });
    expect(res.statusCode).toBe(404);
  });

  it("provider-gw недоступний або відповів 5xx → 503", async () => {
    const res = await confirm(
      providerGw(async () => {
        throw new ProviderGwError("provider-gw responded 500", 500);
      }),
    );
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: "provider_unavailable" });
  });

  it("відмова постачальника → 402", async () => {
    const res = await confirm(providerGw(async () => ({ payment_id: "p_500002", status: "declined" })));
    expect(res.statusCode).toBe(402);
  });

  it("часткова оплата списує вказану суму", async () => {
    const gw = providerGw();
    const res = await confirm(gw, { ...body, amount: 120.5 });
    expect(res.statusCode).toBe(200);
    expect(gw.charge).toHaveBeenCalledWith(expect.objectContaining({ amount_kop: 12_050 }));
  });

  it("сума більша за рахунок → 400", async () => {
    const res = await confirm(providerGw(), { ...body, amount: 450.01 });
    expect(res.statusCode).toBe(400);
  });
});
