
import { describe, it, expect } from "vitest";
import { Mutex } from "../../src/utils/mutex.js";

describe("Mutation mutex", () => {
  it("serializes concurrent operations", async () => {
    const mutex = new Mutex();

    let count = 0;

    await Promise.all(
      Array.from({ length: 10 }, () =>
        mutex.runExclusive(async () => {
          const previous = count;

          await Promise.resolve();

          count = previous + 1;
        })
      )
    );

    expect(count).toBe(10);
  });

  it("releases the lock when an operation fails", async () => {
    const mutex = new Mutex();

    await expect(
      mutex.runExclusive(() => {
        throw new Error("Operation failed");
      })
    ).rejects.toThrow("Operation failed");

    await expect(
      mutex.runExclusive(() => "success")
    ).resolves.toBe("success");
  });

  it("preserves execution order", async () => {
    const mutex = new Mutex();

    const order: number[] = [];

    await Promise.all(
      [1, 2, 3].map((number) =>
        mutex.runExclusive(async () => {
          await Promise.resolve();
          order.push(number);
        })
      )
    );

    expect(order).toEqual([1, 2, 3]);
  });
});
