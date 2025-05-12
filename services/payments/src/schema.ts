import { integer, pgTable, text } from "drizzle-orm/pg-core";

export const bills = pgTable("bills", {
  id: text("id").primaryKey(),
  period: text("period").notNull(),
  amountKop: integer("amount_kop").notNull(),
});
