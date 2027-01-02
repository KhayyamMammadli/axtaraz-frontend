import assert from "node:assert/strict";
import { test } from "node:test";
import { clearPaidIntent, matchesReminder, readIntents, updateIntent } from "./promotion-intent";

test("reminders are per owner and request, expire, and never require working browser storage", () => {
  const saved = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    setItem(key: string, value: string) { saved.set(key, value); },
    getItem(key: string) { return saved.get(key); },
    removeItem(key: string) { saved.delete(key); },
  }});
  try {
    const receipt = {status:"paid", purpose:"announcement_service", keyword:"vip", item_id:65};
    assert(updateIntent(7, "a", { title: "Mənzil", level: "vip", productId:65 }));
    assert.equal(matchesReminder(readIntents(7)[0], {id:66}), false);
    clearPaidIntent(7, {...receipt, status:"pending"});
    clearPaidIntent(7, {...receipt, item_id:66});
    assert.equal(readIntents(7).length, 1);
    clearPaidIntent(7, receipt);
    assert.equal(readIntents(7).length, 0);
    assert(updateIntent(7, "bundle", { title: "Telefon", level: ["urgent", "bump"], days: 7, productId: 65 }));
    clearPaidIntent(7, receipt);
    assert.equal(readIntents(7).length, 1);
    clearPaidIntent(7, { ...receipt, keyword: "listing_bundle", promotion_plan: { items: [{type:"bump"}, {type:"urgent"}] } });
    assert.equal(readIntents(7).length, 0);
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

test("promotion reminders cannot move from a business to another business or personal listing", () => {
  const intent = {key:"a",title:"Telefon",level:"bump",days:7,created:10,businessId:51} as const;
  assert(matchesReminder(intent,{business:{id:51}}));
  assert(!matchesReminder(intent,{business:{id:52}}));
  assert(!matchesReminder(intent,{}));
  assert(matchesReminder({...intent,businessId:null},{sellerType:"individual"}));
  assert(!matchesReminder({...intent,businessId:null},{sellerType:"business"}));
  assert(!matchesReminder({...intent,businessId:null},{business:{id:51}}));
});
