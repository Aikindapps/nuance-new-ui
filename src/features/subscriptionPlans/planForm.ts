import type {
  UpdateSubscriptionDetailsModel,
  WriterSubscriptionDetails,
} from "../../candid/Subscription/Subscription";

// Pure form helpers for the writer's own subscription plans (NIC-1147).
// NUA amounts are handled as strings / bigint e8s only: a float would turn
// "0.1" into 10000000.000000002 on the way to the canister.

export type PlanKey = "weekly" | "monthly" | "annually" | "lifetime";

export const PLAN_ORDER: readonly PlanKey[] = [
  "weekly",
  "monthly",
  "annually",
  "lifetime",
];

export type PlanFormState = { on: boolean; nua: string };
export type PlansForm = Record<PlanKey, PlanFormState>;

// Same filter as the publication PlanCard: digits, one ".", up to 8 decimals.
export const NUA_INPUT_RE = /^\d*\.?\d{0,8}$/;

const E8S = 100000000n;

// The canister rejects any fee below 1 NUA ("The fee can not be less than 1 NUA!").
const MIN_E8S = E8S;

const FEE_FIELD: Record<PlanKey, keyof WriterSubscriptionDetails> = {
  weekly: "weeklyFee",
  monthly: "monthlyFee",
  annually: "annuallyFee",
  lifetime: "lifeTimeFee",
};

export function planInputId(plan: PlanKey): string {
  return `subscription-plan-input-${plan}`;
}

// "1000000000" -> "10", "150000000" -> "1.5", "100000001" -> "1.00000001".
export function nuaTextFromE8s(raw: string): string {
  const v = BigInt(raw);
  const whole = v / E8S;
  const frac = (v % E8S).toString().padStart(8, "0").replace(/0+$/, "");
  return frac === "" ? whole.toString() : `${whole}.${frac}`;
}

// "1.5" -> 150000000n. Text that passed NUA_INPUT_RE; "" and "." are 0n.
export function e8sFromNuaText(text: string): bigint {
  const [whole = "", frac = ""] = text.split(".");
  const f = frac.padEnd(8, "0").slice(0, 8);
  return BigInt(whole || "0") * E8S + BigInt(f || "0");
}

// A missing record (null) is the writer who never set anything: all off.
export function formFromDetails(
  details: WriterSubscriptionDetails | null,
): PlansForm {
  const out = {} as PlansForm;
  for (const plan of PLAN_ORDER) {
    const fee = details?.[FEE_FIELD[plan]] as string | undefined;
    out[plan] = fee
      ? { on: true, nua: nuaTextFromE8s(fee) }
      : { on: false, nua: "" };
  }
  return out;
}

// Only an ON plan can be invalid: an off plan is never sent.
export function nuaInvalid(plan: PlanFormState): boolean {
  return plan.on && e8sFromNuaText(plan.nua) < MIN_E8S;
}

// Dirty iff a plan's on/off differs, or it is on and its e8s value differs
// ("10" vs "10.0" is not a change; an off plan's typed value is ignored).
export function plansDirty(form: PlansForm, baseline: PlansForm): boolean {
  return PLAN_ORDER.some((plan) => {
    const a = form[plan];
    const b = baseline[plan];
    if (a.on !== b.on) return true;
    return a.on && e8sFromNuaText(a.nua) !== e8sFromNuaText(b.nua);
  });
}

// publicationInformation is omitted on purpose: for the writer's own plans
// the canister uses the caller, and the payment receiver is the writer.
export function toUpdateModel(form: PlansForm): UpdateSubscriptionDetailsModel {
  const fee = (plan: PlanKey): bigint | undefined =>
    form[plan].on ? e8sFromNuaText(form[plan].nua) : undefined;
  return {
    weeklyFee: fee("weekly"),
    monthlyFee: fee("monthly"),
    annuallyFee: fee("annually"),
    lifeTimeFee: fee("lifetime"),
  };
}
