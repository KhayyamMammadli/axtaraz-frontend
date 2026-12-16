import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ListingTypeBadge } from "./listing-type-badge";

test("wanted badges paint independently without loading the site logo", () => {
  const html = renderToStaticMarkup(
    createElement("div", null, createElement(ListingTypeBadge, { label: "AXTARILIR" }), createElement(ListingTypeBadge, { label: "AXTARILIR" })),
  );
  const marks = html.match(/<svg\b.*?<\/svg>/g) ?? [];
  assert.equal(marks.length, 2);
  const ids = new Set<string>();
  for (const mark of marks) {
    assert.match(mark, /aria-label="Axtarılır"/);
    assert.doesNotMatch(mark, /href=/i);
    assert.match(mark, /<path .*?d="M/);
    const id = mark.match(/<clipPath id="([^"]+)"/)?.[1];
    assert.ok(id && mark.includes(`url(#${id})`));
    ids.add(id);
  }
  assert.equal(ids.size, marks.length);
});

test("lost badges reuse the wordmark style and unrelated labels stay plain", () => {
  const render = (label: string) => renderToStaticMarkup(createElement(ListingTypeBadge, { label }));
  assert.match(render("İTKİN"), /aria-label="İtkin"/);
  assert.equal(render("Sınaq elanı"), "<span>Sınaq elanı</span>");
});
