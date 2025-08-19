import { AsyncLocalStorage } from "node:async_hooks";
import type { Pool, PoolClient } from "pg";

// Скільки запит чекав на з'єднання з пулу: сума по всіх pool.connect за запит.
export interface PoolWait {
  ms: number;
}

const current = new AsyncLocalStorage<PoolWait>();

export function runWithPoolWait<T>(wait: PoolWait, fn: () => Promise<T>): Promise<T> {
  return current.run(wait, fn);
}

type ConnectCallback = (err: Error | undefined, client: PoolClient | undefined, release: () => void) => void;

// Обгортає pool.connect. pool.query бере з'єднання через той самий this.connect,
// тож рахуються і транзакції, і одиночні запити.
export function measurePoolWait(pool: Pool): void {
  const connect = pool.connect.bind(pool) as (cb?: ConnectCallback) => Promise<PoolClient> | undefined;

  const measured = function (cb?: ConnectCallback) {
    const wait = current.getStore();
    const started = performance.now();
    const done = () => {
      if (wait) wait.ms += performance.now() - started;
    };
    if (typeof cb === "function") {
      return connect((err, client, release) => {
        done();
        cb(err, client, release);
      });
    }
    return (connect() as Promise<PoolClient>).then(
      (client) => {
        done();
        return client;
      },
      (err: unknown) => {
        done();
        throw err;
      },
    );
  };

  pool.connect = measured as Pool["connect"];
}
