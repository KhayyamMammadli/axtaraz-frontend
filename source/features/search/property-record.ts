import { normalizeCatalogText } from "./catalog-option-matching";

export const propertyDocuments = {
  deed: "Çıxarış",
  contract: "Müqavilə",
  technical: "Texniki pasport",
  municipal: "Bələdiyyə sənədi",
} as const;

type PropertyDocument = keyof typeof propertyDocuments;
export type PropertyRecord = {
  floor?: number;
  buildingFloors?: number;
  deed?: "yes" | "no";
  documentType?: PropertyDocument;
};

export type PropertyFields = {
  floor?: unknown;
  building_floors?: unknown;
  deed?: unknown;
  document_type?: unknown;
};

function level(value: unknown) {
  return /^(?:[1-9]\d{0,2})$/.test(String(value)) ? Number(value) : undefined;
}

// Older listings can contain more than one valid document in their descriptions.
// The deed itself is evaluated separately, including explicit yes/no evidence.
export const documentEvidence: Record<Exclude<PropertyDocument, "deed">, [string, RegExp]> = {
  contract: [propertyDocuments.contract, /\b(?:mtk )?muqavile(?:si|li|dir)?\b(?! (?:yox|olma|deyil|baglanacaq))/],
  technical: [propertyDocuments.technical, /\b(?:texniki pasport|texpasport)(?:u|lu|dur)?\b(?! (?:yox|olma|deyil))/],
  municipal: [propertyDocuments.municipal, /\bbelediyye(?:nin)? (?:sened|qerar|serencam)\w*\b(?! (?:yox|olma|deyil))/],
};

const documentKeys = Object.keys(documentEvidence) as (keyof typeof documentEvidence)[];

export function documentsFromText(text: string) {
  const normalized = normalizeCatalogText(text).replace(/[^\p{L}\p{N}]+/gu, " ");
  return documentKeys.filter(key => documentEvidence[key][1].test(normalized));
}

function recordDocument(value: string): PropertyDocument | undefined {
  if (/^(?:deed|cixaris|kupca)$/.test(value)) return "deed";
  const code = documentKeys.find(key => key === value);
  if (code) return code;
  const matches = documentsFromText(value);
  return matches.length === 1 ? matches[0] : undefined;
}

/** Read optional public listing fields, without requiring them for legacy ads. */
export function propertyRecord(product: PropertyFields & { params?: PropertyFields }): PropertyRecord {
  const params = product.params;
  const floor = level(product.floor ?? params?.floor);
  const buildingFloors = level(product.building_floors ?? params?.building_floors);
  const status = normalizeCatalogText(String(product.deed ?? params?.deed ?? ""));
  const rawType = normalizeCatalogText(String(product.document_type ?? params?.document_type ?? ""));
  const explicit = /^(?:yes|true|1|var)$/.test(status) ? "yes" : /^(?:no|false|0|yox|yoxdur)$/.test(status) ? "no" : undefined;
  const type = recordDocument(rawType);
  return {
    floor, buildingFloors,
    deed: explicit ?? (type === "deed" ? "yes" : undefined),
    documentType: type === "deed" && explicit === "no" ? undefined : type,
  };
}
