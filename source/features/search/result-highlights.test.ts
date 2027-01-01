import { test } from "node:test";
import assert from "node:assert/strict";
import type { Listing } from "@/features/listings/data";
import { highlightGroups, splitHighlights } from "./result-highlights";
import { getListingResults } from "./listing-results";

function row(id: string, fields: Partial<Listing> = {}): Listing {
  return { id, slug: id, title: id, price: "8 ₼", location: "Bakı", age: "", image: "", ...fields };
}

test("premium shares VIP, multiple active services share a card, and expired windows do not leak", () => {
  const items = [
    row("1", { level: "vip", services: [] }),
    row("2", { level: "premium" }),
    row("3", { services: [{ level: "vip", endsAt: 40 }, { level: "premium", endsAt: 40 }, { level: "urgent", startsAt: 20, endsAt: 30 }] }),
    row("4", { oldPrice: "10 ₼", campaignEnd: 20 }),
    row("5", { level: "urgent", services: [{ level: "urgent", endsAt: 10 }] }),
  ];
  const first = highlightGroups(items, 10);
  assert.deepEqual(first.tabs, ["vip", "sale"]);
  assert.deepEqual(first.groups.vip.map(item => item.id), ["2", "3"]);
  assert.equal(first.next, 20);
  const second = highlightGroups(items, 20);
  assert.deepEqual(second.tabs, ["vip", "urgent"]);
  assert.equal(second.next, 30);
  assert.deepEqual(highlightGroups(items.slice(2), 40).tabs, []);
});

test("fallback order, responsive preview and expanded rows preserve exact ranking and unique IDs", () => {
  const items = Array.from({length:21}, (_,i) => row(String(i), {level:"urgent", oldPrice:"12 ₼"}));
  const base = [row("base"), ...items, row("last")];
  const { tabs, groups } = highlightGroups([...base, ...base], 50);
  assert.deepEqual(tabs, ["urgent","sale"]);
  for (const limit of [2,3,4,5,60]) {
    const { featured, remaining } = splitHighlights(base, groups.urgent, limit);
    assert.deepEqual(featured, items.slice(0,limit));
    assert.deepEqual(remaining, [base[0], ...items.slice(limit), base.at(-1)]);
  }
  assert.deepEqual(highlightGroups([row("1",{oldPrice:"11 ₼"})],50).tabs,["sale"]);
});

test("VIP on later pages respects active search parameters without loading the first page twice", async t => {
  const pages:number[] = [];
  t.mock.method(globalThis,"fetch",async (input:string | URL) => {
    const params = new URL(input).searchParams;
    assert.equal(params.get("category_id"),"901");
    assert.equal(params.get("price_to"),"90");
    const page = Number(params.get("page"));
    pages.push(page);
    const data = Array.from({length:page === 1 ? 60 : 2},(_,i) => {
      const id = i + (page-1)*60+1;
      return {id,id_slug:"product-"+id,title:"Telefon",price:50,category_id:901,level:id===62?"premium":"simple"};
    });
    return Response.json({success:true,data,meta:{total:62,last_page:2}});
  });
  const result = await getListingResults("", {categoryId:"901",priceTo:"90"}, [], {highlights:true});
  assert.equal(result.items.length,60);
  assert.equal(result.nextPage,2);
  assert.deepEqual((await result.moreHighlights)?.map(item => item.id), ["62"]);
  assert.deepEqual(pages,[1,2]);
});
