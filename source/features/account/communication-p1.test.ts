import test from "node:test";
import assert from "node:assert/strict";
import { mapConversation, mapMessage } from "../messages/api";
import { blockState, changedRecipient, listingUpdate, matchesRecipient, mergeHistory, socketReceipt, unreadTarget } from "../messages/discussion";
import { filterConversations } from "../messages/conversation-filters";
import { loadFilteredPages, loadPages } from "../messages/paged-results";
import { mapTicket, ticketStatusUpdate } from "../support/api";
import { initialTicketFilters, filterTickets } from "../support/ticket-filters";
import { legacyFavoriteIds, normalizeFavoriteIds, pendingLegacyIds } from "../favorites/types";
import { visibleInPanel } from "../notifications/visibility";
import { mapNotification, mergeNotifications } from "../notifications/api";
import { profileRequest } from "./profile-change";

test("F226 F304 cached product threads reject changed owners and inactive listings", () => {
  const product = { id: 55, ownership_id: 6, price: 75, price_before: 90 };
  const row = mapConversation({ id: 9, product_params: product, created_by_id: 4 });
  assert.ok(matchesRecipient(row, 4, 55, 6));
  assert.equal(matchesRecipient(row, 4, 55), false);
  assert.equal(matchesRecipient(row, 4, 55, 5), false);
  assert.equal(matchesRecipient(row, 7, 55, 6), false);
  assert.equal(matchesRecipient({ ...row, inactive: true }, 4, 55, 6), false);
  assert.equal(changedRecipient(row, { ...product, ownership_id: null }), true);
  assert.equal(changedRecipient(row, { ...product, id: 54 }), true);
  assert.equal(listingUpdate(row, { price: 75 }).previousPrice, "90 ₼");
  assert.equal(listingUpdate(row, { price: 66 }).previousPrice, undefined);
  assert.equal(listingUpdate(row, { price: 0 }).listingPrice, "0 ₼");
  assert.equal(listingUpdate(row, { status: " DELETED " }).inactive, true);
  assert.equal(listingUpdate(row, { active: "0" }).inactive, true);
});

test("F244 F245 F246 scoped search, type and tab constrain counts before sort", async () => {
  const all = await loadPages(async page => ({
    rows: [mapConversation({ id: page, first_name: page === 1 ? "Araz" : "İlqar",
      product_params: { title: "İlqar" }, starred: 1, not_seen: page === 3 ? 1 : 0,
      message: { created_at: "2026-01-01" }, owner: page !== 2 })],
    lastPage: 3, total: 3,
  }), 1, true, new AbortController().signal);
  const filter = { tab: "mine", type: "ad", scope: "person", search: "ilqar", sort: "oldest",
    unread: false, favorite: false } as const;
  const ids = new Set([1,2,3]);
  const result = filterConversations(all.rows, ids, filter);
  assert.deepEqual(result.visible.map(row => row.id), [3]);
  assert.equal(result.favorite, 1);
  assert.equal(result.unread, 1);
  assert.equal(filterConversations(all.rows, ids, { ...filter, type: "business" }).favorite, 0);
  assert.deepEqual(filterConversations(all.rows, ids, { ...filter, scope: "title" }).visible.map(row => row.id), [1,3]);
  const incomplete = await loadPages(async () => ({rows: [{id: 4}, {id:4}], total: 2, lastPage: 1}), 1, true, new AbortController().signal);
  assert.equal(incomplete.complete, false);
  assert.equal(incomplete.rows.length, 1);
});

test("F250 F303 a receipt belongs to one outgoing message in the selected thread", () => {
  const rows = [mapMessage({id: 6, owner: "1", status: "delivered", seen_at: "0"}), mapMessage({id: 7, owner: 0, seen: 0})];
  const receipt = {action: "seen", meta_id: 3, message_id: 6, seen_at: "2026-12-10T10:00:00Z"};
  assert.equal(rows[0].receipt, "delivered");
  assert.equal(rows[1].unread, true);
  assert.equal(socketReceipt(4, receipt, rows), rows);
  assert.equal(socketReceipt(3, {...receipt,seen_at:null}, rows), rows);
  const updated = mergeHistory(socketReceipt(3, receipt, rows), rows);
  assert.equal(updated[0].readAt, receipt.seen_at);
  assert.equal(updated[1].unread, true);
  assert.equal(unreadTarget({first_unread_id: true,first_unread_page: 3},4),undefined);
  assert.deepEqual(unreadTarget({first_unread_message_id:"7",first_unread_message_page:"3"},4),{id:7,page:3});
});

test("F252 F253 opponent block survives own unblock and delete permission stays scoped", () => {
  assert.deepEqual(blockState({blocked_by_me:"0",blocked_by_opponent:"1"}), {blockedByMe:false,blocked:true});
  assert.deepEqual(blockState({blocked_by_me:0,blocked_by_opponent:0}), {blockedByMe:false,blocked:false});
  assert.equal(mapConversation({id:1,owner:"0"}).canDelete,false);
  assert.equal(mapConversation({id:1,owner:true}).canDelete,true);
});

