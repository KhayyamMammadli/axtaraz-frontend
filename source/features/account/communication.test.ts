import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMobileNumber, formattedPhoneInput, maskMobileNumber, rememberRecoveryPhone, takeRecoveryPhone } from "../auth/phone";
import { loginDestination, destinationName } from "../auth/login-destination";
import { resetPasswordError } from "../auth/reset-password-validation";
import { restorePeriod } from "../auth/restore-period";
import { favoriteLocation, savedLinks, searchBookmark } from "../favorites/saved-lists";
import { mapMessage } from "../messages/api";
import { readDraft, saveDraft, matchInThread } from "../messages/thread-drafts";
import { mapTicket } from "../support/api";
import { linkLabel, notificationDay } from "../notifications/presentation";

test("F263 F265 F267 phone normalization, mask and one-use recovery hint", () => {
  for(const input of ["+994 50 123 45 67","0501234567","501234567"]) {
    const phone = formatMobileNumber(input);
    assert.equal(phone,"(050) 123-45-67");
    assert.equal(maskMobileNumber(phone),"(050) •••-••-67");
    rememberRecoveryPhone(phone);
    assert.equal(takeRecoveryPhone(),phone);
    assert.equal(takeRecoveryPhone(),"");
  }
  assert.equal(formattedPhoneInput({value:"+994501234567",selectionStart:13} as HTMLInputElement),"(050) 123-45-67");
});

test("F270 F273 approved return paths retain filters and support context", () => {
  for (const path of ["/full-search?title=x&page=5","/messages?view=support&ticket=new&product_id=17","/account/posts?page=3","/favorites?kind=posts"]) assert.equal(loginDestination(path),path);
  for (const path of ["https://invalid.test","//invalid.test","/\\invalid.test","/account/../admin","/messages?view=support&ticket=0"]) assert.equal(loginDestination(path),"/account/listings");
  assert.equal(destinationName("/messages?view=support&ticket=11"),"Dəstək");
});

test("F262 F276 F287 password confirmation and restore dates", () => {
  assert.ok(resetPasswordError("1234","1234"));
  assert.ok(resetPasswordError("12345678","12345679"));
  assert.equal(resetPasswordError("12345678","12345678"),"");
  assert.equal(restorePeriod("bad"),null);
  assert.equal(restorePeriod("2026-02-01T01:00Z",Date.parse("2026-01-31T23:00Z"))?.days,1);
  assert.equal(restorePeriod("2026-02-01T01:00Z",Date.parse("2026-02-03T23:00Z"))?.days,0);
});

test("F244 F247 F277 drafts remain isolated by account and conversation", () => {
  saveDraft("5:thread-2","Mətn");
  assert.equal(readDraft("5:thread-2"),"Mətn");
  assert.equal(readDraft("5:thread-1"),"");
  assert.equal(readDraft("6:thread-2"),"");
  saveDraft("5:thread-2","");
  assert.equal(readDraft("5:thread-2"),"");
  assert.equal(matchInThread("ŞƏKİL","şəkil"),0);
  assert.equal(matchInThread("İlqar","qar"),2);
});

test("F250 F303 absence of a read timestamp does not imply unread", () => {
  assert.equal(mapMessage({owner:false}).unread,false);
  assert.equal(mapMessage({owner:false,is_seen:false}).unread,true);
  const read=mapMessage({owner:true,read_at:"2026-01-01T10:05Z"});
  assert.equal(read.receipt,"read");
  assert.equal(read.readAt,"2026-01-01T10:05Z");
});

test("F257 F322 distinguish reply/status timestamps from generic updates", () => {
  const ticket=mapTicket({id:6,status:"closed",updated_at:"2026-01-01"});
  assert.equal(ticket?.statusChangedAt,undefined);
  assert.equal(ticket?.lastReplyAt,undefined);
  const closed=mapTicket({id:6,status:"closed",closed_at:"2026-01-02",replies_count:7});
  assert.equal(closed?.statusChangedAt,"2026-01-02");
  assert.equal(closed?.replyCount,7);
});

test("F256 F316 identify CTA and group same-day notifications", () => {
  assert.equal(linkLabel("/ad/abc-1"),"Elana bax");
  assert.equal(linkLabel("/messages?view=support&ticket=2"),"Müraciətə bax");
  assert.equal(notificationDay("2026-01-01T10:00Z"),notificationDay("2026-01-01T10:15Z"));
  assert.equal(notificationDay(null),"");
});

test("F294 F295 validate saved search links and favorites history", () => {
  const origin="https://example.invalid";
  assert.equal(searchBookmark("https://other.invalid/full-search?title=x",origin),null);
  assert.equal(searchBookmark("/full-search?photo=123",origin),null);
  assert.deepEqual(savedLinks('["/full-search?title=x","/full-search?title=x","//other.invalid"]',origin),["/full-search?title=x"]);
  assert.deepEqual(favoriteLocation("?kind=posts&page=3"),{kind:"posts",page:3});
  assert.deepEqual(favoriteLocation("?kind=xxx&page=-5"),{kind:"products",page:1});
});
