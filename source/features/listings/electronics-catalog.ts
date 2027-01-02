import { normalizeCatalogText } from "@/features/search/catalog-option-matching";
import bands from "./band-models.json";
import laptops from "./laptop-models.json";
import watches from "./watch-models.json";
import tablets from "./tablet-models.json";

// Marketing names only. Sources and coverage are listed in docs/electronics-catalog.md.
// A suggestion fills an existing text field. Never invent an API option ID.
type Models = Record<string, string[]>;
const readers: Models = {
  Amazon: ["Kindle Paperwhite", "Kindle Oasis", "Kindle Scribe", "Kindle Colorsoft", "Kindle 11"],
  Kobo: ["Clara Colour", "Clara BW", "Libra Colour", "Libra 2", "Sage", "Elipsa 2E"],
  PocketBook: ["Verse", "Verse Pro", "Era", "InkPad 4", "InkPad Color 3"],
  BOOX: ["Palma", "Palma 2", "Go Color 7", "Note Air3", "Note Air4 C"],
};
function catalog(category: string, kind: string): Models | undefined {
  if (category === "76") {
    if (kind === "Smart qolbaqlar") return bands;
    if (kind === "Smart saatlar" || !kind) return watches;
  }
  if (category === "78") {
    if (kind === "Elektron kitablar") return readers;
    if (kind === "Planşetlər" || !kind) return tablets;
  }
}

function forBrand(groups: Models | undefined, brand: string) {
  if (!groups || !brand) return [];
  const key = normalizeCatalogText(brand);
  const match = Object.keys(groups).find(name => normalizeCatalogText(name) === key);
  return match ? groups[match] : [];
}

export const deviceModels = (category: string, brand: string, kind: string) => forBrand(catalog(category, kind), brand);

const tv = ["Samsung", "LG", "Sony", "TCL", "Hisense", "Xiaomi", "Hoffmann", "Philips", "Sharp", "Panasonic", "Toshiba", "Beko", "Shivaki", "Vestel", "Artel", "Skyworth", "Grundig", "JVC", "Haier", "Nordmende"];
const audio = ["JBL", "Sony", "Samsung", "Xiaomi", "LG", "Bose", "Marshall", "Philips", "Panasonic", "Pioneer", "Edifier", "Yamaha", "Harman Kardon"];
const audioBrands: Models = {
  "Qulaqlıqlar": ["Apple", "Samsung", "Sony", "JBL", "Xiaomi", "Huawei", "Anker", "Beats", "Bose", "Sennheiser", "Marshall", "QCY", "Baseus", "Hoco", "Logitech", "Razer"],
  "Mikrofonlar": ["Shure", "RØDE", "Boya", "DJI", "JBL", "Hollyland", "Audio-Technica", "Sennheiser"],
  "Proyektorlar": ["Epson", "BenQ", "Xiaomi", "ViewSonic", "Optoma", "LG", "Samsung", "XGIMI"],
  "Videokameralar": ["Sony", "Canon", "Panasonic", "GoPro", "DJI", "Insta360"],
  "Smart eynəklər": ["Ray-Ban", "Xiaomi", "XREAL", "Huawei", "Rokid"],
};
export function deviceBrands(category: string, kind: string) {
  const groups = catalog(category, kind);
  if (groups) return Object.keys(groups);
  if (category === "72") return tv;
  if (category === "66") return Object.hasOwn(audioBrands, kind) ? audioBrands[kind] : audio;
  return [];
}

const gaming: Models = {
  "Oyun konsolları": ["PlayStation 5 Pro", "PlayStation 5 Slim", "PlayStation 5", "PlayStation 4 Pro", "PlayStation 4 Slim", "PlayStation 4", "PlayStation 3", "Xbox Series X", "Xbox Series S", "Xbox One", "Nintendo Switch 2", "Nintendo Switch OLED", "Nintendo Switch", "Nintendo Switch Lite", "Steam Deck", "ASUS ROG Ally"],
  "Aksesuarlar": ["DualSense", "DualSense Edge", "DualShock 4", "Xbox Wireless Controller", "Nintendo Switch Pro Controller", "Logitech G29", "Logitech G920"],
  "Proqramlar": ["Windows 11", "Windows 10", "Microsoft 365", "Office 2024", "Office 2021"],
};
export function productKinds(category: string, kind: string) {
  return category === "70" && Object.hasOwn(gaming, kind) ? gaming[kind] : [];
}

