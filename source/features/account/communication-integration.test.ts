import { filterTickets, initialTicketFilters } from "../support/ticket-filters";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mapConversation, mapMessage } from "../messages/api";
import { compareActivity, listingContext, mergeHistory, unreadTarget, verifiedRecipient } from "../messages/discussion";
import { loadPages, maxLocalPages, readPage } from "../messages/paged-results";
import { visibleUnreadIds } from "../notifications/visibility";
import { mapNotification } from "../notifications/api";
import { mapTicket } from "../support/api";
import { pendingLegacyIds } from "../favorites/types";
import { loginDestination } from "../auth/login-destination";
import { profileRequest } from "./profile-change";

test("F225 F226 business-specific chat preserves login context and fails closed on seller change", () => {
  const url = "/messages?product_id=17&product_slug=test-17&ownership_id=3";
  assert.equal(loginDestination(url), url);
  const detail = { active: true, listing: { id: "17", seller: { id: 3, href: "/ownerships/3" } } };
  assert.ok(verifiedRecipient(17, "3", detail));
  assert.equal(verifiedRecipient(17, "3", { ...detail, active: false }), false);
  assert.equal(verifiedRecipient(18, "3", detail), false);
  assert.equal(verifiedRecipient(17, "4", detail), false);
  assert.equal(verifiedRecipient(17, "3", null), false);
  assert.equal(verifiedRecipient(17, "3", { ...detail, listing: { id: "17", seller: { id: 3, href: "/seller/3" } } }), false);
  assert.equal(mapConversation({id:1, ownership_id:7}).type, "business");
});

test("F244 F245 F320 bounded filtering includes page three, deduplicates, handles cancellation and huge inboxes", async () => {
  const fetchPage = async (page: number) => readPage({ data:[{id:page}, {id:1}],meta:{last_page:3} }, mapTicket);
  const signal = new AbortController().signal;
  const all = await loadPages(fetchPage, 1, true, signal);
  assert.deepEqual(all.rows.map(item => item.id), [1,2,3]);
  assert.equal(all.total, 3);
  assert.equal(all.lastPage, 1);
  const page = await loadPages(fetchPage, 2, false, signal);
  assert.equal(page.lastPage, 3);
  assert.equal(page.complete, false);
  const limited = await loadPages(async n => ({ rows:[{id:n}],lastPage:maxLocalPages+1,total:109 }), 2, true, signal);
  assert.equal(limited.complete,false);
  assert.equal(limited.total,109);
  assert.deepEqual(limited.rows,[{id:2}]);
  await assert.rejects(loadPages(fetchPage,1,true,AbortSignal.abort()));
  assert.throws(()=>readPage({meta:{}},mapTicket));
});

test("F246 chronological order is stable and does not move unread ahead of older results", () => {
  const rows = [mapConversation({id:7, message:{id:30,created_at:"2026-05-01"}}),
    mapConversation({id:8, not_seen:1,message:{id:31,created_at:"2026-05-03"}}),
    mapConversation({id:4, message:{id:30,created_at:"2026-05-01"}})];
  assert.deepEqual(rows.sort((a,b)=>compareActivity(a,b,true)).map(r=>r.id),[4,7,8]);
  assert.deepEqual(rows.sort((a,b)=>compareActivity(a,b,false)).map(r=>r.id),[8,7,4]);
});

test("F250 F303 history and receipts stay consistent when pages overlap", () => {
  const sent = mapMessage({id:3,owner:true,status:"delivered",read_at:"invalid"});
  const seen = mapMessage({id:3,owner:true,seen_at:"2026-12-13T10:31:24Z"});
  const before = mapMessage({id:1,owner:false,is_seen:"0"});
  assert.equal(sent.receipt,"delivered");
  assert.equal(sent.readAt,undefined);
  assert.equal(before.unread,true);
  const merged = mergeHistory([seen],[before,sent]);
  assert.equal(merged.length,2);
  assert.equal(merged[1].readAt,seen.readAt);
  assert.equal(merged[1].receipt,"read");
  assert.deepEqual(unreadTarget({first_unread_id:1,first_unread_page:4},6),{id:1,page:4});
  assert.equal(unreadTarget({first_unread_id:1,first_unread_page:4},2),undefined);
});

test("F304 listing status and previous price are explicit", () => {
  assert.equal(listingContext({price:20}).previousPrice,undefined);
  assert.equal(listingContext({price:20,price_before:20}).previousPrice,undefined);
  assert.equal(listingContext({price:20,price_before:25}).previousPrice,"25 ₼");
  assert.equal(listingContext({status:"deleted"}).inactive,true);
  assert.equal(listingContext({status:"sold"}).inactive,true);
  assert.equal(listingContext({trashed:"0"}).inactive,false);
});

