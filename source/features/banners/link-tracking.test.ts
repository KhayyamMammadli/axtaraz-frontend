import assert from "node:assert/strict";
import test from "node:test";
import { listingClicks } from "../posts/listing-click";
import { trackBannerLink } from "./track";

const click = { type: "click", button: 0, defaultPrevented: false };
const middle = { ...click, type: "auxclick", button: 1 };
const menu = { ...middle, button: 2 };

test("F039 direct links report one activation, iframe and menu actions report none", t => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response());
  const banner = { id: 44, link: "/ad/1", viewType: "image" as const };
  trackBannerLink(banner, click);
  trackBannerLink(banner, { ...click, button: 1 });
  trackBannerLink(banner, menu);
  trackBannerLink(banner, { ...click, defaultPrevented: true });
  trackBannerLink({ ...banner, viewType: "iframe" }, click);
  trackBannerLink({ ...banner, link: undefined }, click);
  assert.equal(fetchMock.mock.callCount(), 1);
  trackBannerLink({ ...banner, viewType: "card" }, middle);
  assert.equal(fetchMock.mock.callCount(), 2);
  assert.deepEqual(fetchMock.mock.calls[1].arguments, ["/api/banners/44/click", { method: "POST", keepalive: true }]);
});

test("F329 interleaved related links deduplicate by article and listing without emitting contacts", () => {
  const recorded: { name:string; post:number; listing?:number; eventId?:string }[] = [];
  const track = listingClicks(event => { if ("post" in event) recorded.push(event); });
  track(9, 11, click, 0);
  track(9, 12, middle, 5);
  track(9, 11, click, 10);
  track(9, 13, menu, 15);
  track(10, 11, click, 20);
  track(9, 11, click, 1100);
  assert.deepEqual(recorded.map(event => [event.name,event.post,event.listing]), [
    ["listing_click",9,11], ["listing_click",9,12], ["listing_click",10,11], ["listing_click",9,11],
  ]);
  assert.equal(new Set(recorded.map(event => event.eventId)).size, 4);
});

test("banner links distinguish local paths, external sites and isolated HTTPS frames", async () => {
  const { bannerDestination, frameAddress } = await import("./banner-address");
  assert.deepEqual(bannerDestination("/ad/42?x=1#details"), { href: "/ad/42?x=1#details", external: false });
  assert.equal(bannerDestination("https://example.org/ad")?.external, true);
  for (const url of ["", "//example.org", "tel:123", "https://user@example.org", "/\t/example.org"]) {
    assert.equal(bannerDestination(url), undefined);
  }
  for (const url of ["https://axtar.az.", "https://AXTAR.az:443", "http://example.org", "https://user@example.org"]) {
    assert.equal(frameAddress(url, "axtar.az"), undefined);
  }
  assert.equal(frameAddress("https://example.org/slot", "axtar.az"), "https://example.org/slot");
});
