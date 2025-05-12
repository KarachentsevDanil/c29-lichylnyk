import { formatPaymentId, type Payment } from "./repo";

export const PROVIDER = "svitloenerho";

export interface ProviderResult {
  paymentId: number;
  status: "succeeded" | "declined";
  providerMs: number;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly paymentId: number,
    readonly providerMs: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export interface ProviderClient {
  charge(payment: Payment): Promise<ProviderResult>;
}

// Клієнт API «Світлоенерго»: POST /v2/charge.
export function svitloenerhoClient(baseUrl: string, timeoutMs = 10_000): ProviderClient {
  return {
    async charge(payment) {
      const started = performance.now();
      const elapsed = () => Math.round(performance.now() - started);
      let res: Response;
      try {
        res = await fetch(new URL("/v2/charge", baseUrl), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            payment_id: formatPaymentId(payment.id),
            bill_id: payment.billId,
            amount_kop: payment.amountKop,
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (err) {
        throw new ProviderError(`${PROVIDER} unreachable: ${(err as Error).message}`, payment.id, elapsed());
      }
      if (!res.ok) {
        throw new ProviderError(`${PROVIDER} responded ${res.status}`, payment.id, elapsed());
      }
      const body = (await res.json()) as { status?: string };
      return {
        paymentId: payment.id,
        status: body.status === "declined" ? "declined" : "succeeded",
        providerMs: elapsed(),
      };
    },
  };
}
