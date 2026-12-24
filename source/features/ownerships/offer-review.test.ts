import { checkoutStep } from "./package-checkout";
import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ServiceList } from "./package-services";
import { OfferReview } from "./offer-review";
import { packageQuotes, periods, type PackageQuote } from "./package-match";

function review(plan: PackageQuote) {
  return renderToStaticMarkup(createElement(OfferReview, {
    plan, name: "Test", children: null,
    onClose() {}, onSelect() {},
  }));
}

test("final review reconciles every tier and period with the displayed services and quote", () => {
  for (const days of periods) for (const plan of packageQuotes(days)) {
    const html = review(plan);
    assert.match(html, /<iframe [^>]*title="Səhifənin önbaxışı"/);
    assert.ok(html.includes(`${plan.count} xidmət · ${plan.ids.size} funksiya`));
    assert.ok(html.includes("<strong>" + plan.price + " ₼</strong>"));
    assert.equal(html.match(/<li><details/g)?.length, plan.count);
    const amounts = Array.from(html.matchAll(/<dd>([^<]+) ₼<\/dd>/g), match => Number(match[1].replace("−", "-")));
    assert.equal(amounts.reduce((sum, value) => sum + value, 0), plan.price);
  }
});

test("service lists and reviews keep benefits without internal readiness labels", () => {
  for (const plan of packageQuotes(30)) {
    for (const html of [review(plan), ...[true, false].map(compact =>
      renderToStaticMarkup(createElement(ServiceList, { plan, compact })))]) {
      assert.doesNotMatch(html, /type="search"|Xidmət axtar|baza haqqı|paketdəki qiyməti|₼-dən başlayır/i);
      assert.ok(html.includes("Biznes səhifənizin linki"));
      const summaries = html.match(/<summary[^>]*>[\s\S]*?<\/summary>/g) ?? [];
      assert.ok(summaries.every(summary => !summary.includes("₼")));
      assert.doesNotMatch(html, /Hazırlanır|Hazır görünüş|Planlaşdırılır/i);
      assert.equal(html.match(/Faydası nədir[?]/g)?.length, plan.ids.size);
    }
  }
});

test("review quotes the fixed package and makes trial mode clear", () => {
  const html = review(packageQuotes(60)[1]);
  assert.match(html, /<dd>−8 ₼<\/dd>/);
  assert.match(html, /<strong>150 ₼<\/strong>/);
  assert.match(html, /Sınaq rejimi/);
  assert.match(html, /Təsdiqə göndər/);
  assert.doesNotMatch(html, /əvəzlə|çıxarılıb/i);
});

test("mock checkout requires approval, permits revision and retry and cannot pay twice", () => {
  assert.equal(checkoutStep("review","pay"),"review");
  assert.equal(checkoutStep("review","submit"),"pending");
  assert.equal(checkoutStep("pending","pay"),"pending");
  assert.equal(checkoutStep("pending","revise"),"revision");
  assert.equal(checkoutStep("revision","approve"),"revision");
  assert.equal(checkoutStep("pending","approve"),"payment");
  assert.equal(checkoutStep("payment","back"),"review");
  assert.equal(checkoutStep("payment","decline"),"failed");
  assert.equal(checkoutStep("failed","retry"),"payment");
  assert.equal(checkoutStep("payment","pay"),"complete");
  assert.equal(checkoutStep("complete","pay"),"complete");
});

test("package selection stays in the review and credit is shown separately from the payment", () => {
  for (const days of periods) {
    const quotes = packageQuotes(days);
    const html = review(quotes[5]);
    assert.ok(html.includes("Paketi dəyiş"));
    assert.ok(html.includes("Nümunə"));
    assert.ok(html.includes("6,20 ₼"));
    assert.ok(html.includes("reklam balansınıza <b>" + quotes[5].credit + " ₼</b>"));
    for (const quote of quotes) {
      assert.ok(html.includes("<span>" + quote.name + "</span><strong>" + quote.price + " ₼</strong>"));
    }
  }
});

test("each package describes every included function once, with hosted addresses only on eligible plans", () => {
  for (const plan of packageQuotes(30)) {
    const ids = plan.items.flatMap(service => service.members.map(feature => feature.id));
    assert.equal(ids.length, plan.ids.size);
    assert.deepEqual(new Set(ids), plan.ids);
    assert.equal(plan.ids.has(69), ["premium", "enterprise"].includes(plan.slug));
    const html = review(plan);
    assert.doesNotMatch(html, /şəxsi domen|öz domeninizi|domeni qoşmaq/i);
    assert.equal(html.includes("dilkursu.axtar.az"), plan.ids.has(69));
  }
});

test("service panels show the selected term's limits and distinguish new features from inherited ones", () => {
  for (const days of periods) {
    const plans = packageQuotes(days);
    for (const plan of plans) {
      const html = renderToStaticMarkup(createElement(ServiceList, { plan }));
      assert.ok(html.includes(`<strong>${plan.ads}</strong>Elan limiti`));
      assert.ok(html.includes(`<strong>${plan.credit} ₼</strong>Reklam balansı`));
      assert.ok(html.includes(`<strong>${plan.adDiscount}%</strong>Reklam endirimi`));
      assert.equal(html.includes("qənaət edirsiniz"), plan.standardPrice > plan.price);
      assert.equal(html.includes('role="switch"'), plan.tier > 0);
      const previous = plans[plan.tier - 1];
      const additions = plan.items.filter(item => item.expanded)
        .flatMap(item => item.members.filter(feature => feature.tier === plan.tier));
      assert.deepEqual(new Set(additions.map(feature => feature.id)),
        new Set([...plan.ids].filter(id => !previous?.ids.has(id))));
    }
  }
});

test("final review blocks incomplete drafts and keeps the reason outside the tabs", () => {
  const plan = packageQuotes(30)[0];
  for (const [name, issue, button] of [
    ["", "", "Biznes adını əlavə et"],
    ["Test", "Əlaqə nömrəsini yoxlayın.", "Məlumatları yoxla"],
  ]) {
    const html = renderToStaticMarkup(createElement(OfferReview, {
      plan, name, issue, children: null, onClose() {}, onSelect() {},
    }));
    const footer = html.slice(html.indexOf("<footer"));
    assert.ok(footer.includes(button));
    if (issue) assert.ok(footer.includes(issue));
    assert.doesNotMatch(footer, /Təsdiqə göndər/);
  }
});
