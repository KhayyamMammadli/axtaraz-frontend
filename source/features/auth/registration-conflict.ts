const duplicate = /already (?:been |in )?(?:registered|taken|used|use|exists)|artıq (?:qeydiyyat|istifadə|mövcud|qeyd olun)|qeydiyyatdan keçib/i;

type RegistrationFailure = {
  code?: unknown;
  message?: unknown;
  errors?: { mobile_number?: unknown; email?: unknown };
} | null;

function duplicateField(field: unknown) {
  return [field].flat().some(text => typeof text === "string" && duplicate.test(text));
}

export function isRegisteredEmail(status: number, payload: RegistrationFailure): boolean {
  if (![400, 409, 422].includes(status) || !payload) return false;
  if (typeof payload.code === "string" && /^email_(already_)?(exists|registered|taken|in_use)$/i.test(payload.code)) return true;
  if (payload.errors?.email) return duplicateField(payload.errors.email);
  return typeof payload.message === "string" && /e-?mail|poçt/i.test(payload.message)
    && !/nömrə|mobile[ _]number|phone/i.test(payload.message) && duplicate.test(payload.message);
}

// Only a specific phone conflict can switch a registration to login.
// A generic 409/422 can also refer to the email or invalid form data.
export function isRegisteredPhone(status: number, payload: RegistrationFailure): boolean {
  if (![400, 409, 422].includes(status) || !payload) return false;
  if (typeof payload.code === "string" && /^(mobile_number|mobile|phone)_(already_)?(exists|registered|taken|in_use)$/i.test(payload.code)) return true;
  const field = payload.errors?.mobile_number;
  if (field) return duplicateField(field);
  return typeof payload.message === "string" && /nömrə|mobile[ _]number|phone/i.test(payload.message)
    && !/e-?mail|poçt/i.test(payload.message) && duplicate.test(payload.message);
}
