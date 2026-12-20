import type { Ownership } from "@/features/ownerships/api";
import brand from "./brand.png";
import symbol from "./symbol.png";

const workDays = ["1", "2", "3", "4", "5", "6"];

// An unpublished preview has no API identity, user permissions or paid subscription.
export const birlikCard = {
  id: 0,
  status: "draft",
  title: "Birlik İş Adamları Cəmiyyəti",
  level: "premium",
  recommended: false,
  main_image: symbol.src,
  cover_image: brand.src,
  work_days: workDays,
  work_schedule: {
    timezone: "Asia/Baku",
    days: Object.fromEntries(workDays.map(day => [day, [day === "6" ? "10:00-15:00" : "10:00-18:00"]])),
  },
} satisfies Ownership;

const contactPhone = "+994559090903";

export const profile: Ownership = {
  ...birlikCard,
  slogan: "Sahibkarlar üçün işgüzar görüşlər, təlimlər və tərəfdaşlıq imkanları",
  description: [
    "Birlik İş Adamları Cəmiyyəti sahibkarları və şirkət rəhbərlərini bir araya gətirir. Məqsədimiz üzvlərin bir-birinin işini yaxından tanıması, təcrübə bölüşməsi və ortaq layihələr üçün tərəfdaş tapmasıdır.",
    "Ofis ziyarətlərində üzvlər şirkətlərin necə işlədiyini yerində görürlər. «Tribuna» görüşlərində öz bizneslərini təqdim edir, əməkdaşlıq görüşlərində isə konkret təklifləri müzakirə edirlər.",
    "Üzvlər Birlik Akademiyasının təlimlərində iştirak edə, fərdi biznes məsləhəti ala, konfranslara və işgüzar səfərlərə qoşula bilərlər.",
  ].join("\n\n"),
  active_menu_links: ["about"],
  website: "https://www.birlikcemiyyeti.com",
  mobile_number: contactPhone,
  whatsapp: contactPhone,
  email: "birlik@birlikcemiyyeti.com",
};
