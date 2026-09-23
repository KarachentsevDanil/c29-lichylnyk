import { describe, expect, it } from "vitest";
import { toKop } from "../src/money";

describe("toKop", () => {
  it("переводить гривні в копійки", () => {
    expect(toKop(450)).toBe(45_000);
    expect(toKop(12.5)).toBe(1_250);
  });
});
