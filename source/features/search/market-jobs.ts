import type { DiscoveryField } from "./discovery-filters";
import { technicalFields } from "./technical-fields";

const jobs = [18, 46, 165, 166];
const lost = [20, 48];

function language(pattern: RegExp) {
  return new RegExp(pattern.source + String.raw`(?!\s+(?:teleb olunmur|vacib deyil|lazim deyil|bil(?:mir|mirem))\b)`);
}

function workplaceEvidence(pattern: RegExp) {
  return new RegExp(pattern.source + String.raw`(?! (?:(?:rejimi|formati|qrafiki) )?(?:mumkun deyil|deyil|yoxdur|yox|teleb olunmur)\b)`);
}

// Vacancies and CVs already expose remote work through catalog attribute 144.
// Require an explicit work context: "hibrid avtomobil" is a vehicle, not a work arrangement.
const workplace: NonNullable<DiscoveryField["choices"]> = {
  hybrid: ["Hibrid", workplaceEvidence(/\b(?:hibrid (?:is|rejim|format|qrafik)\w*|is (?:rejimi|formati|qrafiki)\s*[:-]?\s*hibrid|hybrid work)\b/)],
  onsite: ["İş yerində", workplaceEvidence(/\b(?:ofisde (?:is|calis)\w*|ofis isi|is yerinde (?:is|calis)\w*|is formati\s*[:-]?\s*(?:ofis|eyani)|on[ -]?site)\b/)],
};

export const marketJobs: DiscoveryField[] = [
  ...technicalFields.filter(field => field.id === "salary_period")
    .map(field => ({ ...field, categories: [18, 46].filter(id => !field.categories.includes(id)) })),
  {
    categories: [18, 46], id: "workplace", label: "İş formatı", choices: {
      ...workplace, remote: ["Distant", workplaceEvidence(/\b(?:uzaqdan (?:is|calis)\w*|distant is|remote work|evden is)\b/)],
    },
  },
  { categories: [165, 166], id: "workplace", label: "İş formatı", choices: workplace },
  {
    categories: jobs, id: "employment", label: "Məşğulluq növü", choices: {
      internship: ["Təcrübə proqramı", /\b(?:tecrubeci(?:ler)?|tecrube proqram\w*|staj(?:ci| kecmek)|internship)\b/],
      seasonal: ["Mövsümi", /\bmovsumi (?:is|vakansiya|mesgulluq)\w*\b/],
      temporary: ["Müvəqqəti", /\bmuveqqeti (?:is|vakansiya|mesgulluq)\w*\b/],
      permanent: ["Daimi", /\bdaimi (?:is|vakansiya|mesgulluq)\w*\b/],
      project: ["Layihə əsaslı", /\b(?:layihe esasli|layihe uzre is|project[ -]based)\b/],
    },
  },
  {
    categories: jobs, id: "job_language", label: "Dil bilikləri", choices: {
      az: ["Azərbaycan dili", language(/\b(?:azerbaycan (?:dil\w*|ve (?:rus|ingilis) dil\w*)|azerbaycanca|azerbaijani)\b/)],
      ru: ["Rus dili", language(/\b(?:rus (?:dil\w*|ve ingilis dil\w*)|rusca|russian)\b/)],
      en: ["İngilis dili", language(/\b(?:ingilis (?:dil\w*|ve rus dil\w*)|ingilisce|english)\b/)],
      tr: ["Türk dili", language(/\b(?:turk dil\w*|turkce|turkish)\b/)],
      de: ["Alman dili", language(/\b(?:alman dil\w*|almanca|german)\b/)],
    },
  },
  {
    categories: lost, id: "lost_status", label: "Hadisə", primary: true, choices: {
      missing: ["İtib", /\b(?:itib|itmisdir|itirilib|itirildi|itirilmis|itirdim|itirmisem|itdi|yoxa cixib)\b/],
      found: ["Tapılıb", /\b(?:tapilib|tapildi|tapmisam|tapdim|tapilmisdir)\b/],
    },
  },
  {
    categories: lost, id: "lost_object", label: "Nə itib və ya tapılıb?", primary: true, choices: {
      plate: ["Qeydiyyat nişanı", /\b(?:qeydiyyat nisani\w*|(?:avtomobil|masin|dovlet) nomresi\w*|\d{2}-[a-z]{2}-\d{3})\b/],
      keys: ["Açar", /\bacar(?:lar)?(?:i|im|imi|ini|imiz|imizi)?\b/],
      documents: ["Sənəd", /\b(?:sened(?:ler|im|lerim|i)?|texpasport\w*|pasport\w*|vesiqe\w*|qeydiyyat sehadetname\w*)\b/],
      wallet: ["Pulqabı", /\b(?:pul ?qabi\w*|pul kisesi\w*|cuzdan\w*|portmone)\b/],
      card: ["Kart", /\b(?:bank|kredit|debet|maas|neqliyyat) kart\w*|\bbakikart\b/],
      bag: ["Çanta", /\b(?:canta(?:si|m|ni|lar)?|ryukzak\w*)\b/],
      valuables: ["Zinət əşyası və saat", /\b(?:uzuk|uzuyum|sirga|boyunbagi|qolbag\w*|qol saat\w*|zinet esyasi)\b/],
      electronics: ["Elektronika", /\b(?:noutbuk|planset|iphone|smartfon|airpods|qulaqciq|telefon(?:um|u)? (?:itib|tapilib|itdi|tapildi|itirdim))\b/],
      clothing: ["Geyim", /\b(?:geyim|paltar|pencek|palto|ayaqqabi|kurtka)\b/],
      glasses: ["Eynək", /\b(?:eynek|eyneyim|eyneyi)\b/],
      pet: ["Ev heyvanı", /\b(?:it|iti|itim|pisik|pisiyim|pisiyi|tutuqusu|papuqay|ovcarka\w*|border collie|pitbul\w*|pudel|doberman|teryer)\b/],
    },
  },
  {
    categories: lost, id: "lost_location", label: "Yer növü", choices: {
      metro: ["Metro", /\bmetro(?:su|sunda|da|nun|sunun|stansiya\w*)?\b/],
      park: ["Park və bulvar", /\b(?:park|bulvar)(?:i|da|inda|in|inin)?\b/],
      taxi: ["Taksi", /\btaksi(?:de|den|ye|nin)?\b/],
      bus: ["Avtobus", /\bavtobus(?:da|dan|u|unda)?\b/],
      airport: ["Hava limanı", /\b(?:hava limani|aeroport)(?:nda|da|nin|un)?\b/],
    },
  },
];
