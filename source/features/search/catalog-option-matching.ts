export function normalizeCatalogText(text: string) {
  return text.replace(/<[^>]+>|&nbsp;/gi, " ").toLocaleLowerCase("az").normalize("NFKD")
    .replace(/\p{M}/gu, "").replace(/ı/g, "i").replace(/ə/g, "e").replace(/\s+/g, " ").trim();
}

// Extra evidence for marketplace vocabulary that differs from the seller form labels.
// Match titles only for product types: an included accessory does not change the product.
const aliases: Record<number, Record<string, RegExp>> = {
  94: { "qadin geyimleri": /\bqadin\b/, "kisi geyimleri": /\bkisi\b/ },
  101: { "qol saatlari": /\b(?:qol )?saat(?:i)?\b/, "zergerlik memulatlari": /\b(?:uzuk|sirga|boyunbagi|qolbaq)\b/ },
  106: { dosekler: /\bmatras\w*\b/, "divanlar ve kreslolar": /\b(?:divan|kreslo)(?:i|si|lar|lari)?\b/ },
  110: { guzguler: /\bguzgu(?:su)?\b/ },
  111: { "otbicenler ve trimmerler": /\bot bicen\w*\b/ },
  115: { "otaq bitkileri": /\b(?:monstera|fikus)\b/ },
  7: { "fitnes ve trenajorlar": /\b(?:qacis lenti|velotrenajor)\b/ },
  120: { "piano ve diger klavisliler": /\b(?:sintezator|pianino)\b/ },
  127: { konstruktorlar: /\b(?:lego|konstruktor)\b/ },
  130: { besikler: /\bbesiy[iu]\b/ },
  134: { cixuaxua: /\b(?:civava|chihuahua)\b/, "qafqaz ovcarkasi": /\bqafqaz coban\w*\b/ },
  136: { britan: /\bbritish\b/, "meyn-kun": /\bmaine coon\b/ },
};

function jobChoice(label: string, text: string) {
  switch (label) {
    case "maliyye": return /\b(?:muhasib|maliyye|auditor)\w*\b/.test(text);
    case "neqliyyat, logistika, anbar": return /\b(?:kuryer|surucu|logistika|anbardar)\b/.test(text);
    case "tam": return /\btam (?:ve ya yarim )?(?:stat|is gunu)\b/.test(text);
    case "natamam": return /\b(?:natamam|yarim stat)\b/.test(text);
    case "serbest": return /\b(?:serbest qrafik|qrafik\w* serbest\w*)\b/.test(text);
    case "1 ilden 3 ile qeder":
    case "3 ilden 5 ile qeder":
    case "5 ilden artiq": {
      const years = Number(text.match(/\b(\d+) il(?:lik)? (?:is )?tecrube/)?.[1]);
      if (label.startsWith("1")) return years >= 1 && years < 3;
      return label.startsWith("3") ? years >= 3 && years <= 5 : years > 5;
    }
    default: return false;
  }
}

export function matchesCatalogOption(id: number, option: string, title: string, description: string) {
  const label = normalizeCatalogText(option);
  const job = id >= 137 && id <= 148;
  const text = normalizeCatalogText(job ? `${title}. ${description}` : title);
  if (aliases[id]?.[label]?.test(text) || (job && jobChoice(label, text))) return true;
  if (label === "diger" || (job && ["tam", "natamam", "serbest"].includes(label))) return false;
  const words = text.split(/[^\p{L}\p{N}]+/u).join(" ");
  return label.split(/, | ve /).some(part => {
    const phrase = part.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (!phrase) return false;
    if ((" " + words + " ").includes(" " + phrase + " ")) return true;
    const stem = phrase.replace(/l[ae]r[iu]?$/, "");
    if (stem === phrase || stem.length < 3) return false;
    return ["", "i", "u", "si", "su"].some(suffix => (" " + words + " ").includes(" " + stem + suffix + " "));
  });
}
