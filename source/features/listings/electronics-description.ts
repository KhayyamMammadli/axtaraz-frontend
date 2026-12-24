import { getElectronicsFilterFields } from "@/features/search/electronics-filters";
import {
  accessoryConnection, cameraSystem, computerUsage, consolePlatform, duplexPrinting,
  monitorPanel, printerType, tabletConnection,
} from "@/features/search/electronics-specialties";
import { filterRequirement } from "@/features/search/filter-relevance";
import { laptopProcessorCode, laptopProcessorLabel } from "@/features/search/laptop-specs";
import { noSim, SIM_CARD_FIELD } from "@/features/search/phone-specs";
import type { DescriptionAttribute } from "./description-attributes";

const computers = ["Acer", "Alienware", "Apple", "ASUS", "Dell", "HP", "Huawei", "Lenovo", "LG", "MSI", "Samsung", "Toshiba"];
const phones = ["Apple", "ASUS", "Google", "Honor", "Huawei", "Motorola", "Nokia", "Nothing", "OnePlus", "OPPO", "Realme", "Samsung", "Sony", "Vivo", "Xiaomi", "ZTE"];
const brands: Record<string, string[]> = {
  "5": phones, "33": phones, "7": computers, "35": computers, "77": computers,
  "67": ["Acer", "AOC", "ASUS", "BenQ", "Dell", "Gigabyte", "HP", "Kingston", "Lenovo", "LG", "MSI", "Philips", "Samsung"],
  "68": ["Apple", "ASUS", "Dell", "HP", "Kingston", "Lenovo", "Logitech", "Razer", "Samsung", "Xiaomi"],
  "73": ["ASUS", "D-Link", "Huawei", "MikroTik", "Tenda", "TP-Link", "Xiaomi", "ZTE"],
  "74": ["Brother", "Canon", "Epson", "HP", "Samsung", "Xerox"],
  "75": ["Canon", "Fujifilm", "Nikon", "Olympus", "Panasonic", "Sony"],
};

const suggestions: Record<string, string[]> = {
  el_cpu: ["i3", "i5", "i7", "i9", "Core Ultra 5", "Core Ultra 7", "Core Ultra 9", "AMD Athlon",
    "Ryzen 3", "Ryzen 5", "Ryzen 7", "Ryzen 9", "Ryzen AI 7", "Ryzen AI 9",
    "M1", "M1 pro", "M2", "M2 pro", "M3", "M3 pro", "M4", "M4 pro", "M5"].map(laptopProcessorLabel),
  el_gpu: ["Intel UHD Graphics", "Intel Iris Xe", "Intel Arc A750", "AMD Radeon Graphics", "AMD Radeon 680M",
    "RX 6600", "RX 6700 XT", "RX 7600", "GTX 1050", "GTX 1650", "GTX 1660 TI", "RTX 2060", "RTX 2050",
    "RTX 3050", "RTX 3060", "RTX 3070", "RTX 3080", "RTX 4050", "RTX 4060", "RTX 4070", "RTX 4080",
    "RTX 4090", "RTX 5050", "RTX 5060", "RTX 5070", "RTX 5080", "RTX 5090"],
  el_usage: computerUsage.labels, el_platform: consolePlatform.labels, el_panel: monitorPanel.labels,
  el_printtype: printerType.labels, el_duplex: duplexPrinting.labels, el_camerasystem: cameraSystem.labels,
  el_resolution: ["HD", "Full HD", "2K", "4K", "8K"],
  el_refresh: [60, 75, 90, 100, 120, 144, 165, 170, 180, 200, 240, 280, 360, 480].map(hz => hz + " Hz"),
  el_wifi: ["Wi-Fi 4", "Wi-Fi 5", "Wi-Fi 6", "Wi-Fi 6E", "Wi-Fi 7"],
};

function labelsFor(category: string, id: string, values: Record<number, string>) {
  const mobile = ["5", "33", "65", "78"].includes(category);
  switch (id) {
    case "el_brand": return brands[category];
    case "el_ram": return [1, 2, 3, 4, 6, 8, 12, 16, 18, 24, 32, 48, 64, 96, 128]
      .filter(size => !mobile || size <= 32).map(size => size + " GB");
    case "el_storage": return mobile ? ["8 GB", "16 GB", "32 GB", "64 GB", "128 GB", "256 GB", "512 GB", "1 TB", "2 TB"]
      : ["64 GB", "120 GB", "128 GB", "240 GB", "256 GB", "480 GB", "500 GB", "512 GB", "1 TB", "2 TB", "4 TB", "8 TB"];
    case "el_connection": {
      if (category !== "78") return accessoryConnection.labels;
      const sim = values[SIM_CARD_FIELD]?.trim().toLocaleLowerCase("az").replace(/ı/g, "i") ?? "";
      return tabletConnection.labels.filter(label => label === "Wi-Fi" || !noSim.test(sim));
    }
    default: return suggestions[id];
  }
}

// Suggest visible prose only for search facets without their own published form field.
export function electronicsDescriptionFields(category: string, values: Record<number, string>, nativeIds: number[]): DescriptionAttribute[] {
  const keys = nativeIds.map(id => "a" + id);
  const fields: DescriptionAttribute[] = [];
  for (const { id, label, native } of getElectronicsFilterFields(category)) {
    if (native) continue;
    const requirement = filterRequirement(category, "a" + id, keys);
    const parent = requirement && values[Number(requirement.key.slice(1))];
    if (requirement && parent && /^\d+$/.test(parent) && !requirement.values.includes(parent)) continue;
    if (id === "el_cpucode") {
      fields.push({ id, label, input: { placeholder: "i7-1260P, Ryzen 5 5500U", normalize: raw => laptopProcessorCode(raw, true) },
        format: value => label + ": " + value });
      continue;
    }
    if (id === "el_screen") {
      const laptop = category === "69";
      fields.push({ id, label, input: { placeholder: laptop ? "15,6 düym" : "23,8 düym", normalize: raw => {
        const size = Number(raw.trim().match(/^(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:düym|″|")?$/i)?.[1].replace(",", "."));
        return size >= (laptop ? 7 : 10) && size <= (laptop ? 21 : 999) ? String(size) : undefined;
      } }, format: value => label + ": " + value + "″" });
      continue;
    }
    const labels = labelsFor(category, id, values);
    if (!labels?.length) continue;
    const choices = Object.fromEntries(labels.map(value => [id === "el_ram" ? value.split(" ")[0] : value, value]));
    fields.push({ id, label, choices, format: key => label + ": " + choices[key] });
  }
  return fields;
}
