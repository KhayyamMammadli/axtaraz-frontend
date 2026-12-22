import assert from "node:assert/strict";
import test from "node:test";
import { isMetricaHost } from "./metrica-host";

test("only axtar.az and its subdomains are counted", () => {
  for (const host of ["axtar.az", "www.axtar.az", "gentense.axtar.az"]) assert.equal(isMetricaHost(host), true, host);
  for (const host of ["localhost", "127.0.0.1", "gentense.localhost", "notaxtar.az", "axtar.az.example.com"]) assert.equal(isMetricaHost(host), false, host);
});
