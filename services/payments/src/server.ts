import { buildApp } from "./app";
import { billsRepo } from "./bills";
import { db, pool } from "./db";
import { providerGwClient } from "./provider-gw-client";

const app = buildApp({
  bills: billsRepo(db),
  providerGw: providerGwClient(process.env.PROVIDER_GW_URL ?? "http://localhost:3102"),
});

const stop = () => {
  app
    .close()
    .then(() => pool.end())
    .catch((err) => app.log.error(err));
};
process.once("SIGTERM", stop);
process.once("SIGINT", stop);

app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3101) }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
