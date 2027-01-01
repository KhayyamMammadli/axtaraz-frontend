import type { DiscoveryField } from "./discovery-filters";
import { declaredDelivery, describedDelivery } from "./listing-delivery";
import type { Listing } from "@/features/listings/data";

const goods = [
  2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 21, 24, 25, 27,
  30, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 47, 49, 52, 53, 55, 56,
  65, 66, 67, 68, 69, 70, 72, 73, 74, 75, 76, 77, 78, 85, 86,
  111, 112, 113, 114, 115, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127,
  128, 129, 130, 131, 132, 133, 134, 137, 138, 139, 140, 141, 142, 143, 144, 145,
  146, 147, 148, 149, 150, 151, 152, 153, 156,
];

export const marketDelivery: DiscoveryField[] = [
  {
    categories: goods, id: "delivery_fee", label: "Çatdırılma haqqı",
    choices: {
      free: ["Ödənişsiz", /\b(?:(?:pulsuz|odenissiz) catdirilma|catdirilma(?:si)? (?:haqqi )?(?:pulsuz(?:dur)?|odenissiz(?:dir)?))\b(?! (?:yox|deyil|olmur))/],
      paid: ["Ödənişli", /\b(?:odenisli catdirilma|catdirilma(?:si)? (?:haqqi )?(?:odenisli(?:dir)?|pulludur))\b(?! (?:yox|deyil|olmur))/],
    },
  },
  {
    categories: goods, id: "delivery_method", label: "Təhvil üsulu",
    choices: {
      city: ["Şəhərdaxili", /\b(?:catdirilma seherdaxili|seherdaxili catdirilma)\b(?! (?:yox|deyil|olmur))/],
      pickup: ["Ünvandan götürmə", /\b(?:(?:unvan|magaza|anbar)dan (?:goturme|goturmek olar|tehvil)|ozu aparma)\b(?! (?:yox|deyil|olmur|mumkun deyil))/],
      regions: ["Bölgələrə çatdırılma", /\b(?:rayonlara|bolgelere|regionlara) (?:da )?(?:catdirilma|gonderis)\b(?! (?:yox|deyil|olmur|edilmir|mumkun deyil))/],
    },
  },
];

// An explicit seller opt-out overrides matching text. A fee still requires its own evidence.
export function deliveryAvailable(item: Pick<Listing, "title" | "description" | "formFieldValues">) {
  const stored = declaredDelivery(String(item.formFieldValues?.[9] ?? ""));
  return (stored ?? describedDelivery(item.title, item.description ?? "")) !== false;
}
