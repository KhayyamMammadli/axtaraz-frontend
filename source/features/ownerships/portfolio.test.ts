import { test } from "node:test";
import assert from "node:assert/strict";
import { publicPortfolio } from "./portfolio";
import { orderedSections } from "./create-fields";

const row = { ownership_id: 5, status: "published", consent: true };
const client = { ...row, id: 1, name: "Şirkət", logo_url: "https://example.org/logo.png" };
const project = { ...row, id: 6, client_id: 1, title: "Proqram", description: "İşin təsviri" };

test("portfolio requires a public, consenting client and project belonging to this business", () => {
  const data = { portfolio_clients: [client], portfolio_projects: [project] };
  assert.equal(publicPortfolio({ id: 4, ...data }).clients.length, 0);
  for (const changes of [{ consent: false }, { status: "draft" }, { ownership_id: 8 }, { id: 0 }]) {
    assert.equal(publicPortfolio({ id: 5, ...data, portfolio_clients: [{ ...client, ...changes }] }).projects.length, 0);
    assert.equal(publicPortfolio({ id: 5, ...data, portfolio_projects: [{ ...project, ...changes }] }).projects.length, 0);
  }
});

test("portfolio deduplicates items, ignores malformed links and never invents outcomes", () => {
  const result = publicPortfolio({ id: 5,
    portfolio_clients: [null, { ...client, logo_url: "javascript:alert(1)" }, client],
    portfolio_projects: [{ ...project, source_url: "https://a:b@example.org" }, project, { ...project, id: 7, client_id: 3 }],
  });
  assert.equal(result.clients.length, 1);
  assert.equal(result.projects.length, 1);
  assert.equal(result.clients[0].logo, undefined);
  assert.equal(result.projects[0].source, undefined);
  assert.equal(result.projects[0].result, undefined);
});

test("portfolio follows home without a duplicate inventory tab", () => {
  const items = ["home", "offers", "portfolio", "contact"].map(id => ({ id }));
  assert.deepEqual(orderedSections(items).map(item => item.id), ["home","portfolio","contact"]);
});
