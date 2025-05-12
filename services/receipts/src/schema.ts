import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const receipts = pgTable("receipts", {
  paymentId: text("payment_id").primaryKey(),
  number: integer("number").notNull().generatedAlwaysAsIdentity({ startWith: 100001 }),
  issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
});
