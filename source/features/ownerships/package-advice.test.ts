import assert from "node:assert/strict";
import test from "node:test";
import { advise } from "./package-advice";
import { packageQuotes, periods } from "./package-match";

const plans = packageQuotes(30);
const plus = { goals: [1], volume: 30, wants: [] };
const pro = { ...plus, goals: [2] };

test("initial advice is provisional and no charge is implied by a service already included", () => {
  assert.equal(advise(plans, { wants: [] }).match, undefined);
  const initial = advise(plans, { goals: [1], wants: [] });
  assert.equal(initial.complete, false);
  assert.equal(initial.match?.price, 79);
  assert.equal(initial.difference, "");
  const card = advise(plans, { ...plus, wants: [31] }, plus);
  assert.equal(card.complete, true);
  assert.equal(card.difference, "Qiymət dəyişmir");
  assert.match(card.reason, /Vizit kartı.*Plus/);
});

test("goal and volume changes explain the new recommendation in either direction", () => {
  const result = advise(plans, pro, plus);
  assert.equal(result.prior, "Plus 79 ₼");
  assert.equal(result.difference, "+80 ₼");
  assert.match(result.reason, /sorğuları/);
  for (const goals of [[0], [1], [2]]) {
    assert.equal("readiness" in advise(plans, { goals, volume: 30, wants: [] }), false);
  }
  assert.equal(advise(plans, plus, pro).difference, "−80 ₼");
  assert.match(advise(plans, { ...plus, volume: 300 }, plus).reason, /100.*300/);
  assert.equal(advise(plans, { ...plus, volume: 5001 }, plus).match, undefined);
});

test("compare the selected term and actual package contents, not individual service prices", () => {
  for (const days of periods) {
    const quotes = packageQuotes(days);
    const premium = { ...plus, wants: [69] };
    const diff = quotes[4].price - quotes[1].price;
    assert.equal(advise(quotes, premium, plus).difference, "+" + diff + " ₼");
    assert.equal(advise(quotes, plus, premium).difference, "−" + diff + " ₼");
  }
});

test("each package service explains its value, fit, example, measurement and readiness", () => {
  const services = plans[plans.length - 1].eligible;
  assert.equal(services.length, 81);
  for (const service of services) {
    for (const field of ["benefit", "when", "example", "measure", "readiness"] as const) {
      assert.ok(service[field].trim(), service.name + " · " + field);
    }
  }
  assert.equal(new Set(services.map(item => item.benefit)).size, services.length);
  assert.deepEqual(services.find(s => s.id === 31)?.highlights?.map(h => h.title),
    ["Biznes kartı", "Korporativ kart", "Dizayn və çap"]);
});

test("multiple goals and extras are cumulative", () => {
  const all = {goals:[0,1,2], volume:30, wants:[]};
  assert.equal(advise(plans,all).match?.name, "Pro");
  assert.equal(advise(plans,{...all,wants:[69]}).match?.name,"Premium");
  assert.equal(advise(plans,{...all,wants:[78]}).match?.name,"Enterprise");
});

test("the advisor recommends Plus for a business card instead of customizing Start", () => {
  const a = {goals:[0], volume:30, wants:[31]};
  const custom = advise(plans,a,undefined).match!;
  assert.deepEqual([custom.slug,custom.price,custom.ads],["plus",79,100]);
  assert.equal(advise(plans,{...a,volume:100},a).match?.slug,"plus");
  assert.equal(advise(plans,{...a,wants:[69]},a).match?.slug,"premium");
});
