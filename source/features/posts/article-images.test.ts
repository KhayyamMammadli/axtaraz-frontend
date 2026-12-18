import { test } from "node:test";
import assert from "node:assert/strict";
import { articleDescription, articleLayout, imageSlot, insertPhoto, plainArticle } from "./article-images";

test("a photo at the paragraph break stays inside the article and out of the gallery", () => {
  const text = "Başlanğıc\n\nSon";
  const draft = insertPhoto(text, text.indexOf("\n"));
  const description = articleDescription(draft);
  assert.equal(plainArticle(description), text);
  assert.deepEqual(articleLayout(description, ["a", "b"]), {
    blocks: [{ text: "Başlanğıc" }, { src: "a" }, { text: "Son" }], gallery: ["b"],
  });
});

test("missing pictures in restored drafts do not move gallery photos into the article", () => {
  const description = articleDescription(["A", "B", "C"].join(imageSlot));
  assert.deepEqual(articleLayout(description, ["", "second", "extra"]), {
    blocks: [{ text: "A" }, { text: "B" }, { src: "second" }, { text: "C" }], gallery: ["extra"],
  });
});

test("gallery order is independent of text image count, including existing posts", () => {
  const photos = ["one", "two", "three"];
  const original = "A\r\n\r\nB";
  assert.deepEqual(articleLayout(original, photos), { blocks: [{text:"A"}, {text:"B"}], gallery: photos });
  const description = articleDescription(imageSlot + original + imageSlot);
  const layout = articleLayout(description, photos);
  assert.deepEqual(layout.blocks, [{src:"one"}, {text:"A"}, {text:"B"}, {src:"two"}]);
  assert.deepEqual(layout.gallery, ["three"]);
  assert.deepEqual(articleLayout(plainArticle(description), ["three"]).gallery, ["three"]);
});

test("invalid or repeated photo references never render extra images", () => {
  const layout = articleLayout("[[axtar-image:1]]\n\n[[axtar-image:1]]\n\n[[axtar-image:4]]", ["one", "extra"]);
  assert.deepEqual(layout, {blocks:[{src:"one"}], gallery:["extra"]});
});
