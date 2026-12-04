import type { Principal } from "@icp-sdk/core/principal";
import { SubscriptionTimeInterval } from "../../candid/Subscription/Subscription";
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

// usd is the card price text (D-627); Lifetime never has one, so it stays "".
export type PlanFormState = { on: boolean; nua: string; usd: string };
export type PlansForm = Record<PlanKey, PlanFormState>;

// Same filter as the publication PlanCard: digits, one ".", up to 8 decimals.
export const NUA_INPUT_RE = /^\d*\.?\d{0,8}$/;

// Same shape as the NUA filter: digits, one ".", up to 2 decimals (cents).
export const USD_INPUT_RE = /^\d*\.?\d{0,2}$/;

// The card server rejects anything below 100 cents.
const MIN_USD_CENTS = 100;

// Plans that can be sold by card (Lifetime is NUA only, D-164).
export const USD_PLANS: readonly PlanKey[] = ["weekly", "monthly", "annually"];

export const USD_INTERVAL: Record<
  string,
  "Weekly" | "Monthly" | "Annually"
> = { weekly: "Weekly", monthly: "Monthly", annually: "Annually" };

const USD_STRIPE_INTERVAL: Partial<Record<PlanKey, SubscriptionTimeInterval>> = {
  weekly: SubscriptionTimeInterval.Weekly,
  monthly: SubscriptionTimeInterval.Monthly,
  annually: SubscriptionTimeInterval.Annually,
};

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

export function planUsdInputId(plan: PlanKey): string {
  return `subscription-plan-usd-input-${plan}`;
}

// "200" -> "2", "250" -> "2.50", "50" -> "0.50", "1999" -> "19.99". Strings
// only: a float would drift.
export function usdTextFromCents(raw: string): string {
  const v = BigInt(raw);
  const whole = v / 100n;
  const frac = (v % 100n).toString().padStart(2, "0");
  return frac === "00" ? whole.toString() : `${whole}.${frac}`;
}

// "2" -> 200, "2.5" -> 250, "0.5" -> 50. Text that passed USD_INPUT_RE;
// "" and "." are 0.
export function centsFromUsdText(text: string): number {
  const [whole = "", frac = ""] = text.split(".");
  return Number(whole || "0") * 100 + Number(frac.padEnd(2, "0").slice(0, 2) || "0");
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
    const interval = USD_STRIPE_INTERVAL[plan];
    const stored = interval
      ? details?.stripePricing.find(
          ([i, priceId, cents]) => i === interval && priceId !== "" && cents !== "",
        )
      : undefined;
    const usd = stored ? usdTextFromCents(stored[2]) : "";
    out[plan] = fee
      ? { on: true, nua: nuaTextFromE8s(fee), usd }
      : { on: false, nua: "", usd };
  }
  return out;
}

// Only an ON plan can be invalid: an off plan is never sent.
export function nuaInvalid(plan: PlanFormState): boolean {
  return plan.on && e8sFromNuaText(plan.nua) < MIN_E8S;
}

// Only a plan that is ON can be invalid (a hidden/disabled input never is). A
// non-empty value below $1.00 is invalid; so is an empty one when the plan
// already has a stored card price, because the app cannot remove it (D-627).
export function usdInvalid(plan: PlanFormState, hasStored: boolean): boolean {
  if (!plan.on) return false;
  if (plan.usd === "") return hasStored;
  return centsFromUsdText(plan.usd) < MIN_USD_CENTS;
}

// Dirty iff the plan is ON and its non-empty value differs from the stored
// one (or none is stored). The caller applies "while Connected".
export function usdDirty(plan: PlanFormState, baseline: PlanFormState): boolean {
  if (!plan.on || plan.usd === "") return false;
  return (
    baseline.usd === "" ||
    centsFromUsdText(plan.usd) !== centsFromUsdText(baseline.usd)
  );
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

// publicationInformation is omitted for the writer's own plans: the canister
// uses the caller, and the payment receiver is the writer. A publication MUST
// pass [receiver, canisterId], or the canister saves the editor's own plans.
export function toUpdateModel(
  form: PlansForm,
  publicationInformation?: [Principal, string],
): UpdateSubscriptionDetailsModel {
  const fee = (plan: PlanKey): bigint | undefined =>
    form[plan].on ? e8sFromNuaText(form[plan].nua) : undefined;
  return {
    weeklyFee: fee("weekly"),
    monthlyFee: fee("monthly"),
    annuallyFee: fee("annually"),
    lifeTimeFee: fee("lifetime"),
    ...(publicationInformation ? { publicationInformation } : {}),
  };
}
