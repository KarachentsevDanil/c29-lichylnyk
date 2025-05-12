import type { ProviderClient, ProviderResult } from "./provider-client";
import type { NewPayment, PaymentsRepo } from "./repo";

export type ChargeRequest = NewPayment;
export type ChargeResult = ProviderResult;

export interface ChargeDeps {
  db: PaymentsRepo;
  providerClient: ProviderClient;
}

export async function charge(req: ChargeRequest, { db, providerClient }: ChargeDeps): Promise<ChargeResult> {
  const payment = await db.insertPayment(req);
  const res = await providerClient.charge(payment);
  await db.updatePayment(payment.id, res.status);
  return res;
}
