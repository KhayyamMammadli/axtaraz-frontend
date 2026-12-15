export const LOST_ITEMS = "116";
export const AGE_FIELD = "form_125";
export const ageLimits = { min: 18, max: 80 };

export function usesCatalogForm(id?: string) {
  // Personal goods, home, hobbies, children, pets and jobs. Lost items have their own fields.
  return id !== LOST_ITEMS && !!id && /^(?:11[1-9]|1[2-5]\d|16[0-6])$/.test(id);
}

export function isCatalogAttribute(id: string) {
  return /^(?:form_|text_|lost_)/.test(id);
}
