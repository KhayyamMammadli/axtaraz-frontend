import type { SellerType } from "@/features/search/seller-types";
import { AD_TYPES, type AdType } from "./ad-types";
import type { PlateNumber } from "./registration-plates";
import type { MobileNumber } from "./mobile-numbers";

export type Listing = {
  id: string;
  slug: string;
  title: string;
  price: string;
  priceAmount?: number;
  samplePricePoints?: { at: number; amount: number }[];
  salaryPeriod?: "hourly" | "daily" | "monthly" | null;
  rewardEnabled?: boolean | null;
  serviceSlots?: import("@/features/search/service-slots").ServiceSlot[];
  sellerType?: SellerType;
  audioTypeFieldValue?: string | number;
  property?: import("@/features/search/property-record").PropertyRecord;
  searchExcerpt?: { before: string; match: string; after: string };
  formFieldValues?: Record<number, string | number>;
  /** Optional attributes of the form as "Label: value" lines, read by the search filters (form-attributes.ts) */
  fieldLines?: string;
  registrationPlate?: PlateNumber;
  mobileNumber?: MobileNumber;
  oldPrice?: string;
  campaignEnd?: number;
  priceDropAt?: number;
  discountPercent?: number;
  savings?: string;
  publishedAt?: string;
  updatedDate?: string;
  descriptionFacts?: string[];
  location: string;
  age: string;
  image: string;
  level?: string;
  services?: import("./listing-services").ServiceWindow[];
  callSchedule?: import("../ownerships/business-schedule").Schedule;
  adType?: AdType;
  /** Video of the ad: cards may play a short silent preview, the ad page plays the full video on request */
  video?: ListingVideo;
  description?: string;
  category?: string;
  categoryId?: string;
  specs?: import("./product-detail-specs").ProductSpec[];
  address?: string;
  phone?: string;
  /** The api hides the number ("Nömrəni göstər" asks contacts/reveal); these only say there is one */
  hasPhone?: boolean;
  phoneMask?: string;
  images?: string[];
  latitude?: number;
  longitude?: number;
  subway?: string;
  subwayId?: number;
  views?: number;
  sellerName?: string;
  /** `href` tells the kind of the seller (/ownerships/{id} = a business), `publicHref` is where a business opens */
  seller?: { id: number; name: string; image?: string; href: string; publicHref?: string; memberSince?: string; listingCount?: number; responseTime?: string };
  /** The business (ownership) the ad belongs to: its name is shown under the title of the list card */
  business?: { id: number; name: string; featured?: boolean; href?: string; brandUntil?: number };
  /** Display-only path while editing, before the API provides breadcrumb links. */
  previewCategoryPath?: string[];
  breadcrumb?: { id: number; title: string; slug?: string | null }[];
  /** Paid ad services from the panel "Service prices" (item_types): days and price in AZN of each offer */
  offers?: Partial<Record<OfferType, Offer[]>>;
  /** Set only when the owner opens an ad that is not active: its status label and the moderator's reason */
  inactive?: { status: string; label: string; reason: string };
};

export type ListingVideo = { position?: number; posterTime?: number; posterUrl: string; previewUrl: string; url?: string; autoplay: boolean };

export type OfferType = "vip" | "premium" | "urgent";
export type Offer = { id: number; day: number; azn: number };

