import test from "node:test";
import assert from "node:assert/strict";
import { discoverySession } from "./discovery-events";
import { trackBannerClick } from "../banners/track";

test("F020 F022 navigation, back and repeated mounts emit one outcome per selection", () => {
  const data = new Map<string,string>();
  const rows: {name:string; elapsed?:number}[] = [];
  const events = discoverySession({setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k)}, event=>rows.push(event));
  events.open(100); events.open(150); events.select(0); events.select(28); events.select(28); events.result(8); events.result(28); events.result(28);
  events.first("first_business",185); events.open(200); events.first("first_business",230); events.first("first_listing",255);
  assert.deepEqual(rows.map(r=>r.name),["catalog_open","catalog_select","catalog_result","first_business","first_listing"]);
  assert.deepEqual(rows.slice(3).map(r=>r.elapsed),[85,155]);
});

test("F039 single direct banner activation sends one keepalive request", t => {
  const call=t.mock.method(globalThis,"fetch",async()=>new Response());
  trackBannerClick(42);
  assert.equal(call.mock.callCount(),1);
  assert.deepEqual(call.mock.calls[0].arguments,["/api/banners/42/click",{method:"POST",keepalive:true}]);
});
