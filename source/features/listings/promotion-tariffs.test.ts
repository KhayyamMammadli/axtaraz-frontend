import { serviceOption } from "./use-promotion-catalog";
import assert from "node:assert/strict";
import { test } from "node:test";
import { activeAdPlan } from "../ownerships/use-listing-business";
import { promotionBenefit, promotionDays, promotionMoney, promotionPrice, type Promotion } from "./promotion-tariffs";

const tariffs: Record<Promotion, number[]> = {
  bump: [50,100,200,300,600], urgent:[100,200,300,500,800],
  vip:[200,300,400,700,1000], premium:[300,500,800,1400,2000],
};
test("personal prices and six active package discounts on all 20 tariffs", () => {
  assert.deepEqual(promotionDays,[1,3,7,15,30]);
  for (const [title,discount] of Object.entries({Start:12,Plus:17,Pro:22,Business:28,Premium:33,Enterprise:38})) {
    const plan = activeAdPlan({ status:"active", title });
    assert.equal(plan?.adDiscount,discount);
    for (const service of Object.keys(tariffs) as Promotion[]) {
      promotionDays.forEach((_,i) => {
        const cents = tariffs[service][i];
        assert.deepEqual(promotionPrice(cents),{base:cents/100,price:cents/100});
        assert.deepEqual(promotionPrice(cents,plan?.adDiscount),{
          base:cents/100,price:Math.floor((cents*(100-discount)+50)/100)/100,
        });
      });
    }
  }
  assert.equal(promotionMoney(promotionPrice(50).price),"0,50 ₼");
  assert.equal(promotionMoney(promotionPrice(50,17).price),"0,42 ₼");
  assert.equal(promotionMoney(promotionPrice(400,17).price),"3,32 ₼");
});
test("only a verified active package qualifies until its expiry, independently of account or balance", () => {
  const pkg = {title:"Plus paketi",status:"active",ends_at:"2027-04-01T11:30:00+04:00"};
  const end = Date.parse(pkg.ends_at);
  assert.equal(activeAdPlan(pkg,end-1)?.adDiscount,17);
  assert.equal(activeAdPlan(pkg,end),undefined);
  assert.equal(activeAdPlan(null),undefined);
  assert.equal(activeAdPlan({ ...pkg, status:"inactive" },end-1),undefined);
  assert.equal(activeAdPlan({ ...pkg, title:"Pro Max" },end-1),undefined);
  assert.equal(activeAdPlan({ ...pkg, ends_at:"bad" },end-1),undefined);
  assert.equal(activeAdPlan({status:"active",slug:"enterprise"})?.adDiscount,38);
});

test("each duration explains frequency for bumps and visibility for badges", () => {
  for (const days of promotionDays) {
    const bump = promotionBenefit("bump", days);
    assert.match(bump, /ana səhifənin «Son elanlar»/);
    assert.match(bump, /Axtarışda «Ən yenilər»/);
    assert.match(bump, new RegExp("8 saatdan bir.*cəmi " + (days * 3) + " dəfə"));
    for (const service of ["urgent","vip","premium"] as const) {
      const benefit = promotionBenefit(service, days);
      assert(benefit.includes(days + " gün"));
      assert(!benefit.includes("dəfə"));
      assert.match(benefit, /ana səhifədə/);
      assert.match(benefit, /uyğun axtarışlarda/);
      if (service === "premium") {
        assert.match(benefit, /«Premium» və «VIP».*axtarışlarda isə «VIP»/);
      } else {
        assert.ok(benefit.includes(service === "urgent" ? "«Təcili»" : "«VIP»"));
      }
    }
  }
});

test("editor and checkout reject missing, conflicting or duplicate API tariffs", () => {
  const row = {type: "vip" as const, title: "VIP", options: [{id: 3, days: 7, amount: 400, amount_azn: "4.00", notice: null}]};
  assert.equal(serviceOption([row], "vip", 7)?.amount, 400);
  assert.equal(serviceOption([row], "vip", 3), undefined);
  assert.equal(serviceOption([row, row], "vip", 7), undefined);
  row.options[0].amount = 1000;
  assert.equal(serviceOption([row], "vip", 7), undefined);
});

test("only advertise the included cadence reported by the API", () => {
  for (const days of promotionDays) {
    assert.match(promotionBenefit("vip", days, 1), new RegExp("24 saatdan bir.*cəmi " + days + " dəfə"));
    assert.match(promotionBenefit("premium", days, 2), new RegExp("12 saatdan bir.*cəmi " + 2 * days + " dəfə"));
    assert.match(promotionBenefit("urgent", days), /Avtomatik irəli çəkilmir/);
  }
});
