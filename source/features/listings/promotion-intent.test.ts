import assert from "node:assert/strict";
import { test } from "node:test";
import { readIntents, updateIntent } from "./promotion-intent";

test("reminders are per owner and request, expire, and never require working browser storage", () => {
  const saved = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    setItem(key: string, value: string) { saved.set(key, value); },
    getItem(key: string) { return saved.get(key); },
    removeItem(key: string) { saved.delete(key); },
  }});
  try {
    assert(updateIntent(7, "a", { title: "Mənzil", level: "vip" }));
    assert(updateIntent(7, "a", { title: "Mənzil", level: "urgent" }));
    assert(updateIntent(7, "b", { title: "Mənzil", level: "premium" }));
    assert.deepEqual(readIntents(7).map(row => row.level), ["premium", "urgent"]);
    assert.deepEqual(readIntents(8), []);
    assert(updateIntent(7, "a"));
    const [remaining] = readIntents(7);
    assert.equal(remaining.key, "b");
    assert.deepEqual(readIntents(7, remaining.created + 30 * 86400000), []);
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("denied"); } });
    assert.deepEqual(readIntents(7), []);
    assert(!updateIntent(7, "b"));
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
