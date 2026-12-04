import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useActors } from "../../contexts/useActors";
import { useAuth } from "../../contexts/useAuth";
import {
  NUA_INPUT_RE,
  PLAN_ORDER,
  formFromDetails,
  nuaInvalid,
  plansDirty,
  toUpdateModel,
  type PlanKey,
  type PlansForm,
} from "./planForm";

// The canister's answer for a writer who never set anything.
const NO_RECORD = "No subscription record found.";

// The writer's own subscription plans on /profile/edit (NIC-1147). Saved by
// the page's Save button through save().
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

  const isDirty = form !== null && baseline !== null && plansDirty(form, baseline);
  const hasErrors =
    form !== null && PLAN_ORDER.some((plan) => nuaInvalid(form[plan]));

  const togglePlan = useCallback((plan: PlanKey) => {
    setForm((f) => (f ? { ...f, [plan]: { ...f[plan], on: !f[plan].on } } : f));
  }, []);

  const setNuaText = useCallback((plan: PlanKey, text: string) => {
    if (!NUA_INPUT_RE.test(text)) return;
    setForm((f) => (f ? { ...f, [plan]: { ...f[plan], nua: text } } : f));
  }, []);

  const save = useCallback(async () => {
    if (form === null || !isDirty) return;
    const saved = form;
    const res = await actors.updateSubscriptionDetails(toUpdateModel(saved));
    if (res.__kind__ === "err") throw new Error(res.err);
    setBaseline(saved);
    await queryClient.invalidateQueries({
      queryKey: ["writer-subscription-plans", principalText],
    });
  }, [actors, form, isDirty, queryClient, principalText]);

  return {
    form,
    isLoading: query.isLoading,
    loadError: query.isError,
    isDirty,
    hasErrors,
    togglePlan,
    setNuaText,
    save,
  };
}
