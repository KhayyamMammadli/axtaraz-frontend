import { test } from "node:test";
import assert from "node:assert/strict";
import { businessEntry, firstGroup, isGlobalQuery, postEntry, previewEntry, rankEntries } from "./universal-search";
import type { Ownership } from "../ownerships/api";
import type { BlogPost } from "../posts/api";

const profile: Ownership = {
  id: 3, title: "AveoAcademy", status: "active", recommended: true, level: "premium",
  description: "<p>İntellektual Öyrənmə Sistemi</p>", slogan: "Korporativ təlimlər",
  category: { id: 4, title: "Təhsil" }, mobile_number: "+994501234567",
};
const post: BlogPost = {
  id: 8, slug: "pmp", title: "PMP sertifikatı necə alınır?", description: "<p>İmtahana hazırlıq</p>",
  category: "Təhsil", created_by: { id: 2, name: "İlqar" }, tags: ["#layihə"],
};

test("Business title beats service and about matches. Phone numbers are not searchable.", () => {
  const profiles = [{ ...profile, id: 1, title: "Mərkəz", description: "AveoAcademy" },
    { ...profile, id: 2, title: "Təlim", slogan: "AveoAcademy" }, profile];
  assert.deepEqual(rankEntries(profiles, "AveoAcademy", businessEntry, "businesses").map(hit => hit.item.id), [3, 2, 1]);
  for (const query of ["Aveo Academy", "intellektual oyrenme sistemi", "Təhsil", "korporativ təlim"]) {
    assert.equal(rankEntries([profile], query, item => previewEntry(businessEntry(item)), "businesses").length, 1);
  }
  assert.equal(rankEntries([profile], "994501234567", businessEntry, "businesses").length, 0);
});

test("Blog headings, body, author, topic and tags route to the article", () => {
  for (const query of ["PMP", "imtahana", "ilqar", "Təhsil", "layihe", "PMP sertifikatı necə əldə etmək olar?"]) {
    const [hit] = rankEntries([post], query, postEntry, "posts");
    assert.equal(postEntry(hit.item).href, "/post/pmp");
  }
  assert.deepEqual(rankEntries([post], "PMP traktor", postEntry, "posts"), []);
});

test("Listing intent and scoped filters exclude unrelated businesses and blogs", () => {
  for (const query of ["category=79", "photo=a", "location=Bakı", "price_from=5", "metro=28", "sort=cheap"]) {
    assert.equal(isGlobalQuery("AveoAcademy", new URLSearchParams(query)), false);
  }
  assert.equal(isGlobalQuery("axtarılır traktor", new URLSearchParams()), false);
  assert.equal(isGlobalQuery("JBL", new URLSearchParams("section=posts&title=JBL")), true);
  assert.equal(firstGroup("JBL Flip 6", 4, 12), "listings");
  assert.equal(firstGroup("AveoAcademy", 100, 12), "businesses");
  assert.equal(firstGroup("PMP necə alınır?", 12, 12), "posts");
});

test("F086 preview never turns a street or a rejected location into a city", () => {
  const item = {id: 1, title: "Mərkəz", address: "Xətai küçəsi", level: "start", recommended: false, status: "active"};
  assert.equal(businessEntry(item).detail, "");
  assert.equal(businessEntry({...item, city: {id: 1, title: "Bakı", verified: false}}).detail, "");
  assert.equal(businessEntry({...item, city: {id: 1, title: " Bakı "}}).detail, "Bakı");
});

test("Business and article labels help route queries without being required in the title", () => {
  for (const query of ["biznes Aveo Academy", "AveoAcademy mağazası"]) {
    const [match] = rankEntries([profile], query, businessEntry, "businesses");
    assert.equal(match.score, 100);
  }
  for (const query of ["blog PMP", "məqalə imtahana hazırlıq"]) {
    assert.equal(rankEntries([post], query, postEntry, "posts").length, 1);
  }
  assert.deepEqual(rankEntries([profile], "mağaza traktor", businessEntry, "businesses"), []);
});

test("Search previews describe services without borrowing another business's activity", () => {
  const service = { ...profile, category: { id: 4, title: "Xidmətlər" } };
  assert.equal(businessEntry({ ...service, id: 6, subdomain: "aveoacademy" }).detail, "Təlim mərkəzi");
  assert.equal(businessEntry({ ...service, id: 7, subdomain: "birlik" }).detail, "Sahibkarlar birliyi");
  assert.equal(businessEntry({ ...service, id: 8, subdomain: "teduaz" }).detail, "Təhsil platforması");
  assert.equal(businessEntry({ ...service, id: 8, subdomain: "other" }).detail, service.slogan);
  assert.equal(businessEntry({ ...service, slogan: null }).detail, "Xidmətlər");
});
