import { describe, expect, it } from "vitest";
import { toKop } from "../src/money";

describe("toKop", () => {
  it("переводить гривні в копійки", () => {
    expect(toKop(450)).toBe(45_000);
    expect(toKop(12.5)).toBe(1_250);
  });

  it("не губить копійку на сумах, які не точні у float", () => {
    expect(toKop(0.29)).toBe(29);
    expect(toKop(19.99)).toBe(1_999);
  });
});
