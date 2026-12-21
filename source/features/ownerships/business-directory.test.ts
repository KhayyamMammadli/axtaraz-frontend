import assert from "node:assert/strict";
import { test } from "node:test";
import { businessCardIcons, servicesCategory, unpublishedPreviews, type LocalPreview } from "./business-cards";
import type { Ownership } from "./api";
import { businessDirectory, businessDirectoryHref, matchesBusinessFilters } from "./filter-config";
import { businessDays, businessPhoneNumber, businessQuestionChannels } from "./business-contact";

function sample(id: number, title: string, category: string, extra: Partial<Ownership> = {}): Ownership {
  return { id, title, status: "active", level: "start", category: { id: 1, title: category }, recommended: false, ...extra };
}

const businesses = [
  sample(1, "Bakı A", "Nəqliyyat", { description: "Çatdırılma yoxdur.", recommended: true }),
  sample(2, "Bakı B", "Xidmətlər", { description: "Çatdırılma var.", delivery_available: true, work_days: ["1","2","3","4","5","6","7"] }),
  sample(3, "Bakı C", "Xidmətlər"),
  sample(4, "Gəncə", "Xidmətlər", { slogan: "Pulsuz çatdırılma" }),
  sample(5, "Bakı E", "Gizli", { status: "inactive", description: "Çatdırılma var." }),
];

test("F208 business preview and applied filters use the same title, category and delivery rules", () => {
  const { results, selected, facets, config } = businessDirectory(businesses, {
    title: "baki", category: ["Xidmətlər", "Nəqliyyat", "Gizli"], delivery: "Çatdırılma var",
  });
  assert.deepEqual(results.map(row => row.id), [2]);
  assert.equal(facets.filter(row => matchesBusinessFilters(row, selected)).length, results.length);
  assert.deepEqual(selected.category, ["Xidmətlər", "Nəqliyyat"]);
  assert.ok(!config.fields.find(field => field.key === "category")?.options.includes("Gizli"));
  assert.equal(businessDirectory(businesses, { category: "Nəqliyyat", delivery: "Çatdırılma var" }).results.length, 0);
  assert.deepEqual(businessDirectory(businesses, { daily: "Hər gün işləyir" }).results.map(row => row.id), [2]);
});

test("F208 reset preserves the query and sorting does not mutate source order", () => {
  const { selected, results, title } = businessDirectory(businesses, { title: "Bakı", sort: "newest", category: ["Nəqliyyat", "Xidmətlər"] });
  assert.deepEqual(results.map(row => row.id), [3, 2, 1]);
  assert.deepEqual(businesses.map(row => row.id), [1, 2, 3, 4, 5]);
  assert.equal(new URL(businessDirectoryHref(title, selected), "https://axtar.az").searchParams.getAll("category").length, 2);
  assert.equal(businessDirectoryHref(title, {}), "/ownerships?title=Bak%C4%B1");
  assert.equal(businessDirectoryHref("", {}), "/ownerships");
});

test("F225 general questions show only channels belonging to the intended business", () => {
  const a = sample(1, "Eyni ad", "A", { mobile_number: "0500000000", socials: { telegram: "@example_one" } });
  const b = sample(2, "Eyni ad", "A", { mobile_number: "0550000000", socials: { telegram: "https://not-telegram.example/a" } });
  assert.deepEqual(businessQuestionChannels(a).map(item => [item.businessId, item.href]),
    [[1, "https://t.me/example_one"]]);
  assert.deepEqual(businessQuestionChannels(b).map(item => [item.businessId, item.href]), []);
  assert.deepEqual(businessQuestionChannels({ id: 4 }), []);
  assert.deepEqual(businessQuestionChannels({ id: 0, socials: { telegram: "@example_one" } }), []);
});

test("F236 only unique, valid weekday IDs are kept in the same order on create and edit", () => {
  assert.deepEqual(businessDays(["7", 4, 1, "4", 5.2, 0, 8]), [1, 4, 7]);
  assert.deepEqual(businessDays([]), []);
});

test("F237 a complete primary phone round-trips with the country code and rejects extra text", () => {
  for (const value of ["+994 50 000 00 00", "(050) 000-00-00", "500000000"]) assert.equal(businessPhoneNumber(value), "994500000000");
  for (const value of ["05000000000", "+550000000", "502abc000000", "055", "", "0500000000 / 0550000000"]) assert.equal(businessPhoneNumber(value), undefined);
});

test("About text stays searchable and an exact business name outranks an incidental mention", () => {
  const directory = [
    sample(10, "Təlim", "Təhsil", { description: "AveoAcademy və intellektual öyrənmə sistemi" }),
    sample(11, "AveoAcademy", "Təhsil"),
  ];
  assert.deepEqual(businessDirectory(directory, { title: "AveoAcademy" }).results.map(item => item.id), [11, 10]);
  assert.deepEqual(businessDirectory(directory, { title: "öyrənmə sistemi" }).results.map(item => item.id), [10]);
});

test("local business cards keep distinct links and searchable categories without exposing API drafts", () => {
  const drafts: LocalPreview[] = [
    { business: sample(0, "Birlik İş Adamları Cəmiyyəti", "", { status: "draft", category: servicesCategory }),
      profile: "birlik" },
    { business: sample(0, "TEDU.az", "", { status: "draft", category: servicesCategory }),
      profile: "tedu" },
  ];
  const source = [sample(6, "AveoAcademy", "Təhsil", { level: "premium" }), sample(7, "Gizli", "", { status: "draft", category: servicesCategory })];
  assert.deepEqual(businessDirectory(source, {}).results.map(item => item.id), [6]);
  const { cards, facets } = businessDirectory(source, {}, drafts);
  assert.deepEqual(cards.map(item => item.preview?.profile ?? item.business.id), [6, "birlik", "tedu"]);
  assert.equal(facets.length, 3);
  for (const query of [{ category: "Xidmətlər" }, { title: "Xidmətlər" }]) {
    const matches = businessDirectory(source, query, drafts);
    assert.deepEqual(matches.cards.map(card => card.preview?.profile), drafts.map(item => item.profile));
  }
  for (const preview of drafts) {
    const matches = businessDirectory(source, { title: preview.business.title, category: "Xidmətlər" }, drafts);
    assert.deepEqual(matches.cards.map(card => card.preview?.profile), [preview.profile]);
  }
  assert.deepEqual(unpublishedPreviews([sample(8, "TEDU.AZ", "")], drafts), [drafts[0]]);
  assert.deepEqual(unpublishedPreviews([sample(9, "Birlik", "", { subdomain: "birlik" })], drafts), [drafts[1]]);
});

test("business cards show the configured services for each profile, even when both drafts have ID zero", () => {
  assert.deepEqual(businessCardIcons(0, "birlik"), { delivery: false, payment: false });
  assert.deepEqual(businessCardIcons(0, "tedu"), { delivery: false, payment: true });
  assert.deepEqual(businessCardIcons(7, undefined, "birlik"), { delivery: false, payment: false });
  assert.deepEqual(businessCardIcons(9, undefined, "Gentense"), { delivery: false, payment: false });
});

test("published cards hide delivery for AveoAcademy, TEDU.az and Gentense, and both services for Birlik", () => {
  assert.deepEqual(businessCardIcons(6), { delivery: false, payment: true });
  assert.deepEqual(businessCardIcons(7), { delivery: false, payment: false });
  assert.deepEqual(businessCardIcons(8), { delivery: false, payment: true });
  assert.deepEqual(businessCardIcons(9), { delivery: false, payment: true });
  assert.deepEqual(businessCardIcons(1), { delivery: true, payment: true });
});
