// A bundle shares the cost of supporting features. Higher levels replace
// lower ones. Setup fees are separate from the recurring quote.
export function serviceRate(values: number[], isUpgrade: boolean) {
  if (!values.length) return 0;
  const highest = Math.max(...values);
  if (isUpgrade) return highest;
  return Math.round((highest + values.reduce((sum, n) => sum + n, 0)) / 2);
}

// Allocate whole manats once, including a minimum of one per service.
// Toggling a service never changes the other services' shares.
export function serviceShares(items: { id: number; rate: number }[], total: number) {
  const sum = items.reduce((n, item) => n + item.rate, 0);
  const shares = items.map(({id, rate}) => ({
    id, amount: Math.max(1, Math.floor(total * rate / sum)), fraction: total * rate % sum,
  })).sort((a,b) => b.fraction - a.fraction || a.id - b.id);
  let left = total - shares.reduce((n, item) => n + item.amount, 0);
  if (left < 0) {
    for (const share of [...shares].reverse()) {
      const adjustment = Math.min(share.amount - 1, -left);
      share.amount -= adjustment;
      left += adjustment;
    }
  }
  return new Map(shares.map(({id, amount}, i) => [id, amount + Number(i < left)]));
}

type TierOffer = {
  total: number;
  base: number;
  items: { id: number; rate: number }[];
};

// Each upgrade pays only for added capacity and new or upgraded services.
// Every common service costs at least as much as on the preceding tier.
// The strictly increasing base then protects the ordering for every subset.
export function priceTiers(offers: TierOffer[], monthly?: Map<number, number>[]) {
  const prices = new Map<number, number>();
  const rates = new Map<number, number>();
  let previousBudget = 0;
  let previousBase = 0;
  return offers.map(({items, total, base}, tier) => {
    const budget = total - base;
    const additions = items.map(({id, rate}) => {
      const increase = rate - (rates.get(id) ?? 0);
      rates.set(id, rate);
      // Reuse whole-manat monthly increments on longer terms so rounding
      // cannot make a subset cost more than repeated monthly payments.
      const weight = monthly ? monthly[tier].get(id)! - (monthly[tier - 1]?.get(id) ?? 0) : increase;
      return { id, rate: weight };
    }).filter(item => item.rate > 0);
    if (base <= previousBase || budget - previousBudget < additions.length) {
      throw new RangeError("Package limits or service budget cannot cover this tier");
    }
    for (const [id, amount] of serviceShares(additions, budget - previousBudget)) {
      prices.set(id, (prices.get(id) ?? 0) + amount);
    }
    previousBudget = budget;
    previousBase = base;
    return new Map(prices);
  });
}

type OfferView = {
  price: number; base: number; staff: number; branches: number; ads: number;
  ids: Set<number>; prices: Map<number, number>;
};

export function capacityLabels(plan: Pick<OfferView, "staff" | "branches" | "ads" | "ids">) {
  return [
    plan.ids.has(9) ? plan.ads + " elan" : "",
    plan.ids.has(54) ? plan.staff + " əməkdaş hesabı" : "",
    plan.ids.has(55) ? plan.branches + " filial ünvanı" : "",
  ].filter(Boolean);
}

// Only the display estimate runs in the browser. Actual credit and debits
// require an authenticated wallet and transaction history on the server.
export function advertisingEstimate(balance: number, spend: number, discount: number) {
  // Round the discounted price once in qəpik before splitting the payment.
  const credit = Math.round(balance * 100);
  const price = Math.round(Math.round(spend * 100) * (100 - discount) / 100);
  const debit = Math.min(credit, price);
  return {
    discounted: price / 100,
    debit: debit / 100,
    remaining: (credit - debit) / 100,
    payable: (price - debit) / 100,
  };
}
