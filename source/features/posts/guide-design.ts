// Local guide covers: two category pictures (category ids, their images come from the API) on a colour
export const guideDesign = {
  apartment: { photos: [3, 20], color: "#8bc8ba", href: "/full-search?category=79", label: "Mənzil elanlarına bax" },
  photo: { photos: [5, 102], color: "#efaa8b", href: "/ad/create", label: "Telefon elanı yerləşdir" },
  washer: { photos: [9, 93], color: "#96bde4", href: "/full-search?category=117&title=paltaryuyan", label: "Paltaryuyanları müqayisə et" },
  course: { photos: [94, 107], color: "#beb0ed", href: "/own/aveo-academy", label: "Təlim proqramlarına bax" },
} as const;
