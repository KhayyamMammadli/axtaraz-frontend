import assert from "node:assert/strict";
import test from "node:test";
import { postGallery, postInfo, postTags, type BlogPost } from "./api";

const post: BlogPost = { id: 1, title: "Bələdçi", slug: "beledci" };

test("view count is independent of related listings", () => {
  assert.equal(postInfo({ ...post, view_count: 118 }).related, 0);
  const related_products = [{ id: 2 }, { id: 2 }, { id: 3 }];
  assert.equal(postInfo({ ...post, related_products }).related, 2);
  assert.equal(postInfo({ ...post, related_products, related_products_count: 0 }).related, 0);
});

test("reading time excludes markup and prefers the business byline", () => {
  const info = postInfo({
    ...post, description: "<p>" + "Şəhər ".repeat(200) + "&nbsp;</p>",
    ownership: { title: "Mağaza", logo: "logo.jpg" },
    created_by: { id: 1, name: "Aysel" }, created_at: "2026-01-02 01:30:00",
  });
  assert.equal(info.minutes, 1);
  assert.equal(info.author, "Mağaza");
  assert.equal(info.date, "02.01.2026");
  assert.equal(postInfo(post).minutes, 0);
});

test("gallery merges image sources and excludes duplicate and cover images", () => {
  assert.deepEqual(postGallery({
    ...post, attachment: "cover.jpg", gallery: [], images_full: ["a.jpg"],
    images: ["cover.jpg", { url: "a.jpg" }, { image_full: "b.jpg" }],
  }), ["a.jpg", "b.jpg"]);
});

test("F024 F051 F058 count only reachable links if supplied, preserve tags and specific category", () => {
  const rows = Array.from({ length:5 },(_,i)=>({id:i+1,id_slug:"test-"+i,title:"Elan"}));
  for (const size of [0,1,5]) {
    const links = rows.slice(0,size);
    assert.equal(postInfo({...post,related_products:links}).related,size);
  }
  assert.equal(postInfo({...post,related_products:[...rows,rows[0],{id:8},{id:9,id_slug:"expired",status:"expired"}]}).related,5);
  assert.equal(postInfo({...post,category:"A",subcategory:{title:"B"}}).category,"B");
  assert.deepEqual(postTags({...post,tags:[" #Təlim","təlim",{title:"Kurs"}]}),["Təlim","Kurs"]);
});
