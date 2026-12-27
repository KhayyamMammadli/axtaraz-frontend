import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PageLayers } from "./page-layers";
import { pageHtml, pageUrl } from "./page-content";

test("editor formatting and navigable links are preserved", () => {
  const content = pageHtml('<p style="text-align:center"><strong>Qaydalar</strong> <a target="_blank" href="/help">Ətraflı</a></p>');
  assert.match(content, /text-align:center/);
  assert.match(content, /<strong>Qaydalar<\/strong>/);
  assert.match(content, /href="\/help"/);
  assert.match(content, /rel="noopener noreferrer"/);
  assert.equal(pageUrl("tel:+123", "link"), "tel:+123");
  assert.equal(pageUrl("mailto:test@example.org", "link"), "mailto:test@example.org");
});

test("untrusted page content is limited to allowed elements, attributes and URLs", () => {
  const html = pageHtml('<p style="position:fixed" onclick="test()">Salam<script>test()</script><img src="/logo.png" onerror="test()"><iframe src="/other"></iframe></p>');
  assert.match(html, /Salam/);
  assert.match(html, /src="\/logo.png"/);
  assert.doesNotMatch(html, /script|iframe|fixed|onclick|onerror/);
  for (const url of ["javascript:void(0)", "data:text/plain,test", "//example.org", "https://user@example.org", "file:///test"]) {
    assert.equal(pageUrl(url, "link"), undefined);
    assert.equal(pageUrl(url, "media"), undefined);
  }
});

test("both current and legacy text blocks render safely and invalid media is skipped", () => {
  const html = renderToStaticMarkup(createElement(PageLayers, { layers: [
    { type: "text", content: { text: "<b>Ad</b>" } },
    { type: "text", content: { html: "<b>Uyğun</b>" } },
    { type: "image", content: { images: [null, "/logo.jpg", "tel:123"] } },
    { type: "button", content: { label: "Bad link", url: "data:text/plain,Hello" } },
    { type: "video", content: { url: "https://youtu.be/abcdef" } },
  ] }));
  assert.match(html, /&lt;b&gt;Ad&lt;\/b&gt;/);
  assert.match(html, /<b>Uyğun<\/b>/);
  assert.match(html, /src="\/logo.jpg"/);
  assert.match(html, /www.youtube.com\/embed\/abcdef/);
  assert.doesNotMatch(html, /tel:|Bad link/);
});

test("video layers identify the provider by host and keep other files as direct videos", () => {
  const layers = ["https://vimeo.com/12345", "https://www.youtube.com/shorts/abc123", "/files/youtu.be/sample.mp4"]
    .map(url => ({ type: "video", content: { url } }));
  const html = renderToStaticMarkup(createElement(PageLayers, { layers }));
  assert.match(html, /player\.vimeo\.com\/video\/12345/);
  assert.match(html, /www\.youtube\.com\/embed\/abc123/);
  assert.match(html, /<video[^>]*src="\/files\/youtu\.be\/sample\.mp4"/);
});
