export function resetPasswordError(password: unknown, confirmation: unknown) {
  if (typeof password !== "string" || password.length < 8) return "Yeni şifrə ən azı 8 simvol olmalıdır.";
  if (password.length > 1024) return "Yeni şifrə 1024 simvoldan çox ola bilməz.";
  if (password !== confirmation) return "Yeni şifrə ilə təkrarı eyni deyil.";
  return "";
}
