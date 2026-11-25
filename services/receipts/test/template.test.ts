import { describe, expect, it } from "vitest";
import { receiptLines } from "../src/template";

const receipt = { paymentId: "p_500001", number: 100001, issuedAt: new Date("2026-11-02T10:15:00Z") };

describe("receiptLines", () => {
  it("містить номер квитанції, платіж і дату видачі", () => {
    const lines = receiptLines(receipt);
    expect(lines).toContain("Receipt: R-100001");
    expect(lines).toContain("Payment: p_500001");
    expect(lines).toContain("Issued: 2026-11-02");
  });

  it("починається із заголовка й закінчується приміткою про постачальника", () => {
    const lines = receiptLines(receipt);
    expect(lines.slice(0, 2)).toEqual(["LICHYLNYK", "Payment receipt"]);
    expect(lines.at(-1)).toMatch(/^Paid to Svitloenerho\./);
  });

  it("лише ASCII", () => {
    expect(receiptLines(receipt).join("\n")).toMatch(/^[\x20-\x7e\n]*$/);
  });
});
