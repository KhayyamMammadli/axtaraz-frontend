import assert from "node:assert/strict";
import { test } from "node:test";
import { extraIssue, initialForm, ownSubdomain, profileBody, profileChanges, rowsBody, scheduleBody, scheduleFor, sectionChanges, sectionLimits, type Editing } from "./business-form";
import type { OwnerSection, SectionKey } from "./page-api";

const rows: Partial<Record<SectionKey, OwnerSection["rows"]>> = {
  faq: [{ title: "Sual?", detail: "Cavab" }],
  team: [{ title: "Ad", detail: "Vəzifə", consent: true, image: "ownerships/1.webp", image_url: "https://x.az/1.webp" }],
};
const sections = Object.fromEntries(Object.entries(sectionLimits).map(([key, max]) => [key,
  { allowed: true, max, status: null, reason: null, published: [], rows: rows[key as SectionKey] ?? [] }])) as unknown as Editing["page"]["sections"];
const edit: Editing = {
  back: "/account/businesses", settings: { order: [], hidden: [] },
  page: { active: true, features: {}, sections, menu: null, home: null, areas: null, options: { delivery: true, credit: false } },
  source: {
    id: 42, title: "Sınaq", status: "active", recommended: false, level: "simple", mobile_number: "+994 50 111 22 33", description: "Mətn", slogan: "Şüar",
    work_days: ["1", "3"], active_menu_links: ["products", "gallery"], images_full: ["a.jpg", "b.jpg"], image_files: ["o/a.webp", "o/b.webp"],
    latitude: 40, longitude: 49, whatsapp: "+994501112233", subdomain: "b0123456789abcdef01234567",
  },
};
const allows = () => true;

test("an untouched form changes nothing and hides the technical address", () => {
  const form = initialForm(edit);
  assert.deepEqual(profileChanges(initialForm(edit), form), []);
  assert.deepEqual(sectionChanges(initialForm(edit), form, allows), []);
  assert.equal(form.data.subdomain, "");
  assert.equal(form.data.delivery, true);
  assert.equal(ownSubdomain("Meyve"), "meyve");
});

test("only changed fields and sections are sent for approval", () => {
  const form = initialForm(edit);
  form.data.name = "Yeni ad";
  form.pictures.gallery.reverse();
  form.blocks.jobs.push({ title: "Satıcı", detail: "Bakı", note: "", end: "2026-01-01" });
  assert.deepEqual(profileChanges(initialForm(edit), form).map(item => item.field), ["name", "gallery"]);
  assert.deepEqual(sectionChanges(initialForm(edit), form, allows), ["jobs"]);
  assert.deepEqual(sectionChanges(initialForm(edit), form, key => key !== "jobs"), []);
});

test("saved pictures keep their stored path in the rows and in the gallery", () => {
  const form = initialForm(edit);
  assert.deepEqual(form.pictures.gallery.map(item => item.id), ["o/a.webp", "o/b.webp"]);
  assert.deepEqual(rowsBody("team", form), [{ title: "Ad", detail: "Vəzifə", image: "ownerships/1.webp", consent: true }]);
  assert.equal(form.photos[0].url, "https://x.az/1.webp");
});

test("the request normalises numbers and clears empty hours", () => {
  const form = initialForm(edit);
  form.data.phone = "0501112233";
  form.data.whatsapp = "050 222 33 44";
  const body = profileBody(form, false);
  assert.equal(body.whatsapp, "+994502223344");
  assert.equal(body.work_schedule, null);
  assert.equal("social_facebook" in body, false);
  assert.equal("social_facebook" in profileBody(form, true), true);
  assert.deepEqual(scheduleBody([2], { days: { 1: ["09:00–13:00"], 2: ["09:00–12:00"] } }), { days: { 2: ["09:00–12:00"] } });
});

test("the form rejects invalid websites, overlapping hours and unfinished rows", () => {
  const form = initialForm(edit);
  assert.equal(extraIssue(form, allows, true), undefined);
  assert.ok(extraIssue({ ...form, data: { ...form.data, website: "javascript:void(0)" } }, allows, true));
  const schedule = { days: { 1: ["09:00-13:00", "12:00-16:00"], 2: ["09:00-12:00"] } };
  assert.ok(extraIssue({ ...form, days: [1], schedule }, allows, false));
  assert.deepEqual(scheduleFor([2], schedule).days, { 2: ["09:00-12:00"] });
  const team = { ...form, blocks: { ...form.blocks, team: [{ title: "Ad", detail: "Vəzifə", note: "", consent: false }] } };
  assert.ok(extraIssue(team, allows, false));
  assert.equal(extraIssue(team, key => key !== "team", false), undefined);
});
