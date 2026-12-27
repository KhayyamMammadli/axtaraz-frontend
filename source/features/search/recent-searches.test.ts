import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { historyKeyFor, historyLifetime, readRecent, rememberSearch, removeRecent, visibleHistory } from "./recent-searches";

const key = historyKeyFor();
const memory = new Map<string, string>();
beforeEach(() => {
  memory.clear();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => memory.set(key, value),
    removeItem: (key: string) => memory.delete(key),
  } });
});

function search(term: string, filters = "") {
  rememberSearch(key, "/full-search?title=" + encodeURIComponent(term) + filters);
}

test("five newest distinct searches, including different filters on the same term", () => {
  for (const term of ["Təmir", "JBL", "Samsung", "Prius", "Bakı", "iphone 15", "  İPHONE  15 "]) search(term);
  assert.deepEqual(visibleHistory(readRecent(key)).map(item => item.term), ["İPHONE 15", "Bakı", "Prius", "Samsung", "JBL"]);
  search("Prius", "&price_to=5000&location=Bakı");
  search("Prius", "&price_to=7000&location=Bakı");
  search("Prius", "&location=Bakı&price_to=5000");
  const items = readRecent(key).filter(item => item.term === "Prius");
  assert.equal(items.length, 3);
  assert.match(items[0].summary, /Bakı · 5000/);
  assert.equal(removeRecent(key, undefined, items[1].href).filter(item => item.term === "Prius").length, 2);
});

test("replay preserves the category, multi-select, price, sorting and regions, but resets pagination", () => {
  search("avtomobil", "&category=57&a15=1,2&a17=3&price_from=2500&price_to=37000&sort=newest&location=Bakı&location=Gəncə&metro=Nizami&seller=business&page=3&token=hidden");
  const [item] = readRecent(key);
  const params = new URL(item.href, "https://axtar.az").searchParams;
  assert.equal(params.get("category"), "57");
  assert.equal(params.get("a15"), "1,2");
  assert.equal(params.get("a17"), "3");
  assert.deepEqual(params.getAll("location"), ["Bakı", "Gəncə"]);
  assert.deepEqual(["price_from", "price_to", "sort", "metro", "seller"].map(k => params.get(k)), ["2500", "37000", "newest", "Nizami", "business"]);
  assert(!params.has("page") && !params.has("token"));
});

test("the 30 day boundary is enforced on disk, reads do not extend retention", () => {
  search("noutbuk");
  const [{ at }] = readRecent(key);
  assert.equal(historyLifetime, 2592000000);
  assert.equal(readRecent(key, at + historyLifetime - 1)[0].at, at);
  assert.deepEqual(readRecent(key, at + historyLifetime), []);
  assert(!memory.has(key));
});

test("account, guest and category histories can be cleared independently", () => {
  search("mənzil", "&category=79&a69=3724");
  search("avtomobil", "&category=57");
  rememberSearch(historyKeyFor(12), "/full-search?title=JBL");
  assert.equal(visibleHistory(readRecent(key), "79").length, 1);
  assert.deepEqual(removeRecent(key, "79").map(item => item.term), ["avtomobil"]);
  assert.deepEqual(removeRecent(key), []);
  assert.equal(readRecent(historyKeyFor(12))[0].term, "JBL");
});

test("private data, invalid paths, photo tokens and broken storage stay out of history", () => {
  memory.set(key, "bad json");
  for (const term of [" ", "a".repeat(101), "x@example.org", "050 000 00 00", "nömrə 00-XX-000", "00XX000"]) search(term);
  search("avto", "&photo=private");
  search("mobil nömrə", "&category=71&tel_prefix=50&tel_digits=1234567");
  rememberSearch(key, "https://example.org/full-search?title=test");
  assert.deepEqual(readRecent(key), []);
  search("050 Azercell");
  assert.equal(readRecent(key)[0].term, "050 Azercell");
  Object.defineProperty(globalThis, "localStorage", {configurable:true, get() { throw new Error("blocked"); }});
  assert.doesNotThrow(() => search("Toyota"));
  assert.deepEqual(readRecent(key), []);
});

test("a model followed by a price range is replayable, private phone queries remain excluded", () => {
  const term = "Bakıda JBL Flip 6 150-180 AZN";
  search(term);
  search("telefon 050 111 22 33");
  search("telefon 050 111 22 33 150-180 AZN");
  assert.deepEqual(readRecent(key).map(item => item.term), [term]);
});

test("Reading old history removes stale query parameters on disk and merges duplicate searches", () => {
  const at = Date.now();
  const row = { href: "/full-search?title=Prius&token=hidden", at };
  memory.set(key, JSON.stringify([row]));
  assert.equal(readRecent(key).length, 1);
  assert.doesNotMatch(memory.get(key)!, /hidden/);
  memory.set(key, JSON.stringify([row, { href: "/full-search?title=prius", at: at - 10 }]));
  assert.equal(readRecent(key).length, 1);
  assert.equal(JSON.parse(memory.get(key)!).length, 1);
});
