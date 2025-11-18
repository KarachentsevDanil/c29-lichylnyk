import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// Підключення — стандартні змінні PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE.
export const pool = new Pool({ connectionTimeoutMillis: 5000 });
export const db = drizzle(pool);
