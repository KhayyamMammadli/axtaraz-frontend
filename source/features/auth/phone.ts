export const mobileNumberPattern = /^\(0\d{2}\) \d{3}-\d{2}-\d{2}$/;

export function formatMobileNumber(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("994") && digits.length >= 12) digits = `0${digits.slice(3)}`;
  else if (digits && !digits.startsWith("0")) digits = `0${digits}`;
  digits = digits.slice(0, 10);
  if (!digits) return "";
  if (digits.length <= 3) return `(${digits}`;
  let result = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}`;
  if (digits.length > 6) result += `-${digits.slice(6, 8)}`;
  if (digits.length > 8) result += `-${digits.slice(8, 10)}`;
  return result;
}

export function maskMobileNumber(value: string) {
  return formatMobileNumber(value).replace(/^(\(0\d{2}\)) \d{3}-\d{2}-(\d\d)$/, "$1 •••-••-$2");
}

export function formattedPhoneInput(input: HTMLInputElement) {
  const raw = input.value;
  const cursor = input.selectionStart ?? raw.length;
  const formatted = formatMobileNumber(raw);
  if (cursor < raw.length) {
    const digits = raw.slice(0, cursor).replace(/\D/g, "");
    const local = raw.replace(/\D/g, "");
    const count = local.startsWith("994") && local.length >= 12
      ? Math.max(0, digits.length - 2) : digits.length + Number(!!digits && !local.startsWith("0"));
    let position = 0, seen = 0;
    while (position < formatted.length && seen < count) if (/\d/.test(formatted[position++])) seen++;
    requestAnimationFrame(() => {
      if (input.value === formatted && document.activeElement === input) input.setSelectionRange(position, position);
    });
  }
  return formatted;
}

// Carry only a one-use, in-memory phone hint across the Next.js recovery transition.
let recoveryPhone = "";
export function rememberRecoveryPhone(value: string) {
  recoveryPhone = mobileNumberPattern.test(value) ? value : "";
}
export function takeRecoveryPhone() {
  const value = recoveryPhone;
  recoveryPhone = "";
  return value;
}

/** (050) 000-00-00 and 994500000000 are the same number */
export function samePhone(first: string, second: string) {
  const [a, b] = [first, second].map(value => value.replace(/\D/g, "").slice(-9));
  return a.length === 9 && a === b;
}