export const listings: Listing[] = [
  { id: "101", slug: "laqbaum-055-245-89-79-101", title: "Şlaqbaum 055 245 89 79", price: "1000 ₼", location: "Bakı", age: "2 həftə əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/26/6ab7d75336d91-aa3beea2921e6a4155a296aa972d631b.jpg" },
  { id: "100", slug: "maksisoft-turniket-sistemi-055-245-89-79-100", title: "Maksisoft turniket sistemi 055 245 89 79", price: "1000 ₼", location: "Bakı", age: "2 həftə əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/26/6ab7cfa6b5cba-f5d5588b203305afbd39f96fb8f2c770.jpeg" },
  { id: "99", slug: "bollard-sat-055-895-69-96-99", title: "Bollard satışı 055 895 69 96", price: "2000 ₼", location: "Bakı", age: "2 həftə əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/26/6ab7c15bbf1bd-35140c78f08e062ccc1268230f19f868.jpeg" },
  { id: "97", slug: "delinatorlarin-satisi-97", title: "Delinatorlarin satisi", price: "50 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/05/6a9c366362327-8df8c1e56e9b838f3bcbb8aa0a1357ac.jpg" },
  { id: "96", slug: "delinatorlarin-satisi-96", title: "Delinatorlarin satisi", price: "50 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/05/6a9c307c97f9d-9c571c75d0c376f8f1d1d180949263f2.jpg" },
  { id: "95", slug: "rfd-kart-055-272-55-70-95", title: "RFİD kart 055 272 55 70", price: "1 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/05/6a9c14fc6016f-47af15b1687fc355af309a1881a9f582.jpeg" },
  { id: "94", slug: "slaqbaumlarin-qurasdirilmasi-055-272-55-70-94", title: "Slaqbaumlarin qurasdirilmasi 055 272 55 70", price: "1450 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/05/6a9c083dc9924-d65ae804b6db607bfab5d3e5270bcc09.jpeg" },
  { id: "93", slug: "boy-turniketlr-055-272-55-70-93", title: "Boy Turniketlər 055 272 55 70", price: "4200 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/05/6a9be3d01a707-b75cb78263153bd09381b76b0f4befae.jpeg" },
  { id: "92", slug: "boy-turniketlr-055-272-55-70-92", title: "Boy Turniketlər 055 272 55 70", price: "4200 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/03/6a997fe28b153-67b4f79527a9c508e0262923bce50823.jpeg" },
  { id: "91", slug: "delinatorlar-055-272-55-70-91", title: "Delinatorlar 055 272 55 70", price: "52 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/01/6a9708df79e4a-2de561cf4349d7aeb71947b39d0a2f7b.jpeg" },
  { id: "90", slug: "maxsoft-turniketleri-055-272-55-70-90", title: "MaxıSoft turniketleri 055 272 55 70", price: "2550 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/01/6a96f5e358375-5971d96cc9ed8633a4ca635cc4d986a3.jpeg" },
  { id: "89", slug: "tripod-qollu-turniketlr-055-272-55-70-89", title: "Tripod (Üçqollu) Turniketlər 055 272 55 70", price: "1000 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/09/01/6a96f5b73f4d5-0e50aebde2960d941b3204c98319f5a3.jpeg" },
  { id: "88", slug: "pulwa-kimyvi-tmizlm-aparat-w60-ekstraktor-pekar-yumatozsoran-88", title: "Pulwa Kimyəvi təmizləmə aparatı W60 ekstraktor – peşəkar yuma‑tozsoran", price: "360 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/08/28/6a9175b593a34-2ca4fb2bbeecf1d152afd95cbe760088.jpeg" },
  { id: "87", slug: "z-tanma-keid-sistemi-055-245-89-79-87", title: "Üz tanıma keçid sistemi 055 245 89 79", price: "360 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/08/19/6a85a1bf3ca99-6b30b6c8cd26412813114508a4686dc0.jpg" },
  { id: "86", slug: "otel-kilid-sistemi-055-245-89-79-86", title: "Otel kilid sistemi 055 245 89 79", price: "200 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/08/19/6a85a0e22534e-4134bb3aa337e496db09236509ad0913.jpeg" },
  { id: "85", slug: "bmw-85", title: "BMW", price: "23000 ₼", location: "Bakı", age: "1 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/08/16/6a81c78b2d9cf-ab9cb34145738d123b6298743c44499c.jpeg" },
  { id: "84", slug: "elektron-nvb-gzlm-aparat-055-245-25-74-84", title: "Elektron növbə gözləmə aparatı 055 245 25 74", price: "3171 ₼", location: "Bakı", age: "2 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/08/13/6a7dee8437a97-1bffc32de5ba7adc7d6d9a8ce528b94e.jpeg" },
  { id: "83", slug: "x-ray-cihaz-055-245-25-74-83", title: "X-ray cihazı 055 245 25 74", price: "29800 ₼", location: "Bakı", age: "2 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/08/13/6a7de74460788-835b8ffe1a41ff85d147dd1608f34e23.jpeg" },
  { id: "82", slug: "nvb-daretm-sistemlri-055-272-55-70-82", title: "Növbə İdarəetmə Sistemləri 055 272 55 70", price: "3171 ₼", location: "Bakı", age: "2 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/08/12/6a7c95e79a229-69ff0c2369b7940f74c08e009a84b33f.jpeg" },
  { id: "81", slug: "x-ray-thlksizlik-sistemlri-055-272-55-70-81", title: "X-Ray Təhlükəsizlik Sistemləri *055 272 55 70*", price: "29800 ₼", location: "Bakı", age: "2 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/07/21/6a5f43271f085-1dfecc15aaa3e0ef9fe6db8ee6207cb9.jpeg" },
  { id: "80", slug: "bina-interkom-domofon-sistemlri-055-272-55-70-80", title: "Bina interkom (domofon) sistemləri *055 272 55 70*", price: "200 ₼", location: "Bakı", age: "2 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/07/18/6a5b7a4db88cc-554096fc76881bb713b10f0c3bf8f28d.jpeg" },
  { id: "79", slug: "bina-interkom-domofon-sistemlri-055-272-55-70-79", title: "Bina interkom (domofon) sistemləri *055 272 55 70*", price: "200 ₼", location: "Bakı", age: "2 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/07/18/6a5b796300d7c-d23315db27b3c2d66e16ab0221dd66bb.jpeg" },
  { id: "78", slug: "yerst-tikan-055-272-55-70-78", title: "Yerüstü tikan *055 272 55 70*", price: "380 ₼", location: "Bakı", age: "2 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/07/18/6a5b6cdb2ad36-a293d65a512c8c8fce288283befffb25.jpeg" },
  { id: "77", slug: "xprinter-xp-350b-satisi-055-272-55-70-77", title: "Xprinter XP-350B satisi *055 272 55 70*", price: "130 ₼", location: "Bakı", age: "2 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/07/18/6a5b5def20968-86d29141f6f62dd3d38bae151981e80d.jpg" },
  { id: "76", slug: "mifare-kartlar-055-272-55-70-76", title: "Mifare Kartlar 055 272 55 70", price: "1 ₼", location: "Bakı", age: "3 ay əvvəl", image: "https://storage.axtar.az/uploads/products/min/2026/06/27/6a3fb8802c716-0526393538e084823a1106ec5c0c386c.jpeg" },
];

// Cabinet examples have one explicit listing type, matching the edit form.
export const cabinetListings: Listing[] = listings.slice(0, 8).map((listing, index) => ({ ...listing, adType: index % 2 === 0 ? AD_TYPES.LOST : AD_TYPES.WANTED }));

export const feedTabs = [
  { id: "premium", label: "Premium", icon: "crown" },
  { id: "vip", label: "VIP", icon: "vip" },
  { id: "urgent", label: "Təcili", icon: "urgent" },
  { id: "latest", label: "Son elanlar", icon: "clock" },
  { id: "sale", label: "Endirimlər", icon: "tag" },
  { id: "recommended", label: "Tövsiyə edilənlər", icon: "sparkles" },
] as const;
