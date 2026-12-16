import assert from "node:assert/strict";
import { test } from "node:test";
import { businessQuestionChannels } from "./business-contact";
import { activeBusinessTier, isFeaturedBusiness } from "./featured-business";
import { businessDirectory } from "./filter-config";
import { localTrainingCenter, withLocalBusiness } from "./local-business";
import { validFavoriteId } from "@/features/favorites/types";

test("the official frontend catalog stays local to development", () => {
  const enabled = process.env.NODE_ENV === "development";
  assert.equal(Boolean(localTrainingCenter()), enabled);
  assert.equal(withLocalBusiness([]).length, enabled ? 1 : 0);
});

test("the premium training center is searchable once and cannot be a live favorite", () => {
  const center = localTrainingCenter();
  if (!center) return;
  assert.equal(activeBusinessTier(center), "premium");
  assert.equal(isFeaturedBusiness(center), true);
  assert.equal(validFavoriteId(center.id), false);
  assert.equal(center.active_menu_links?.includes("products"), true);
  assert.equal(withLocalBusiness([center]).length, 1);
  const published = { ...center, title: "Aveo Academy", id: 5, localProfile: undefined };
  assert.deepEqual(withLocalBusiness([published]), [published]);
  assert.deepEqual(businessDirectory(withLocalBusiness([]), { title: "Aveo Academy" }).results, [center]);
  assert.deepEqual(businessQuestionChannels(center).map(item => item.href),
    ["https://wa.me/994706662211", "mailto:sales@aveoacademy.az"]);
});
