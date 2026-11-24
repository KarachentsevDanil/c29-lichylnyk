import type { ProviderClient, ProviderResult } from "./provider-client";
import type { NewPayment, PaymentsRepo } from "./repo";

export type ChargeRequest = NewPayment;
export type ChargeResult = ProviderResult;

export interface ChargeDeps {
  db: PaymentsRepo;
  providerClient: ProviderClient;
}

export async function charge(req: ChargeRequest, { db, providerClient }: ChargeDeps): Promise<ChargeResult> {
  return db.transaction(async (tx) => {
    const payment = await tx.insertPayment(req);
    const res = await providerClient.charge(payment);
    await tx.updatePayment(payment.id, res.status);
    return res;
  });
}
