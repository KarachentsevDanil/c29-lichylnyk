import { db, pool } from "./db";
import { bills } from "./schema";

// Рахунки для локального запуску: b_000001 … b_<BILLS_COUNT> за поточний місяць.
const count = Number(process.env.BILLS_COUNT ?? 5000);
const period = new Date().toISOString().slice(0, 7);

const rows = Array.from({ length: count }, (_, i) => ({
  id: `b_${String(i + 1).padStart(6, "0")}`,
  period,
  amountKop: 20_000 + ((i * 7919) % 300_000),
}));

async function seed(): Promise<void> {
  for (let i = 0; i < rows.length; i += 1000) {
    await db.insert(bills).values(rows.slice(i, i + 1000)).onConflictDoNothing();
  }
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