// These forms have no model field. Offer complete titles without injecting
// unsupported fields or replacing a title already entered by the seller.
const titles: Record<string, Record<string, string[]>> = {
  "30": { "Dronlar": ["DJI Mini 4 Pro", "DJI Mini 3", "DJI Air 3", "DJI Avata 2", "DJI Mavic 3 Pro"],
    "Telefon aksesuarları": ["Apple MagSafe", "Anker PowerCore", "Xiaomi Power Bank", "Samsung Wireless Charger"],
    "Telefon ehtiyat hissələri": ["iPhone 13 ekranı", "Samsung Galaxy A54 ekranı", "Redmi Note 12 batareyası"] },
  "67": { "Monitorlar və ekranlar": ["Samsung Odyssey G5", "LG UltraGear", "Dell UltraSharp", "ASUS ProArt", "BenQ ZOWIE", "AOC 24G2"],
    "Prosessorlar (CPU)": ["AMD Ryzen 5 5600", "AMD Ryzen 7 7800X3D", "Intel Core i5-12400F", "Intel Core i7-13700K"],
    "Video kartlar": ["NVIDIA GeForce RTX 4060", "NVIDIA GeForce RTX 4070", "AMD Radeon RX 6600"],
    "Sərt disklər (HDD, SSD)": ["Samsung 990 Pro", "Kingston NV2", "WD Blue", "Seagate BarraCuda"] },
  "68": { "Klaviaturalar və kompüter siçanları": ["Logitech MX Master 3S", "Logitech G502", "Razer DeathAdder V3", "Apple Magic Mouse", "Apple Magic Keyboard"],
    "Web kameralar": ["Logitech C920", "Logitech Brio", "Razer Kiyo"] },
  "72": { "Televizorlar": ["Samsung Crystal UHD", "Samsung The Frame", "LG OLED C4", "LG OLED C5", "Sony Bravia 8", "Xiaomi TV A Pro", "TCL C655", "Hisense U7K"] },
  "73": { "Routerlər": ["TP-Link Archer AX55", "TP-Link Archer C6", "MikroTik hAP ax3", "ASUS RT-AX58U", "Huawei AX3", "Xiaomi AX3000", "Tenda AC10", "D-Link DIR-825"],
    "Serverlər": ["Dell PowerEdge R740", "HP ProLiant DL380", "Lenovo ThinkSystem SR650"] },
  "74": { "Printerlər": ["Epson L3250", "Epson L3210", "HP LaserJet Pro", "HP DeskJet 2720", "Canon PIXMA G3410", "Brother DCP-T520W", "Xerox Phaser 3020", "Samsung Xpress M2020"] },
  "75": { "Fotoaparatlar": ["Canon EOS R6", "Canon EOS R5", "Canon EOS 250D", "Nikon Z6", "Nikon D750", "Sony ZV-E10", "Sony A7 III", "Fujifilm X-T5", "Panasonic Lumix S5", "Olympus OM-D E-M10"] },
  "77": { "": ["Apple Mac mini M4", "Apple iMac 24", "Apple Mac Studio", "Dell OptiPlex", "HP ProDesk", "Lenovo ThinkCentre", "ASUS ExpertCenter", "Acer Aspire TC", "Alienware Aurora"] },
};
export function deviceTitles(category: string, kind: string, brand: string) {
  if (category === "69") return forBrand(laptops, brand).map(model =>
    brand === "Apple Macbook" ? "Apple " + model : brand === "Microsoft Surface" ? "Microsoft " + model : brand + " " + model);
  const groups = titles[category];
  if (!groups || !Object.hasOwn(groups, kind)) return [];
  const prefix = normalizeCatalogText(brand) + " ";
  return groups[kind].filter(title => !brand || normalizeCatalogText(title).startsWith(prefix));
}
