import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import { deviceModels } from "./electronics-catalog";
import { suggestedPhones } from "./phone-specifications";

// Suggestions, never a whitelist. A seller can always enter another model.
const cars: Record<string, string[]> = {
  toyota: ["Camry","Corolla","Prius","Aqua","RAV4","Land Cruiser","Land Cruiser Prado","Highlander","Yaris","Hilux","C-HR"],
  bmw: ["320","325","330","520","525","530","535","740","X1","X3","X5","X6","X7"],
  mercedes: ["C 180","C 200","C 220","E 200","E 220","E 250","E 300","S 500","GLE 350","GLS 450","Vito","Sprinter"],
  hyundai: ["Accent","Elantra","Sonata","Tucson","Santa Fe","Kona","i30"],
  kia: ["Rio","Cerato","Optima","Sportage","Sorento","K5","K7"],
  nissan: ["Altima","Sunny","Qashqai","X-Trail","Patrol","Juke","Leaf"],
  lada: ["2107","2106","Niva","Priora","Granta","Vesta"],
};
export function modelSuggestions(category: string, brand: string, kind = ""): string[] {
  if (category === "65") return suggestedPhones(brand);
  if (category === "76" || category === "78") return deviceModels(category, brand, kind);
  if (category !== "57") return [];
  const key = normalizeCatalogText(brand).split(/[ -]/)[0];
  return Object.hasOwn(cars, key) ? cars[key] : [];
}

const phoneDetails = new Map([
  [42, ["Qara", "Ağ", "Göy", "Boz", "Gümüşü", "Qızılı", "Yaşıl", "Bənövşəyi", "Çəhrayı", "Qırmızı", "Sarı", "Narıncı"]],
  [43, ["16 GB", "32 GB", "64 GB", "128 GB", "256 GB", "512 GB", "1 TB", "2 TB"]],
  [44, ["1 SIM", "2 SIM", "SIM + eSIM", "eSIM"]],
]);

export function phoneSuggestions(category: string, id: number) {
  return category === "65" ? phoneDetails.get(id) : undefined;
}
