import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesDemoPlate } from "@/features/listings/number-demo-filters";
import { emptyPlateSearch, REGISTRATION_PLATES_CATEGORY } from "@/features/listings/registration-plates";
import { MOBILE_NUMBERS_CATEGORY, mobileNumberMatches, parseMobileNumberQuery } from "@/features/listings/mobile-numbers";
import { getLocalSampleDetail, getLocalSamples, getNumberCardPreview } from "./local-samples";
import { localSamplesEnabled } from "./sample-access";

const enabled = process.env.NODE_ENV === "development" && process.env.AXTAR_LOCAL_SAMPLES !== "0";

test("F023/F400: a preview URL cannot enable development inventory in production or when opted out", () => {
  assert.equal(localSamplesEnabled(), enabled);
  const preview = getNumberCardPreview();
  if (!enabled) {
    assert.equal(preview, undefined);
    assert.equal(getLocalSampleDetail("sample-60-1"), undefined);
    assert.equal(getLocalSampleDetail("sample-71-1"), undefined);
    assert.deepEqual(getLocalSamples(), []);
    return;
  }
  assert(preview?.[0].registrationPlate);
  assert(preview[1].mobileNumber);
  assert.equal(getLocalSampleDetail("missing"), undefined);
  for (const item of preview) {
    assert(item.title && item.location && item.age && item.price);
    assert.equal(item.href, "/sample-ad/" + item.slug);
    assert.equal(getLocalSampleDetail(item.slug), item);
    assert(getLocalSamples(item.categoryId).includes(item));
    assert(!item.phone && !item.offers && !item.seller && !item.business);
  }
});

test("F397: same region and series respect inclusive price boundaries", { skip: !enabled }, () => {
  const plates = getLocalSamples(REGISTRATION_PLATES_CATEGORY);
  const filter = { ...emptyPlateSearch, region: "77", firstLetter: "L", secondLetter: "P" };
  const results = (minimum: string, maximum: string) =>
    plates.filter(item => matchesDemoPlate(item, { ...filter, minimum, maximum })).map(item => item.title);
  assert.deepEqual(results("", "3199"), ["77-LP-726"]);
  assert.deepEqual(results("3200", ""), ["77-LP-727"]);
  assert.deepEqual(results("3199", "3200"), ["77-LP-727", "77-LP-726"]);
  assert.deepEqual(results("", "0"), []);
});

test("F398: local prefix, blank middle digits, first zero and a shared suffix distinguish samples", { skip: !enabled }, () => {
  const numbers = getLocalSamples(MOBILE_NUMBERS_CATEGORY);
  const find = (prefix: string, mask: string) => {
    const params = new URLSearchParams({ tel_prefix: prefix, tel_digits: mask });
    const query = parseMobileNumberQuery(key => params.get(key) ?? undefined);
    assert(query);
    return numbers.flatMap(({ mobileNumber }) => mobileNumber && mobileNumberMatches(mobileNumber, query)
      ? ["0" + mobileNumber.prefix + mobileNumber.digits] : []);
  };
  assert.deepEqual(find("50", "?????67"), ["0500123467", "0504135867"]);
  assert.deepEqual(find("50", "0????67"), ["0500123467"]);
  assert.deepEqual(find("55", "?????67"), ["0550123467"]);
  assert.equal(find("", "?????67").length, 3);
});
