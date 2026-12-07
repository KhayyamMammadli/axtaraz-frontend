/** products.ad_type of the API: Təklif edilir / Axtarılır / İtkin */
export const AD_TYPES = { OFFER: "offer", WANTED: "wanted", LOST: "lost" } as const;
export type AdType = (typeof AD_TYPES)[keyof typeof AD_TYPES];

export const AD_TYPE_VALUES: AdType[] = Object.values(AD_TYPES);

export function parseAdType(value: unknown): AdType {
  return AD_TYPE_VALUES.find(type => type === value) ?? AD_TYPES.OFFER;
}

/** What the create / edit form shows for every type of the ad */
export const AD_TYPE_CONFIG: Record<AdType, {
  badge?: string;
  createTitle: string;
  editTitle: string;
  panelTitle: string;
  descriptionLabel: string;
  priceLabel: string;
  workHours: boolean;
  lostFields: boolean;
}> = {
  [AD_TYPES.OFFER]: {
    createTitle: "Yeni elan yerləşdir", editTitle: "Elanı redaktə et", panelTitle: "Elan haqqında məlumatlar",
    descriptionLabel: "Elan haqqında məlumat", priceLabel: "Qiymət", workHours: true, lostFields: false,
  },
  [AD_TYPES.WANTED]: {
    badge: "AXTARILIR", createTitle: "Elan axtar", editTitle: "Axtarılır elanını redaktə et", panelTitle: "Elan haqqında məlumatlar",
    descriptionLabel: "Elan haqqında məlumat", priceLabel: "Təxmini büdcə", workHours: false, lostFields: false,
  },
  [AD_TYPES.LOST]: {
    badge: "İTKİN", createTitle: "Yeni itkin elan yarat", editTitle: "İtkin elanı redaktə et", panelTitle: "İtkin haqqında məlumat",
    descriptionLabel: "İtkin haqqında məlumat", priceLabel: "Qiymət", workHours: false, lostFields: true,
  },
};
