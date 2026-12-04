import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useActors } from "../../contexts/useActors";
import { useAuth } from "../../contexts/useAuth";
import { subscriptionPlansCopy as c } from "../../constants/copy";
import { createCardPrice } from "./cardSettingsServer";
import {
  NUA_INPUT_RE,
  PLAN_ORDER,
  USD_INPUT_RE,
  USD_INTERVAL,
  USD_PLANS,
  centsFromUsdText,
  formFromDetails,
  nuaInvalid,
  planInputId,
  planUsdInputId,
  plansDirty,
  toUpdateModel,
  usdDirty,
  usdInvalid,
  type PlanKey,
  type PlansForm,
} from "./planForm";

// The canister's answer for a writer who never set anything.
const NO_RECORD = "No subscription record found.";

// The writer's own subscription plans on /profile/edit (NIC-1147). Saved by
// the page's Save button through save(). The USD (card) part counts only
// while card prices are shown (switch on + Stripe connected), which only the
// card-payments hook knows, so isDirty / hasErrors / save take `usdActive`.
export function useWriterSubscriptionPlans() {
  const actors = useActors();
  const { principal } = useAuth();
  const queryClient = useQueryClient();
  const principalText = principal ? principal.toText() : null;

  const query = useQuery({
    queryKey: ["writer-subscription-plans", principalText],
    enabled: principalText !== null,
    queryFn: async () => {
      const res = await actors.getWriterSubscriptionDetailsByPrincipalId(
        principalText as string,
      );
      if (res.__kind__ === "ok") return res.ok;
      if (res.err === NO_RECORD) return null;
      throw new Error(res.err);
    },
  });

  // Seeded ONCE when the data first arrives: a refetch must not overwrite
  // what the writer is typing.
  const [form, setForm] = useState<PlansForm | null>(null);
  const [baseline, setBaseline] = useState<PlansForm | null>(null);
  if (form === null && query.data !== undefined) {
    const seed = formFromDetails(query.data);
    setForm(seed);
    setBaseline(seed);
  }

  // A plan with a stored card price cannot have it emptied (D-627).
  const usdInvalidFor = useCallback(
    (plan: PlanKey): boolean =>
      form !== null &&
      baseline !== null &&
      usdInvalid(form[plan], baseline[plan].usd !== ""),
    [form, baseline],
  );

  const isDirty = (usdActive: boolean): boolean =>
    form !== null &&
    baseline !== null &&
    (plansDirty(form, baseline) ||
      (usdActive && USD_PLANS.some((p) => usdDirty(form[p], baseline[p]))));

  const hasErrors = (usdActive: boolean): boolean =>
    form !== null &&
    (PLAN_ORDER.some((plan) => nuaInvalid(form[plan])) ||
      (usdActive && USD_PLANS.some((p) => usdInvalidFor(p))));

  // DOM id of the first invalid input in plan order (NUA before USD).
  const firstInvalidInputId = (usdActive: boolean): string | null => {
    if (form === null) return null;
    for (const plan of PLAN_ORDER) {
      if (nuaInvalid(form[plan])) return planInputId(plan);
      if (usdActive && USD_PLANS.includes(plan) && usdInvalidFor(plan)) {
        return planUsdInputId(plan);
      }
    }
    return null;
  };

  const togglePlan = useCallback((plan: PlanKey) => {
    setForm((f) => (f ? { ...f, [plan]: { ...f[plan], on: !f[plan].on } } : f));
  }, []);

  const setNuaText = useCallback((plan: PlanKey, text: string) => {
    if (!NUA_INPUT_RE.test(text)) return;
    setForm((f) => (f ? { ...f, [plan]: { ...f[plan], nua: text } } : f));
  }, []);

  const setUsdText = useCallback((plan: PlanKey, text: string) => {
    if (!USD_INPUT_RE.test(text)) return;
    setForm((f) => (f ? { ...f, [plan]: { ...f[plan], usd: text } } : f));
  }, []);

  const refetchDetails = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: ["writer-subscription-plans", principalText],
      }),
    [queryClient, principalText],
  );

  const save = async (usdActive: boolean) => {
    if (form === null || baseline === null || principalText === null) return;
    const saved = form;
    let changed = false;
    if (plansDirty(saved, baseline)) {
      const res = await actors.updateSubscriptionDetails(toUpdateModel(saved));
      if (res.__kind__ === "err") throw new Error(res.err);
      // Only the NUA part moves: the USD baselines move per price below.
      setBaseline((b) => {
        if (!b) return b;
        const next = { ...b };
        for (const plan of PLAN_ORDER) {
          next[plan] = { ...b[plan], on: saved[plan].on, nua: saved[plan].nua };
        }
        return next;
      });
      changed = true;
    }
    if (usdActive) {
      for (const plan of USD_PLANS) {
        if (!usdDirty(saved[plan], baseline[plan])) continue;
        const res = await createCardPrice({
          authorize: actors.authorizeForProxy,
          writerId: principalText,
          interval: USD_INTERVAL[plan],
          usdAmountCents: String(centsFromUsdText(saved[plan].usd)),
        });
        if (res.kind === "error") throw new Error(c.usdSaveError);
        // So a retry never creates the same Stripe price twice.
        setBaseline((b) =>
          b ? { ...b, [plan]: { ...b[plan], usd: saved[plan].usd } } : b,
        );
        changed = true;
      }
    }
    if (changed) await refetchDetails();
  };

  return {
    form,
    details: query.data,
    isLoading: query.isLoading,
    loadError: query.isError,
    isDirty,
    hasErrors,
    firstInvalidInputId,
    usdInvalidFor,
    togglePlan,
    setNuaText,
    setUsdText,
    refetchDetails,
    save,
  };
}
