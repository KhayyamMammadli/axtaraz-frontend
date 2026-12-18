import assert from "node:assert/strict";
import { test } from "node:test";
import { getListingResults, searchContinuation } from "./listing-results";

function row(id: number) {
  return { id, id_slug: "test-" + id, title: "Operator " + id, image:"", category_id:165, price:id, salary_period:"daily" };
}

function response(page: number, total: number, ids?: number[]) {
  const start = 60 * (page - 1);
  const data = ids ? ids.map(row) : Array.from({length:Math.min(60,total - start)},(_,i)=>row(start+i+1));
  return Response.json({success:true,data,meta:{total,last_page:Math.ceil(total / 60)}});
}

test("paging keeps a stable scope across parameter order and rejects ambiguous page numbers", () => {
  const initial = new URLSearchParams("sort=cheap&category=165&location=Bakı&location=Qax");
  const next = new URLSearchParams("category=165&page=2&location=Bakı&location=Qax&sort=cheap");
  assert.equal(searchContinuation(initial).scope,searchContinuation(next).scope);
  assert.equal(searchContinuation(next).page,2);
  assert.equal(next.get("page"),"2");
  assert.equal(new URLSearchParams(searchContinuation(next).scope).getAll("location").length,2);
  for (const value of ["0","-1","1.5","1e6","2&page=3","9007199254740992"]) {
    assert.equal(searchContinuation(new URLSearchParams("page="+value)).page,1);
  }
});

test("remote search loads only the requested prefix, retaining filters and stopping at the last page", async t => {
  const calls:number[]=[];
  t.mock.method(globalThis,"fetch",async (input:string | URL) => {
    const url = new URL(input);
    assert.equal(url.searchParams.get("category_id"),"901");
    assert.equal(url.searchParams.get("sort_by"),"cheap");
    assert.equal(url.searchParams.get("price_from"),"1");
    const page = Number(url.searchParams.get("page"));
    calls.push(page);
    return response(page,125);
  });
  const filters = {categoryId:"901",sortBy:"cheap" as const,priceFrom:"1"};
  const first = await getListingResults("",filters,[]);
  assert.deepEqual(calls.splice(0),[1]);
  assert.equal(first.items.length,60);
  assert.equal(first.nextPage,2);
  assert.equal(first.count,125);
  const second = await getListingResults("",filters,[],{page:2});
  assert.deepEqual(calls.splice(0),[1,2]);
  assert.equal(second.items.length,120);
  assert.deepEqual(second.items.slice(0,60),first.items);
  assert.equal(second.nextPage,3);
  const complete = await getListingResults("",filters,[],{page:10000});
  assert.deepEqual(calls.splice(0),[1,2,3]);
  assert.equal(complete.items.length,125);
  assert.equal(complete.nextPage,undefined);
  assert.equal(complete.items.at(-1)?.id,"125");
  const count = await getListingResults("",filters,[],{page:3,countOnly:true});
  assert.deepEqual(calls,[1]);
  assert.equal(count.count,125);
  assert.deepEqual(count.items,[]);
  assert.equal(count.nextPage,undefined);
});

test("duplicate page boundaries and a repeated final page never duplicate a card or offer infinite continuation", async t => {
  const calls:number[]=[];
  t.mock.method(globalThis,"fetch",async (input:string | URL) => {
    const page = Number(new URL(input).searchParams.get("page"));
    calls.push(page);
    return response(page,600,page === 1 ? [1,2,3] : [3,4,5]);
  });
  const result = await getListingResults("",{categoryId:"901"},[],{page:8});
  assert.deepEqual(calls,[1,2,3]);
  assert.deepEqual(result.items.map(item=>item.id),["1","2","3","4","5"]);
  assert.equal(result.nextPage,undefined);
});

test("a locally filtered category exposes every matching row without a second request from the grid", async t => {
  const calls:number[]=[];
  t.mock.method(globalThis,"fetch",async (input:string | URL) => {
    const page = Number(new URL(input).searchParams.get("page"));
    calls.push(page);
    return response(page,131);
  });
  const result = await getListingResults("Operator",{categoryId:"165",attrs:{dx_salary_period:["daily"]}},[]);
  assert.deepEqual(calls,[1,2,3]);
  assert.equal(result.items.length,131);
  assert.equal(result.count,131);
  assert.equal(result.nextPage,undefined);
});

test("phone filters include all pages beyond the fifth without duplicate IDs", async t => {
  const calls:number[]=[];
  t.mock.method(globalThis,"fetch",async (input:string | URL) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/form-elements/inputs")) return Response.json({success:true,data:{form_elements:[]}});
    const page = Number(url.searchParams.get("page"));
    calls.push(page);
    return response(page,349);
  });
  const result = await getListingResults("",{categoryId:"65"},[],{page:2});
  assert.deepEqual(calls,[1,2,3,4,5,6]);
  assert.equal(result.items.filter(item => !item.id.startsWith("sample-")).length,349);
  assert.equal(new Set(result.items.map(item=>item.id)).size,result.items.length);
  assert.equal(result.nextPage,undefined);
  const complete = await getListingResults("",{categoryId:"65"},[],{page:6});
  assert.deepEqual(complete.items,result.items);
  assert.equal(complete.items.length,result.count);
  assert.equal(complete.nextPage,undefined);
});
