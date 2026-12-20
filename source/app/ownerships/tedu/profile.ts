import { servicesCategory } from "@/features/ownerships/business-cards";
import type { Ownership } from "@/features/ownerships/api";

// Public contact details and map pin from https://tedu.az/contact.
const phone = "+994706662211";

export const teduCard = {
  id: 0,
  status: "draft",
  category: servicesCategory,
  title: "TEDU.az",
  level: "premium",
  recommended: false,
  main_image: "/img/tedu/mark.svg",
  cover_image: "/img/tedu/cover.svg",
  address: "Bakı, Mehdi Hüseyn küçəsi 1",
  latitude: 40.35717134207949,
  longitude: 49.82639231470553,
} satisfies Ownership;

export const profile: Ownership = {
  ...teduCard,
  slogan: "Təlim mərkəzləri, hazırlıq kursları və müəllimlər bir arada",
  description: "TEDU.az təhsil almaq istəyənləri təlim mərkəzləri, hazırlıq kursları və müstəqil müəllimlərlə bir araya gətirir.\n\nYeni bacarıq qazanmaq və ya imtahana hazırlaşmaq üçün proqramları müqayisə edə, dərsin formatına və vaxtına uyğun seçim edə bilərsiniz. Canlı dərslərlə yanaşı, öz tempinizdə keçə biləcəyiniz proqramlar da var.\n\nŞirkətlər komandanın ehtiyaclarına uyğun təlim üçün sorğu yerləşdirə, təlimçilər və mərkəzlər isə öz proqramlarını təqdim edə bilərlər.",
  active_menu_links: ["about"],
  website: "https://tedu.az/",
  mobile_number: phone,
  whatsapp: phone,
  email: "sales@tedu.az",
};
