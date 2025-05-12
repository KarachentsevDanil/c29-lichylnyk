import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { receipts } from "./schema";

export interface Receipt {
  paymentId: string;
  number: number;
  issuedAt: Date;
}

export interface ReceiptsRepo {
  // Квитанцію видаємо при першому запиті й далі віддаємо ту саму.
  issue(paymentId: string): Promise<Receipt>;
}

export function receiptsRepo(db: NodePgDatabase): ReceiptsRepo {
  return {
    async issue(paymentId) {
      await db.insert(receipts).values({ paymentId }).onConflictDoNothing();
      const [receipt] = await db.select().from(receipts).where(eq(receipts.paymentId, paymentId));
      return receipt;
    },
  };
}
