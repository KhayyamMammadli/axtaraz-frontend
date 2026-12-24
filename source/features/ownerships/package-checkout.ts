// This state machine belongs only to the local package preview.
// No payment method, real approval or account entitlement is involved.
const transitions = {
  review: { submit: "pending" },
  pending: { approve: "payment", revise: "revision", back: "review" },
  revision: { back: "review" },
  payment: { pay: "complete", decline: "failed", back: "review" },
  failed: { retry: "payment", back: "review" },
  complete: {},
} as const;

export type CheckoutStage = keyof typeof transitions;
export type CheckoutAction = { [S in CheckoutStage]: keyof typeof transitions[S] }[CheckoutStage];

export function checkoutStep(stage: CheckoutStage, action: CheckoutAction): CheckoutStage {
  const allowed: Partial<Record<CheckoutAction, CheckoutStage>> = transitions[stage];
  return allowed[action] ?? stage;
}
