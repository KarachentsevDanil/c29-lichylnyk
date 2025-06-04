import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./db";

migrate(db, { migrationsFolder: path.join(__dirname, "..", "drizzle") })
  .then(() => pool.end())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
