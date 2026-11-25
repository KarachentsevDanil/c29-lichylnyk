import type { Receipt } from "./receipts-repo";

export const TEMPLATE = "receipt-2026";

export function receiptNumber(receipt: Receipt): string {
  return `R-${receipt.number}`;
}

// Рядки квитанції. PDF зі стандартним шрифтом, тож лише ASCII.
export function receiptLines(receipt: Receipt): string[] {
  return [
    "LICHYLNYK",
    "Payment receipt",
    "",
    `Receipt: ${receiptNumber(receipt)}`,
    `Payment: ${receipt.paymentId}`,
    `Issued: ${receipt.issuedAt.toISOString().slice(0, 10)}`,
    "",
    "Paid to Svitloenerho. Keep this receipt until your next bill.",
  ];
}
