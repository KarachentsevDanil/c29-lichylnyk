import type { Pool, PoolClient } from "pg";
import { describe, expect, it } from "vitest";
import { measurePoolWait, runWithPoolWait, type PoolWait } from "../src/pool-wait";

type Callback = (err: Error | undefined, client: PoolClient | undefined, release: () => void) => void;

// Пул, який видає з'єднання через delayMs або падає з таймаутом, як pg-pool.
function fakePool(delayMs: number, fail = false): Pool {
  const acquire = () =>
    new Promise<PoolClient>((resolve, reject) =>
      setTimeout(() => {
        if (fail) reject(new Error("timeout exceeded when trying to connect"));
        else resolve({ release() {} } as PoolClient);
      }, delayMs),
    );
  return {
    connect(cb?: Callback) {
      if (!cb) return acquire();
      acquire().then(
        (client) => cb(undefined, client, () => {}),
        (err: Error) => cb(err, undefined, () => {}),
      );
      return undefined;
    },
  } as unknown as Pool;
}

describe("measurePoolWait", () => {
  it("складає очікування всіх pool.connect у межах запиту", async () => {
    const pool = fakePool(20);
    measurePoolWait(pool);
    const wait: PoolWait = { ms: 0 };
    await runWithPoolWait(wait, async () => {
      await pool.connect();
      await pool.connect();
    });
    expect(wait.ms).toBeGreaterThanOrEqual(35);
  });

  it("рахує й callback-форму, якою pool.query бере з'єднання", async () => {
    const pool = fakePool(20);
    measurePoolWait(pool);
    const wait: PoolWait = { ms: 0 };
    await runWithPoolWait(wait, () => new Promise<void>((resolve) => pool.connect(() => resolve())));
    expect(wait.ms).toBeGreaterThanOrEqual(15);
  });

  it("рахує очікування, яке закінчилось таймаутом", async () => {
    const pool = fakePool(20, true);
    measurePoolWait(pool);
    const wait: PoolWait = { ms: 0 };
    await expect(runWithPoolWait(wait, () => pool.connect())).rejects.toThrow("timeout exceeded");
    expect(wait.ms).toBeGreaterThanOrEqual(15);
  });

  it("поза запитом нічого не рахує й не падає", async () => {
    const pool = fakePool(1);
    measurePoolWait(pool);
    await expect(pool.connect()).resolves.toBeDefined();
  });
});
