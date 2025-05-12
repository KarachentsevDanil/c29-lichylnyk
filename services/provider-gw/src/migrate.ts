import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const db = drizzle({ connection: {} });

migrate(db, { migrationsFolder: path.join(__dirname, "..", "drizzle") })
  .then(() => db.$client.end())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
