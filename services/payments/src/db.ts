import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// Підключення — стандартні змінні PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE.
export const pool = new Pool();
export const db = drizzle(pool);
