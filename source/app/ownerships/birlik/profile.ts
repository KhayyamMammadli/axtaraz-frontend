import type { Ownership } from "@/features/ownerships/api";
import brand from "./brand.png";
import symbol from "./symbol.png";

export const birlikCard = {
  id: 0,
  status: "draft",
  title: "Birlik İş Adamları Cəmiyyəti",
  level: "premium",
  recommended: false,
  main_image: symbol.src,
  cover_image: brand.src,
} satisfies Ownership;

// An unpublished preview has no API identity, user permissions or paid subscription.
const contactPhone = "+994559090903";

export const profile: Ownership = {
  ...birlikCard,
  slogan: "Sahibkarlar üçün işgüzar görüşlər, təlimlər və tərəfdaşlıq imkanları",
  description: "Birlik İş Adamları Cəmiyyəti sahibkarları ofis ziyarətlərində, konfranslarda və biznes səfərlərində bir araya gətirir. Üzvlər Birlik Akademiyasının təlimlərinə qoşula, fərdi biznes məsləhəti ala və şirkətlərini tərəfdaşlara təqdim edə bilərlər.\n\nDörd illik üzvlük paketindən hər biri səsvermə hüququ, üzvlük sertifikatı və tərəfdaşlararası endirimlərdən istifadə imkanı verir. Görüşlərin sayı və tanıtım imkanları seçilən paketə görə dəyişir.",
  active_menu_links: ["about"],
  website: "https://www.birlikcemiyyeti.com",
  mobile_number: contactPhone,
  whatsapp: contactPhone,
  email: "birlik@birlikcemiyyeti.com",
};