test("F257 F320 F322 ticket activity stays separate from reply and status timestamps on refresh", () => {
  const answered = mapTicket({id:1,status:"answered",status_changed_at:"2026-01-01",replies_count:2, unread:1})!;
  const comment = mapTicket({id:1,status:"answered",updated_at:"2026-01-03",
    last_message:{author_type:"admin",ticket_id:2,created_at:"2026-01-03"}})!;
  assert.equal(comment.lastReplyAt, undefined);
  assert.equal(ticketStatusUpdate(answered,comment).statusChangedAt, "2026-01-01");
  assert.equal(ticketStatusUpdate(answered,{status:"closed"}).statusChangedAt, undefined);
  assert.equal(answered.replyCount, 2);
  const filters = {...initialTicketFilters, status:"answered", unread:true, order:"newest"};
  assert.deepEqual(filterTickets([{...answered,id:4},answered],filters).map(row=>row.id),[1,4]);
});

test("F281 proposed contacts leave the effective email and phone intact", () => {
  const current = {name:"Araz",last_name:"",email:"old@example.test",mobile_number:"0501234567"};
  const next = profileRequest(current, {...current,email:"new@example.test",mobile_number:"(050) 123-45-67"});
  assert.deepEqual(next.contacts, ["email"]);
  assert.equal(current.email,"old@example.test");
  assert.doesNotMatch(next.message,/old@example/);
});

test("F291 cookie capacity cannot truncate remaining guest favorites", () => {
  const old = legacyFavoriteIds([...Array.from({length:105},(_,i)=>i+1),1,0,false]);
  assert.equal(old.length,105);
  assert.deepEqual(pendingLegacyIds(old,old,normalizeFavoriteIds(old)),[1,2,3,4,5]);
});

test("F317 late visibility events are rejected outside the scroller and viewport", () => {
  const panel = {top:10,left:5,bottom:100,right:80};
  assert.ok(visibleInPanel(panel,panel,120,120));
  assert.equal(visibleInPanel({...panel,top:60},panel,120,55),false);
  assert.equal(visibleInPanel({...panel,top:101,bottom:120},panel,120,120),false);
  assert.equal(mapNotification({id:1,seen_at:"0"})?.seen,false);
});

test("F244 F245 F246 F320 inboxes above eight pages expose every page once in either direction", async () => {
  const signal = new AbortController().signal;
  const load = async (page: number) => ({
    rows: [mapTicket({id:page,status:page===17?"answered":"open",unread:page===17?1:0})!],
    lastPage: 17, total: 17,
  });
  for (const reverse of [false,true]) {
    const rows: number[] = [];
    for (let group=1;group<=3;group++) {
      const result = await loadFilteredPages(load, group, true, signal, reverse);
      assert.equal(result.complete,false);
      assert.equal(result.total, undefined);
      assert.equal(result.lastPage,3);
      assert.ok(result.rows.length<=8);
      if ((reverse && group===1) || (!reverse && group===3)) {
        assert.deepEqual(filterTickets(result.rows,{...initialTicketFilters,status:"answered",unread:true}).map(row=>row.id),[17]);
      }
      rows.push(...result.rows.map(row=>row.id));
    }
    assert.deepEqual(rows.sort((a,b)=>a-b), Array.from({length:17},(_,index)=>index+1));
  }
  const normal = await loadFilteredPages(load, 16, false, signal);
  assert.equal(normal.lastPage,17);
  assert.equal(normal.rows[0].id,16);
});

test("F245 F320 inconsistent groups and abandoned filters stop without reporting a total", async () => {
  const controller = new AbortController();
  const load = async (page: number) => ({rows:[{id:page}], lastPage:10,total:page===10?9:10});
  await assert.rejects(loadFilteredPages(load,2,true,controller.signal),/dəyişdi/);
  await assert.rejects(loadFilteredPages(async page => {
    if(page===2) controller.abort();
    return load(page);
  },1,true,controller.signal),{name:"AbortError"});
});

test("F317 overlapping history and late socket events cannot erase a confirmed read", () => {
  const unread=mapNotification({id:4,seen:0})!;
  const seen=mapNotification({id:4,seen:1})!;
  const next=mapNotification({id:5,seen:0})!;
  assert.deepEqual(mergeNotifications([seen,next],[unread,unread]),[seen,next]);
  assert.deepEqual(mergeNotifications([unread],[next,seen]),[seen,next]);
  const bounds={top:0,bottom:100,left:0,right:100};
  assert.equal(visibleInPanel(bounds,bounds,100,9),false);
  assert.equal(visibleInPanel(bounds,bounds,100,10),true);
});
