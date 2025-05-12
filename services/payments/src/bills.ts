import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { bills } from "./schema";

export interface Bill {
  id: string;
  period: string;
  amountKop: number;
}

export interface BillsRepo {
  find(id: string): Promise<Bill | undefined>;
}

export function billsRepo(db: NodePgDatabase): BillsRepo {
  return {
    async find(id) {
      const [bill] = await db.select().from(bills).where(eq(bills.id, id));
      return bill;
    },
  };
}
