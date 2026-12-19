import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { getReaderPosts, getPostBySlug, postInfo } from "./api";
import { postDirectory } from "./filter-config";
import { withLocalGuides } from "./local-guides";
import { postEntry, rankEntries } from "../search/universal-search";
import { guideDesign } from "./guide-cover";
import atlas from "../../components/catalog-photo-index.json";

const fixture = { id:7, slug:"asdsad", title:"asdsad" };
const real = { id:10, slug:"ev", title:"Mənzil axtarışım" };

test("Only exact test entries are hidden in local reading views, real and edited posts survive", async t => {
  const previous = process.env.AXTAR_LOCAL_SAMPLES;
  t.after(() => { if (previous === undefined) delete process.env.AXTAR_LOCAL_SAMPLES; else process.env.AXTAR_LOCAL_SAMPLES = previous; });
  const rows = [fixture, real, { ...fixture, id:80 }];
  t.mock.method(globalThis,"fetch",async () => Response.json({ data:rows }));
  process.env.AXTAR_LOCAL_SAMPLES = "0";
  assert.deepEqual(await getReaderPosts(),rows);
  assert.equal(withLocalGuides(rows), rows);
  if (process.env.NODE_ENV !== "development") return;
  process.env.AXTAR_LOCAL_SAMPLES = "1";
  assert.deepEqual((await getReaderPosts()).filter(item => item.id > 0), rows.slice(1));
  const edited = { ...fixture, title:"Təzə yazı" };
  assert.ok(withLocalGuides([edited]).includes(edited));
});

test("Local guides share home, filtered directory, search and detail content, without posting sample IDs", { skip:process.env.NODE_ENV !== "development" || process.env.AXTAR_LOCAL_SAMPLES === "0" }, async t => {
  const calls = t.mock.method(globalThis,"fetch",async () => Response.json({ data:[fixture,real] }));
  const articles = await getReaderPosts();
  const home = withLocalGuides([fixture]);
  assert.equal(home.length,4);
  assert.deepEqual(articles.slice(0,4),home);
  for (const article of home) {
    assert.ok(article.id < 0 && article.localGuide);
    assert.deepEqual(await getPostBySlug(article.slug), article);
    assert.ok(postInfo(article).minutes && article.description!.length > 900);
    assert.equal(postDirectory(articles,{ postCategory:postInfo(article).category }).results[0].id,article.id);
    const design = guideDesign[article.localGuide];
    assert.match(design.href,/^\/(full-search|ad\/create|ownerships|own\/)/);
    for (const photo of design.photos) assert.ok(existsSync("public" + atlas[photo].file));
  }
  assert.equal(calls.mock.callCount(),1);
  assert.equal(rankEntries(articles,"Excel",postEntry,"posts")[0].item.localGuide,"course");
});
