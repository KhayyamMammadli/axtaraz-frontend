import assert from "node:assert/strict";
import test from "node:test";
import { feedbackKey, saveFeedback } from "../posts/helpfulness";
import { authorPosts, ownerPosts, publicationLabel, publicPostLink, visibleBusinesses } from "./author-content";

test("F055 each reader and article gets a single durable browser selection", () => {
  const entries = new Map<string,string>();
  const storage = {
    getItem: (key:string) => entries.get(key) ?? null,
    setItem: (key:string, value:string) => { entries.set(key, value); },
    removeItem: (key:string) => { entries.delete(key); },
  };
  const key = feedbackKey(5, 7)!;
  saveFeedback(storage, key, true);
  saveFeedback(storage, key, true);
  assert.equal(entries.size, 1);
  assert.equal(storage.getItem(feedbackKey(5, 7)!), "1");
  assert.equal(storage.getItem(feedbackKey(5, 8)!), null);
  assert.equal(storage.getItem(feedbackKey(6, 7)!), null);
  assert.equal(storage.getItem(feedbackKey(5)!), null);
  saveFeedback(storage, key, false);
  assert.equal(entries.size, 0);
  assert.equal(feedbackKey(0), null);
});

test("F055 do not acknowledge a write denied or ignored by the browser", () => {
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  assert.throws(()=>saveFeedback(storage,"post-1",true));
  assert.throws(()=>saveFeedback({...storage,setItem(){throw new Error("Quota");}},"post-1",true));
});

test("F064 ranked subset is distinct from total and never filled with demo rows", () => {
  const post = {id:44, title:"Fikir", status:"active",slug:"fikir",views:8,image:null,favorites:0};
  const result = authorPosts({ total:9, top:[post,post] });
  assert.equal(result.total,9);
  assert.deepEqual(result.items,[post]);
  assert.equal(publicPostLink(post), "/post/fikir");
  assert.equal(publicPostLink({...post,status:"pending"}),null);
  assert.equal(publicPostLink({...post,slug:null}),null);
  assert.equal(publicPostLink({...post,slug:".."}),null);
  assert.deepEqual(authorPosts({total:0, top:[]}),{total:0,items:[]});
  for (const value of [null,{}, {total:0,top:[post]}, {total:1,top:[{id:1}]}]) assert.throws(()=>authorPosts(value));
});

test("F243 local hide leaves authoritative list intact and is fully reversible", () => {
  const rows=Object.freeze([{id:1},{id:2}]);
  assert.deepEqual(visibleBusinesses(rows,new Set([1])),[{id:2}]);
  assert.deepEqual(visibleBusinesses(rows,new Set([1,2])),[]);
  assert.deepEqual(visibleBusinesses(rows,new Set()),rows);
  assert.equal(rows.length,2);
});

test("Owner list includes pending and unranked posts, without HTML or private author information", () => {
  const post = { id: 7, title: "Məqalə", status: "pending", description: "<p>test</p>", created_by: { id: 1 },
    view_count: "0", attachment: "/test.jpg", slug: "test", created_at: "2026-01-01" };
  assert.deepEqual(ownerPosts([post]), [{ id:7, title:"Məqalə", status:"pending", views:0, image:"/test.jpg", slug:"test", created_at:"2026-01-01" }]);
  assert.deepEqual(ownerPosts([]), []);
  assert.equal(ownerPosts([{ ...post, view_count: null }])[0].views,null);
  assert.throws(() => ownerPosts([{...post,id:0}]));
  assert.equal(publicationLabel("banned"), "İmtina edilib");
  assert.notEqual(publicationLabel("rework"), publicationLabel("pending"));
});
