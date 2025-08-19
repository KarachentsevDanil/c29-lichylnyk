import { buildApp } from "./app";
import { db, pool } from "./db";
import { measurePoolWait } from "./pool-wait";
import { svitloenerhoClient } from "./provider-client";
import { paymentsRepo } from "./repo";

measurePoolWait(pool);

const app = buildApp({
  db: paymentsRepo(db),
  providerClient: svitloenerhoClient(process.env.SVITLOENERHO_URL ?? "http://localhost:3180"),
});

const stop = () => {
  app
    .close()
    .then(() => pool.end())
    .catch((err) => app.log.error(err));
};
process.once("SIGTERM", stop);
process.once("SIGINT", stop);

app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3102) }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
