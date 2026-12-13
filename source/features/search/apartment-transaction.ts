import { AD_TYPES } from "@/features/listings/ad-types";
import type { Listing } from "@/features/listings/data";

export const APARTMENTS_CATEGORY = "79";
export const APARTMENT_TRANSACTION_FIELD = 69;
export const APARTMENT_TRANSACTION_LABELS = {
  "3722": "Satılır",
  "3724": "Kirayə verilir",
} as const;

export type ApartmentTransaction = keyof typeof APARTMENT_TRANSACTION_LABELS;

export function isApartmentTransaction(value: unknown): value is ApartmentTransaction {
  return typeof value === "string" && Object.hasOwn(APARTMENT_TRANSACTION_LABELS, value);
}

type ApartmentListing = Pick<Listing, "title" | "description" | "adType"> & {
  apartmentTransactionValue?: string | number;
};

const seekingListing = /\b(?:axtar(?:iram|iriq|ir|ilir|isdayam)|aliram|aliriq|almaq isteyir(?:em|ik))\b/;
const seekingRental = /\b(?:kiraye|icare)(?:ye)? (?:gotururem|gotururuk|goturulur|goturmek isteyir(?:em|ik)|lazimdir)\b/;
const saleOffer = /\b(?:satilir|satiram|satiriq|satiliq|satisdadir|satisa qoyulub|for sale)\b/;
const noSale = /\b(?:satiliq deyil|satilmir|satmiram|satmiriq)\b/;
const rentalOffer = /\b(?:(?:kiraye(?:ye)?|icare(?:ye)?) (?:verilir|verirem|veririk)|kirayelik|for rent|to let)\b/;
const rentalTitle = /\b(?:menzil (?:kiraye|icare)|(?:kiraye|icare) (?:menzil|\d+ otaqli menzil)|(?:ayliq|gunluk) (?:kiraye|icare))\b/;
const rentalPotential = /\b(?:kiraye|icare)(?:ye)? (?:ucun|haqqi|muqavilesi|geliri|gelirli)\b/;
const noRental = /\b(?:(?:kiraye(?:ye)?|icare(?:ye)?) (?:verilmir|vermirem|vermirik|deyil))\b/;
const eitherTransaction = /\b(?:(?:satis|satilir|satiliq) (?:ve|ve ya) (?:kiraye|icare)|(?:kiraye|icare) (?:ve|ve ya) (?:satis|satilir|satiliq))\b/;

function normalizedWords(text: string): string {
  return text.replace(/<[^>]+>|&nbsp;|&#160;|&#xa0;/gi, " ")
    .toLocaleLowerCase("az").normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/ə/g, "e").replace(/ı/g, "i")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const structuredAliases = new Map<string, ApartmentTransaction>([
  ["841", "3722"],
  ["842", "3724"],
  [normalizedWords(APARTMENT_TRANSACTION_LABELS["3722"]), "3722"],
  [normalizedWords(APARTMENT_TRANSACTION_LABELS["3724"]), "3724"],
]);

function structuredTransaction(value: string): ApartmentTransaction | undefined {
  return isApartmentTransaction(value) ? value : structuredAliases.get(value);
}

export function isApartmentOffer(item: ApartmentListing): boolean {
  if (item.adType === AD_TYPES.WANTED || item.adType === AD_TYPES.LOST) return false;
  if (item.adType === AD_TYPES.OFFER && structuredTransaction(normalizedWords(item.apartmentTransactionValue?.toString() ?? ""))) return true;
  const text = normalizedWords(`${item.title} ${item.description ?? ""}`);
  return !seekingListing.test(text) && !seekingRental.test(text);
}

export function apartmentTransaction(item: ApartmentListing): ApartmentTransaction | undefined {
  if (!isApartmentOffer(item)) return undefined;
  const structured = normalizedWords(item.apartmentTransactionValue?.toString() ?? "");
  if (structured) return structuredTransaction(structured);

  const title = normalizedWords(item.title);
  const text = `${title} ${normalizedWords(item.description ?? "")}`;
  if (eitherTransaction.test(text)) return undefined;

  const sale = !noSale.test(text) && saleOffer.test(text);
  const explicitRentalTitle = rentalTitle.test(title) && !rentalPotential.test(title);
  const rental = !noRental.test(text) && (explicitRentalTitle || rentalOffer.test(text));
  if (sale === rental) return undefined;
  return sale ? "3722" : "3724";
}
