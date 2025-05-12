import { buildApp } from "./app";
import { db, pool } from "./db";
import { receiptsRepo } from "./receipts-repo";

const app = buildApp({ receipts: receiptsRepo(db) });

const stop = () => {
  app
    .close()
    .then(() => pool.end())
    .catch((err) => app.log.error(err));
};
process.once("SIGTERM", stop);
process.once("SIGINT", stop);

app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3103) }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
