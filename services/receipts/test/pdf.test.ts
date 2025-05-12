import { describe, expect, it } from "vitest";
import { renderPdf } from "../src/pdf";

describe("renderPdf", () => {
  const pdf = renderPdf(["Receipt: R-100001", "Payment: p_500001"]).toString("latin1");

  it("пише PDF 1.4 з кінцем файлу", () => {
    expect(pdf.startsWith("%PDF-1.4\n")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
  });

  it("xref вказує на початок кожного об'єкта", () => {
    const xrefAt = Number(/startxref\n(\d+)/.exec(pdf)?.[1]);
    expect(pdf.slice(xrefAt, xrefAt + 4)).toBe("xref");
    const offsets = [...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    expect(offsets).toHaveLength(5);
    offsets.forEach((offset, i) => expect(pdf.slice(offset, offset + 8)).toBe(`${i + 1} 0 obj\n`));
  });

  it("екранує дужки й замінює не-ASCII символи", () => {
    const out = renderPdf(["(a) \\ б"]).toString("latin1");
    expect(out).toContain("(\\(a\\) \\\\ ?) '");
  });
});
