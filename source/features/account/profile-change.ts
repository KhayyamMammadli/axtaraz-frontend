import { formatMobileNumber, mobileNumberPattern } from "@/features/auth/phone";

export const profileLabels = {
  name: "Ad", last_name: "Soyad", email: "E-poçt", mobile_number: "Telefon nömrəsi",
} as const;
export type ProfileField = keyof typeof profileLabels;
export type ProfileValues = Record<ProfileField, string>;

// Until profile mutation and verification are supported, prepare a request for user review.
// Never include old contact information, passwords or OTPs in support messages.
export function profileRequest(current: ProfileValues, form: ProfileValues) {
  const errors: Partial<Record<ProfileField, string>> = {};
  const changes: string[] = [];
  const contacts: ProfileField[] = [];
  for (const field of Object.keys(profileLabels) as ProfileField[]) {
    const normalize = (value: string) => field === "mobile_number" ? formatMobileNumber(value) : value.trim();
    const value = normalize(form[field]);
    if (value === normalize(current[field])) continue;
    if (!value) errors[field] = "Yeni məlumatı daxil edin.";
    else if (field === "mobile_number" && !mobileNumberPattern.test(value)) errors[field] = "Mobil nömrəni tam yazın.";
    else if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field] = "E-poçt ünvanını yoxlayın.";
    else if (/[\r\n]/.test(value) || value.length > (field === "email" ? 254 : 100)) errors[field] = "Məlumatı yoxlayın.";
    else {
      changes.push(profileLabels[field] + " — " + value);
      if (field === "mobile_number" || field === "email") contacts.push(field);
    }
  }
  return { errors, contacts, message: changes.length && !Object.keys(errors).length
    ? ["Profilimdə bu məlumatları yeniləmək üçün kömək istəyirəm.", ...changes].join("\n") : "" };
}
