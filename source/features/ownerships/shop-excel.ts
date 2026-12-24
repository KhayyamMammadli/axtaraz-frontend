import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { headers, maxItems, type SheetRow } from "./shop-trial";

const schema = "http://schemas.openxmlformats.org";
const main = schema + "/spreadsheetml/2006/main";
const relations = schema + "/officeDocument/2006/relationships";
const xml = (text: string) => strToU8('<?xml version="1.0" encoding="UTF-8"?>' + text);
const escape = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function workbook(rows: (string | number)[][]) {
  const data = rows.map((row, i) => '<row r="' + (i + 1) + '">' + row.map((value, col) => {
    const cell = '<c r="' + String.fromCharCode(65 + col) + (i + 1) + '"';
    // A text cell remains plain text even if its first character is "=".
    return typeof value === "number" ? cell + '><v>' + value + '</v></c>' :
      cell + ' t="inlineStr"><is><t xml:space="preserve">' + escape(value.slice(0, 32767)) + '</t></is></c>';
  }).join("") + "</row>").join("");
  const link = (type: string, target: string) => xml('<Relationships xmlns="' + schema + '/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="' + relations + "/" + type + '" Target="' + target + '"/></Relationships>');
  return zipSync({
    "[Content_Types].xml": xml('<Types xmlns="' + schema + '/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
    "_rels/.rels": link("officeDocument", "xl/workbook.xml"),
    "xl/workbook.xml": xml('<workbook xmlns="' + main + '" xmlns:r="' + relations + '"><sheets><sheet name="Axtar.az" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    "xl/_rels/workbook.xml.rels": link("worksheet", "worksheets/sheet1.xml"),
    "xl/worksheets/sheet1.xml": xml('<worksheet xmlns="' + main + '"><cols><col min="1" max="1" width="18" customWidth="1"/>' +
      '<col min="2" max="2" width="38" customWidth="1"/><col min="3" max="6" width="22" customWidth="1"/></cols><sheetData>' + data + '</sheetData></worksheet>'),
  });
}

function parse(data: Uint8Array) {
  const content = strFromU8(data);
  if (/<!DOCTYPE|<!ENTITY/i.test(content)) throw new Error();
  const doc = new DOMParser().parseFromString(content, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error();
  return doc;
}
const nodes = (element: Document | Element, tag: string) => Array.from(element.getElementsByTagNameNS(main, tag));
const text = (el: Element) => nodes(el, "t").map(t => t.textContent).join("");

function readGrid(sheet: Document, strings: string[]) {
  if (nodes(sheet, "f").length) throw new Error();
  const grid: SheetRow[] = [];
  let previous = 0;
  for (const row of nodes(sheet, "row")) {
    const line = Number(row.getAttribute("r") ?? previous + 1);
    if (!Number.isSafeInteger(line) || line <= previous) throw new Error();
    previous = line;
    const cells = ["", "", "", ""];
    const seen = new Set<number>();
    for (const cell of nodes(row, "c")) {
      const address = /^([A-D])(\d+)$/.exec(cell.getAttribute("r") ?? "");
      if (!address) continue;
      const column = address[1].charCodeAt(0) - 65;
      if (Number(address[2]) !== line || seen.has(column)) throw new Error();
      seen.add(column);
      const type = cell.getAttribute("t");
      const value = nodes(cell, "v")[0]?.textContent ?? "";
      if (type === "s") {
        if (!/^\d+$/.test(value) || !Object.hasOwn(strings, Number(value))) throw new Error();
        cells[column] = strings[Number(value)];
      } else {
        cells[column] = type === "inlineStr" ? text(cell) : value;
      }
    }
    if (cells.some(value => value.trim())) grid.push({ line, cells });
    if (grid.length > maxItems + 1) break;
  }
  return grid;
}

export async function readSheet(file: File): Promise<SheetRow[]> {
  if (!/\.xlsx$/i.test(file.name) || !file.size || file.size > 2 * 1024 * 1024)
    throw new Error("2 MB-dək .xlsx faylı seçin.");
  let grid: SheetRow[];
  try {
    const entries = new Map<string, number>();
    let total = 0;
    const files = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: item => {
      if (!["xl/worksheets/sheet1.xml", "xl/sharedStrings.xml"].includes(item.name)) return false;
      if (entries.has(item.name) || !Number.isSafeInteger(item.originalSize) || item.originalSize < 0) throw new Error();
      entries.set(item.name, item.originalSize);
      total += item.originalSize;
      if (total > 4 * 1024 * 1024) throw new Error();
      return true;
    } });
    for (const [name, bytes] of entries) {
      if (files[name]?.byteLength !== bytes) throw new Error();
    }
    const shared = files["xl/sharedStrings.xml"];
    const strings = shared ? nodes(parse(shared), "si").map(text) : [];
    const sheet = parse(files["xl/worksheets/sheet1.xml"]);
    grid = readGrid(sheet, strings);
  } catch {
    throw new Error("Fayl oxunmadı. Nümunədəki sütunları saxlayın və düstur işlətməyin.");
  }
  if (!headers.every((h, i) => grid[0]?.cells[i]?.trim() === h)) throw new Error("Sütunlar nümunəyə uyğun olmalıdır. " + headers.join(" · "));
  if (grid.length < 2 || grid.length > maxItems + 1) throw new Error("1–500 məhsul olan fayl seçin.");
  return grid.slice(1);
}
