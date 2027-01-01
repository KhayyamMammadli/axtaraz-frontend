import { test } from "node:test";
import assert from "node:assert/strict";
import { deliveryLine, readDelivery, writeDelivery } from "./delivery-options";
import { listingVideoLimit } from "@/features/uploads/video-duration";
import { verifiedVideo } from "@/features/uploads/upload-video";
import { matchesDiscovery } from "@/features/search/discovery-filters";

test("video limit follows the listing category and checks both browser and server durations", () => {
  const limits = {
    56:120, 57:180, 58:180, 59:120, 60:120, 61:180, 62:180, 63:120, 64:180,
    3:180, 31:180, 79:180, 80:180, 81:180, 82:180, 83:180, 84:180,
    65:120, 85:120, 87:120, 91:120, 95:120, 118:120, 144:120,
  };
  for (const [category, seconds] of Object.entries(limits)) {
    const limit = listingVideoLimit(category);
    assert.equal(limit, seconds);
    const video = { status: "ready" as const, id: "v", duration: seconds };
    assert.equal(verifiedVideo(video, "v", seconds, limit), video);
    assert.throws(() => verifiedVideo(video, "v", seconds + 0.1, limit));
    assert.throws(() => verifiedVideo({...video, duration: seconds + 0.1}, "v", null, limit));
  }
  assert.equal(listingVideoLimit("unknown"), 120);
  assert.equal(listingVideoLimit("29", "campers"), 180);
  assert.equal(listingVideoLimit("29", "e-bikes"), 120);
  assert.equal(listingVideoLimit("85", undefined, {84:"4041"}), 180);
  assert.equal(listingVideoLimit("85", undefined, {84:"4038"}), 120);
  assert.equal(listingVideoLimit("65", "campers", {84:"4041"}), 120);
});

test("a shorter upload session limit is still enforced", () => {
  const video = { id:"v", status:"ready" as const, duration:61 };
  assert.equal(verifiedVideo(video, "v", 61), video);
  assert.throws(() => verifiedVideo(video, "v", 61, 60), /60 saniyə/);
});

test("delivery selection survives editing with and without native method and fee fields", () => {
  for (const schema of [
    {toggle:9, method:155, fee:154}, {toggle:396, method:undefined, fee:undefined},
    {toggle:undefined, method:155, fee:154},
  ]) {
    for (const city of [true,false]) for (const regions of [true,false]) for (const fee of ["paid","free",undefined] as const) {
      const {answers,note} = writeDelivery(schema, {city,regions,fee});
      const restored = readDelivery(schema, answers, deliveryLine("Məhsul" + note));
      assert.deepEqual(restored.choice, {city,regions,fee: city || regions ? fee : undefined});
      if (schema.method) assert.equal(answers[155], regions ? "regions" : "");
      if (schema.toggle) assert.equal(answers[schema.toggle], city || regions ? "1" : "0");
      if (!city && !regions) assert.equal(note, "");
    }
  }
});

test("combined city and regional delivery is searchable by either area, but is not pickup", () => {
  const { answers, note } = writeDelivery({toggle:9,method:155,fee:154},{city:true,regions:true,fee:"free"});
  const listing = {title:"iPhone",description:"Telefon"+note,formFieldValues:answers,adType:"offer" as const};
  const match = (method:string) => matchesDiscovery(listing,{categoryId:"65",attrs:{dx_delivery_method:[method],dx_delivery_fee:["free"]}});
  assert.ok(match("city"));
  assert.ok(match("regions"));
  assert.ok(!match("pickup"));
});
