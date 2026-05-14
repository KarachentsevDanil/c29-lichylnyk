import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app";
import { events } from "../src/log";
import type { ReceiptsRepo } from "../src/receipts-repo";
import { TEMPLATE } from "../src/template";

const receipts: ReceiptsRepo = {
  issue: async (paymentId) => ({ paymentId, number: 100007, issuedAt: new Date("2026-11-02T10:15:00Z") }),
};

function get(url: string) {
  return buildApp({ receipts }, { logger: false }).inject({ method: "GET", url });
}

afterEach(() => vi.restoreAllMocks());

describe("GET /receipts/:file", () => {
  it("віддає PDF квитанції", async () => {
    const res = await get("/receipts/p_500001.pdf");
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toBe("application/pdf");
    expect(res.rawPayload.subarray(0, 8).toString("latin1")).toBe("%PDF-1.4");
  });

  it("називає файл номером квитанції", async () => {
    const res = await get("/receipts/p_500001.pdf");
    expect(res.headers["content-disposition"]).toBe('inline; filename="R-100007.pdf"');
  });

  it("пише receipt rendered з платежем і шаблоном", async () => {
    const info = vi.spyOn(events, "info");
    await get("/receipts/p_500001.pdf");
    expect(info).toHaveBeenCalledWith({ payment_id: "p_500001", template: TEMPLATE }, "receipt rendered");
  });

  it("інший формат імені файлу → 404", async () => {
    const res = await get("/receipts/500001.txt");
    expect(res.statusCode).toBe(404);
  });
});
