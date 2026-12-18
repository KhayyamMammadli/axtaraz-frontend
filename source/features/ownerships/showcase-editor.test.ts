import assert from "node:assert/strict";
import { test } from "node:test";
import { showcaseChoices, showcaseKey, showcaseOrder, showcaseSearch, moveShowcase } from "./showcase-editor";
import { trainingListings } from "./training-inventory";

const contacts = Array.from({length: 5}, (_, i) => ({
  id: i+1, ownerId: 21, title: "Təlim proqramı " + (i+1), slug: "elan-" + (i+1),
}));
const entries = showcaseChoices(21, contacts, false);

test("F212 the editor accepts only usable active inventory links from the current owner", () => {
  const item = contacts[0];
  const options = showcaseChoices(21, [
    {...item,ownerId:7}, {...item,slug:"../owner"}, {...item,slug:"."}, {...item,id:0}, item, item,
  ], false);
  assert.deepEqual(options, [{id:"1",title:item.title,href:"/ad/elan-1"}]);
  assert.deepEqual(showcaseChoices(-1, contacts, false), []);
  assert.deepEqual(showcaseChoices(21, contacts, true), []);
});

test("F212 local courses preserve official program links and string IDs", () => {
  const local = showcaseChoices(-1,contacts,true);
  if (process.env.NODE_ENV === "development") assert.ok(local.length > 0);
  assert.deepEqual(local,trainingListings().map(({id,title,href}) => ({id,title,href})));
  assert.ok(local.every(item => item.id.startsWith("aveo-") && item.href.startsWith("https://aveoacademy.az/")));
  assert.deepEqual(showcaseOrder(entries,local.map(item => item.id)),[]);
});

test("F212 restore only unique live items, capped at four; drop closed items after refresh", () => {
  const selected = showcaseOrder(entries, [9, 3, 3, 1, 4, 2, 5]);
  assert.deepEqual(selected.map(item => item.id),["3","1","4","2"]);
  const saved = JSON.stringify(selected.map(item => item.id));
  assert.deepEqual(showcaseOrder(entries.filter(item => item.id !== "3"),JSON.parse(saved)).map(item => item.id),["1","4","2"]);
  assert.deepEqual(showcaseOrder(entries,[{id:2},false,[],null]),[]);
});

test("F212 moving one position never mutates the public sequence, including boundaries", () => {
  const ids = ["3","2","1"];
  assert.deepEqual(moveShowcase(ids,1,-1),["2","3","1"]);
  assert.deepEqual(moveShowcase(ids,1,1),["3","1","2"]);
  assert.deepEqual(moveShowcase(ids,2,1),ids);
  assert.deepEqual(moveShowcase(ids,0,-1),ids);
  assert.deepEqual(ids,["3","2","1"]);
});

test("F212 search handles Azerbaijani letters and tab drafts are scoped by account and business", () => {
  assert.deepEqual(showcaseSearch(entries,"3 telim").map(item => item.id),["3"]);
  assert.deepEqual(showcaseSearch(entries,"5"),[entries[4]]);
  assert.equal(showcaseKey(21),undefined);
  assert.equal(showcaseKey(21,0),undefined);
  assert.notEqual(showcaseKey(21,4),showcaseKey(21,5));
  assert.notEqual(showcaseKey(21,4),showcaseKey(22,4));
  assert.notEqual(showcaseKey(21,4),showcaseKey(-1,4));
});
