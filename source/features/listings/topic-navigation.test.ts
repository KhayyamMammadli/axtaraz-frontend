import assert from "node:assert/strict";
import { test } from "node:test";
import { topics, topicLinks } from "@/features/search/discovery-topics";
import { FOREIGN_PROPERTY_CATEGORY } from "@/features/search/property-filter-fields";
import { listingFilterFields } from "./listing-filter-fields";
import { subcategoryHref } from "./listing-filter-url";

test("topic shortcuts already in navigation do not duplicate a partial category picker", () => {
  for (const root of new Set(topics.map(([root]) => root))) {
    if (!root) continue;
    const linkedTopicKeys = topicLinks(root).flatMap(item => item.topicKey ? [item.topicKey] : []);
    const { discoveryControls } = listingFilterFields({ categoryId: String(root) }, [], { linkedTopicKeys });
    assert(!discoveryControls.some(field => field.key === "adx_topic"), String(root));
    if (root === 2) assert(!discoveryControls.some(field => ["adx_phone_accessory", "adx_phone_part"].includes(field.key)));
  }
});

test("topic selections stay editable on leaves, shared links and incomplete navigation", () => {
  const linkedTopicKeys = ["phone-cases", "phone-parts"];
  const selected = { categoryId: "2", attrs: { dx_topic: ["phone-cases"] } };
  const controls = listingFilterFields(selected, [], { linkedTopicKeys }).discoveryControls;
  assert(controls.some(field => field.key === "adx_topic"));
  assert(controls.some(field => field.key === "adx_phone_accessory"));
  for (const categoryId of ["2", "30", "56", "79", "165"]) {
    const fields = listingFilterFields({ categoryId }, [], { linkedTopicKeys: ["phone-cases"] });
    assert(fields.discoveryControls.some(field => field.key === "adx_topic"), categoryId);
  }
});

test("subcategory links retain general filters, replace the topic and reset pagination", () => {
  const current = new URLSearchParams("category=2&title=test&location=Bakı&location=Gəncə&price_to=500&adx_topic=old&page=2");
  const next = new URL(subcategoryHref("/full-search?category=2&adx_topic=phone-cases", current), "https://example.com");
  assert.deepEqual(next.searchParams.getAll("location"), ["Bakı", "Gəncə"]);
  assert.equal(next.searchParams.get("price_to"), "500");
  assert.equal(next.searchParams.get("title"), "test");
  assert.deepEqual(next.searchParams.getAll("adx_topic"), ["phone-cases"]);
  assert(!next.searchParams.has("page"));
  assert(!subcategoryHref("/full-search?category=" + FOREIGN_PROPERTY_CATEGORY, current).includes("location="));
});
