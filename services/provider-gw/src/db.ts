import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// Підключення — стандартні змінні PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE.
export const pool = new Pool({ max: Number(process.env.PG_POOL_MAX ?? 8), connectionTimeoutMillis: 5000 });
export const db = drizzle(pool);
