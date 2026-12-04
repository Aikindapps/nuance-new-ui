import type { ReactNode } from "react";
import Skeleton from "@mui/material/Skeleton";
import { subscriptionPlansCopy as c } from "../../constants/copy";
import { PlanCard } from "./PlanCard";
import { PLAN_ORDER, type PlanKey, type PlansForm } from "./planForm";

const PLAN_LABEL: Record<PlanKey, string> = {
  weekly: c.planWeek,
  monthly: c.planMonth,
  annually: c.planYear,
  lifetime: c.planLifetime,
};

// Edit profile: 18/28 Bold (NIC-1147/NIC-1150)
const WRITER_HEADING_CLASS =
  "text-[length:calc(18*var(--fpx))] font-bold leading-[calc(28*var(--fpx))] text-ink";

// The "Subscription plans" section (NIC-1147). Props come from
// useWriterSubscriptionPlans so the publication page can reuse it later.
// `belowHeader` and `belowGrid` are slots for the card-payment blocks that
// task 2 adds; `secondPriceRow` renders under a card's NUA row.
export function SubscriptionPlansSection({
  form,
  isLoading,
  loadError,
  onToggle,
  onNuaChange,
  belowHeader,
  belowGrid,
  secondPriceRow,
  secondPriceError,
  intro = c.intro,
  loadErrorText = c.loadError,
  headingClassName = WRITER_HEADING_CLASS,
}: {
  form: PlansForm | null;
  isLoading: boolean;
  loadError: boolean;
  onToggle: (plan: PlanKey) => void;
  onNuaChange: (plan: PlanKey, text: string) => void;
  belowHeader?: ReactNode;
  belowGrid?: ReactNode;
  secondPriceRow?: (plan: PlanKey) => ReactNode;
  secondPriceError?: (plan: PlanKey) => ReactNode;
  intro?: string;
  loadErrorText?: string;
  headingClassName?: string;
}) {
  return (
    <section
      aria-labelledby="edit-section-subscription-plans"
      className="flex flex-col gap-[calc(16*var(--fpx))]"
    >
      <div className="flex flex-col gap-[calc(4*var(--fpx))]">
        <p
          id="edit-section-subscription-plans"
          className={headingClassName}
        >
          {c.heading}
        </p>
        <p className="text-[length:calc(16*var(--fpx))] font-normal leading-[calc(24*var(--fpx))] text-ink/60">
          {intro}
        </p>
      </div>
      {belowHeader}
      {loadError ? (
        <p role="alert" className="text-[length:calc(16*var(--fpx))] leading-[calc(24*var(--fpx))] text-ink">
          {loadErrorText}
        </p>
      ) : isLoading || form === null ? (
        <div
          className="grid grid-cols-2 gap-[calc(16*var(--fpx))] lg:grid-cols-4"
          aria-busy="true"
        >
          {PLAN_ORDER.map((plan) => (
            <Skeleton
              key={plan}
              variant="rounded"
              sx={{
                height: "calc(228*var(--fpx))",
                borderRadius: "calc(16*var(--fpx))",
                "@media (min-width:1024px)": { height: "calc(212*var(--fpx))" },
              }}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-[calc(16*var(--fpx))] lg:grid-cols-4">
          {PLAN_ORDER.map((plan) => (
            <PlanCard
              key={plan}
              plan={plan}
              label={PLAN_LABEL[plan]}
              state={form[plan]}
              onToggle={() => onToggle(plan)}
              onNuaChange={(text) => onNuaChange(plan, text)}
              secondPriceRow={secondPriceRow?.(plan)}
              secondPriceError={secondPriceError?.(plan)}
            />
          ))}
        </div>
      )}
      {belowGrid}
    </section>
  );
}