test("F257 F322 reply, close and activity fields remain independent", () => {
  const closed = mapTicket({id:1,closed_at:"2026-01-05",updated_at:"2026-01-06",status:"closed",replies_count:"0"});
  assert.equal(closed?.statusChangedAt,"2026-01-05");
  assert.equal(closed?.replyCount,0);
  assert.equal(closed?.lastReplyAt,undefined);
  assert.equal(mapTicket({id:2,last_reply_at:"invalid",last_message:{author_type:"admin",created_at:"2026-04-03"}})?.lastReplyAt,"2026-04-03");
  assert.equal(mapTicket({id:3,replies_count:-1,updated_at:"2026-01-05"})?.replyCount,undefined);
});

test("F317 only acknowledge visible unseen history and live notices on active tabs", () => {
  const unseen = new Set([1,2,3,4]);
  const pending = new Set([3]);
  const rows = [1,2,3,4,5,1].map(id=>({id,visible:id!==2,ratio:id===4 ? 0.05 : 1}));
  assert.deepEqual(visibleUnreadIds(rows, unseen, pending, true), []);
  assert.deepEqual(visibleUnreadIds(rows, unseen, pending, false), [1]);
  assert.equal(mapNotification({id:1,seen:"1"})?.seen, true);
});

test("F281 F282 support draft includes only changed and validated values", () => {
  const base = {name:"Araz",last_name:"Məmmədov",email:"",mobile_number:"+994501234567"};
  assert.equal(profileRequest(base,{...base,mobile_number:"(050) 123-45-67"}).message,"");
  assert.ok(profileRequest(base,{...base,email:"yanlış"}).errors.email);
  const result = profileRequest(base,{...base,email:"new@example.test"});
  assert.match(result.message,/new@example.test/);
  assert.doesNotMatch(result.message,/Araz|123/);
  assert.equal(loginDestination("/messages?view=support&ticket=new&topic=profile"),"/messages?view=support&ticket=new&topic=profile");
});

test("F291 legacy favorites survive partial failures and concurrent additions", () => {
  assert.deepEqual(pendingLegacyIds([1,2,3],[1,2],[1,3]),[2,3]);
  assert.deepEqual(pendingLegacyIds([1,2],[1,2],[]),[1,2]);
  assert.deepEqual(pendingLegacyIds([1,2],[1,2],[2,1]),[]);
});

test("F244 F245 F320 inconsistent paged totals and interrupted loads never claim a complete list", async () => {
  const controller = new AbortController();
  const fetchPage = async (n: number) => ({ rows: [{ id:n }], lastPage: 2, total: n + 1 });
  const result = await loadPages(fetchPage, 1, true, controller.signal);
  assert.equal(result.complete, false);
  assert.deepEqual(result.rows, [{id:1}]);
  await assert.rejects(loadPages(async n => {
    if (n === 2) controller.abort();
    return fetchPage(n);
  }, 1, true, controller.signal), {name:"AbortError"});
});

test("F246 undated conversations stay after known activity in both directions", () => {
  const dated = mapConversation({id:1,message:{id:1,created_at:"2026-01-02"}});
  const unknown = mapConversation({id:3,message:{id:2}});
  for (const oldest of [true, false]) assert(compareActivity(dated, unknown, oldest) < 0);
});

test("F250 F303 late messages never erase delivery or restore unread state", () => {
  const read = mapMessage({id:1,owner:false,seen:true});
  const old = mapMessage({id:1,owner:false,seen:false});
  const delivered = mapMessage({id:2,owner:true,status:"delivered"});
  const sent = mapMessage({id:2,owner:true});
  const rows = mergeHistory([read, delivered], [old, sent]);
  assert.equal(rows[0].unread, false);
  assert.equal(rows[1].receipt, "delivered");
});

test("F257 F320 F322 ticket status, unread and reply order combine without invented reply dates", () => {
  const rows = [
    mapTicket({id:1,status:"answered",unread:1,last_reply_at:"2026-03-02"})!,
    mapTicket({id:2,status:"answered",unread:1,updated_at:"2026-03-06"})!,
    mapTicket({id:3,status:"closed",unread:1,last_reply_at:"2026-03-04"})!,
    mapTicket({id:4,status:"answered",unread:0,last_reply_at:"2026-03-05"})!,
    mapTicket({id:5,status:"answered",unread:1,last_reply_at:"2026-03-03"})!,
  ];
  const filters = {...initialTicketFilters,status:"answered",unread:true};
  assert.deepEqual(filterTickets(rows,{...filters,order:"newest"}).map(row=>row.id), [5,1,2]);
  assert.deepEqual(filterTickets(rows,{...filters,order:"oldest"}).map(row=>row.id), [1,5,2]);
  assert.deepEqual(filterTickets(rows,initialTicketFilters).map(row=>row.id), [1,2,3,4,5]);
});
