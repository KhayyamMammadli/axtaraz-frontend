// Optional server breakdown. Every value is in qəpik. Never infer credit from a local trial.
export type AdCredit = { tariff: number; discount: number; before: number; debit: number; remaining: number };

export function checkedCredit(raw: AdCredit | null | undefined, amount: number, amountAzn: string) {
  if (raw == null) return;
  const { tariff, discount, before, debit, remaining } = raw;
  if (![tariff, discount, before, debit, remaining, amount].every(value => Number.isSafeInteger(value) && value >= 0)
    || !tariff || discount > tariff || before - debit !== remaining || tariff - discount - debit !== amount
    || Math.round(Number(amountAzn) * 100) !== amount || (amount > 0 && remaining > 0)) {
    throw new Error("Reklam balansı və yekun məbləğ uyğun gəlmir. Yenidən yoxlayın.");
  }
  return { tariff, discount, before, debit, remaining };
}
