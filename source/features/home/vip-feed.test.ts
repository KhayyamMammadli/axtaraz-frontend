import assert from "node:assert/strict";
import { test } from "node:test";
import { readVipPage } from "./vip-feed";
import type { Listing } from "@/features/listings/data";

test("VIP and Premium interleave without repeats and exhaust independently", async () => {
  const row = (id: string, level: string) => ({ id, level } as Listing);
  const page = await readVipPage(1, null, async source => ({
    items: (source === "vip" ? ["1", "2"] : ["3", "2"]).map(id => row(id, source)),
    page: 1, total: source === "vip" ? 2 : 4, lastPage: source === "vip" ? 1 : 2,
  }));
  assert.deepEqual(page.items.map(r => r.id), ["1","3","2"]);
  assert.equal(page.items[2].level, "premium");
  const last = await readVipPage(2, page, async source => {
    assert.equal(source, "premium");
    return { items: [row("3", source), row("4", source)], page: 2, total: 4, lastPage: 2 };
  });
  assert.deepEqual(last.items.map(r => r.id), ["1","3","2","4"]);
  assert.equal(last.total, 4);
});
