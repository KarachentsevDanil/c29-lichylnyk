export interface ChargeRequest {
  bill_id: string;
  amount_kop: number;
  idempotency_key: string;
  account: string;
  customer_phone: string;
  address: string;
  comment: string;
}

export interface ChargeResponse {
  payment_id: string;
  status: "succeeded" | "declined";
}

export class ProviderGwError extends Error {
  constructor(
    message: string,
    readonly statusCode?: number,
  ) {
    super(message);
    this.name = "ProviderGwError";
  }
}

export interface ProviderGwClient {
  charge(req: ChargeRequest): Promise<ChargeResponse>;
}

// Без повторних спроб: повтор вирішує клієнт застосунку з тим самим idempotency key.
export function providerGwClient(baseUrl: string, timeoutMs = 10_000): ProviderGwClient {
  return {
    async charge(req) {
      let res: Response;
      try {
        res = await fetch(new URL("/charge", baseUrl), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(req),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (err) {
        throw new ProviderGwError(`provider-gw unreachable: ${(err as Error).message}`);
      }
      if (!res.ok) throw new ProviderGwError(`provider-gw responded ${res.status}`, res.status);
      return (await res.json()) as ChargeResponse;
    },
  };
}
