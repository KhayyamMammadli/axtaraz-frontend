import { test } from "node:test";
import assert from "node:assert/strict";
import { cardPdf, makeVCard, type CardData } from "./card-export";

const contact: CardData = {
  business: "İşıq, Təhsil; MMC", name: "Günel Hüseynova", role: "Təsisçi",
  phone: "+994501234567", email: "info@example.org", address: "Bakı, Azərbaycan",
  url: "https://example.org/ownerships/42",
};

test("card contact preserves Azerbaijani text, escaped fields and UTF-8 folds", () => {
  const role = "İş və əmək üzrə rəhbər ".repeat(8).trim();
  const card = makeVCard({ ...contact, role });
  for (const line of card.split("\r\n")) assert.ok(Buffer.byteLength(line, "utf8") <= 75);
  const lines = card.replace(/\r\n /g, "").split("\r\n");
  assert.ok(lines.includes("FN:Günel Hüseynova"));
  assert.ok(lines.includes("N:Hüseynova;Günel;;;"));
  assert.ok(lines.includes("ORG:İşıq\\, Təhsil\\; MMC"));
  assert.ok(lines.includes("TITLE:" + role));
  assert.ok(lines.includes("URL:" + contact.url));
  assert.ok(lines.includes("ADR;TYPE=WORK:;;Bakı\\, Azərbaycan;;;;"));
});

test("empty details stay absent and pasted lines cannot add contact fields", () => {
  const card = makeVCard({ ...contact, phone: "", address: "", email: "", role: "İdarəçi\r\nTEL:555" });
  assert.doesNotMatch(card, /\r\n(TEL|ADR|EMAIL)/);
  assert.ok(card.includes("TITLE:İdarəçi\\nTEL:555"));
  assert.ok(card.endsWith("END:VCARD\r\n"));
});

test("card PDF has byte-based cross-references even with non-ASCII image bytes", async () => {
  const image = new Blob([new Uint8Array([255, 216, 128, 192, 255, 217])], { type: "image/jpeg" });
  const pdf = await cardPdf({
    width: 1050, height: 600, toBlob: callback => callback(image),
  } as HTMLCanvasElement);
  assert.equal(pdf.type, "application/pdf");
  const file = Buffer.from(await pdf.arrayBuffer()).toString("latin1");
  assert.ok(file.includes("/MediaBox [0 0 252 144]"));
  const xref = Number(file.split("startxref\n")[1].split("\n")[0]);
  const rows = file.slice(xref).split("\n");
  assert.deepEqual(rows.slice(0, 2), ["xref", "0 6"]);
  for (let id = 1; id <= 5; id++) {
    const offset = Number(rows[id + 2].slice(0, 10));
    assert.ok(file.startsWith(id + " 0 obj", offset));
  }
});

test("additional mobile and website are opt-in and the business URL remains separate", () => {
  const card = makeVCard({ ...contact, personalPhone: "+994707654321", website: "AveoAcademy.az" });
  assert.ok(card.includes("TEL;TYPE=CELL,VOICE:+994707654321"));
  assert.ok(card.includes("TEL;TYPE=WORK,VOICE:+994501234567"));
  assert.ok(card.includes("URL;TYPE=WORK:https://aveoacademy.az"));
  assert.ok(card.includes("URL:" + contact.url));
  assert.doesNotMatch(makeVCard({ ...contact, website: "example.org\nTEL:555" }), /TYPE=CELL|URL;TYPE=WORK/);
});

test("two-sided PDF has two separate pages and correct object references", async () => {
  const side = {
    width: 1050, height: 600, toBlob: callback => callback(new Blob(["jpeg"], { type: "image/jpeg" })),
  } as HTMLCanvasElement;
  const file = await (await cardPdf(side, side)).text();
  assert.match(file, /\/Kids \[3 0 R 6 0 R\] \/Count 2/);
  assert.ok(file.includes("/Card 4 0 R >> >> /Contents 5 0 R"));
  assert.ok(file.includes("/Card 7 0 R >> >> /Contents 8 0 R"));
});
