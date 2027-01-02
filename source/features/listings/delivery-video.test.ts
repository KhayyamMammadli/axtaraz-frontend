import { test } from "node:test";
import assert from "node:assert/strict";
import { deliveryAmount, deliveryDetails, deliveryLine, readDelivery, writeDelivery } from "./delivery-options";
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

test("paid delivery has an optional price, searchable after saving, without duplicating the fee", () => {
  for (const schema of [
    {toggle:9, method:155, fee:154}, {toggle:396, method:undefined, fee:undefined},
    {toggle:undefined, method:155, fee:154},
  ]) {
    const {answers,note} = writeDelivery(schema, {city:true, regions:true, fee:"paid", amount:"5.5"});
    assert.equal(readDelivery(schema, answers, note).choice.amount, "5,50");
    const description = "Telefon" + note + "\nMövzu: Telefon aksesuarları";
    const result = deliveryDetails(description, [{label:"Çatdırılma haqqı", value:"Ödənişli"}]);
    assert.equal(result.description, "Telefon\nMövzu: Telefon aksesuarları");
    assert.deepEqual(result.specs, [
      {label:"Çatdırılma", value:"5,50 ₼"},
      {label:"Təhvil üsulu", value:"Şəhərdaxili və bölgələrə"},
    ]);
    const listing = {title:"Telefon", description, formFieldValues:{9:"1", ...answers}, adType:"offer" as const};
    for (const fee of ["free","paid"]) {
      assert.equal(matchesDiscovery(listing,{categoryId:"65",attrs:{dx_delivery_fee:[fee]}}), fee === "paid");
    }
    for (const choice of [{city:true,regions:true,fee:"free" as const}, {city:false,regions:false,fee:"paid" as const}]) {
      assert.equal(writeDelivery(schema, {...choice,amount:"5"}).note.includes("₼"),false);
    }
  }
});

test("delivery amounts accept positive manat and qəpik only", () => {
  assert.equal(deliveryAmount("05"), "5");
  assert.equal(deliveryAmount("0,01"), "0,01");
  assert.equal(deliveryAmount("10.00"), "10");
  for (const v of ["", "0", "0,00", "-5", "2,000", "5e2", "5.", "1 2", "5\nMövzu: X"]) {
    assert.equal(deliveryAmount(v),undefined);
  }
});

test("delivery without a fixed fee keeps both areas in the preview and out of the seller's text", () => {
  const description = "Telefon\nÇatdırılma: Şəhərdaxili və bölgələrə";
  for (const fee of ["Ödənişli", "Ödənişsiz", ""]) {
    const { description: text, specs } = deliveryDetails(description, [
      { label: "Çatdırılma", value: "Var" },
      { label: "Təhvil üsulu", value: "Bölgələrə çatdırılma" },
      ...(fee ? [{ label: "Çatdırılma haqqı", value: fee }] : []),
    ]);
    assert.equal(text, "Telefon");
    assert.deepEqual(specs, [
      { label: "Çatdırılma", value: fee || "Var" },
      { label: "Təhvil üsulu", value: "Şəhərdaxili və bölgələrə" },
    ]);
  }
  const pickup = [{ label: "Çatdırılma", value: "Yoxdur" }];
  assert.deepEqual(deliveryDetails(description, pickup), { description, specs: pickup });
});
