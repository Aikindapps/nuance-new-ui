import {
  publicationPlansCopy,
  subscriptionPlansCopy as c,
} from "../../constants/copy";
import {
  USD_PLANS,
  planUsdInputId,
  type PlanFormState,
  type PlanKey,
} from "./planForm";
import type { useCardPayments } from "./useCardPayments";

const PURPLE = "#5405D4";

type Card = ReturnType<typeof useCardPayments>;

const PLAN_LABEL: Record<PlanKey, string> = {
  weekly: c.planWeek,
  monthly: c.planMonth,
  annually: c.planYear,
  lifetime: c.planLifetime,
};

const BODY = "text-[length:calc(16*var(--fpx))] leading-[calc(24*var(--fpx))]";

function StripeButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`h-[calc(48*var(--fpx))] rounded-[calc(8*var(--fpx))] border bg-white px-[calc(24*var(--fpx))] text-[length:calc(18*var(--fpx))] font-medium leading-[calc(28*var(--fpx))] lg:self-start ${
        disabled ? "opacity-40" : ""
      }`}
      style={{ borderColor: PURPLE, color: PURPLE }}
    >
      {label}
    </button>
  );
}

function StatusRow({ connected }: { connected: boolean }) {
  return (
    <div className={`flex flex-row justify-between lg:justify-start ${BODY}`}>
      <span className="font-bold text-ink lg:w-[calc(464*var(--fpx))] lg:shrink-0">
        {c.stripeAccount}
      </span>
      {connected ? (
        <span className="font-medium" style={{ color: PURPLE }}>
          {c.connected}
        </span>
      ) : (
        <span className="font-normal text-ink/60">{c.setupIncomplete}</span>
      )}
    </div>
  );
}

// The card switch row and the Stripe block (belowHeader slot of the section).
export function CardPaymentsBlock({
  card,
  variant = "writer",
}: {
  card: Card;
  variant?: "writer" | "publication";
}) {
  const { switchOn, stage } = card;
  const t = variant === "publication" ? { ...c, ...publicationPlansCopy } : c;
  return (
    <>
      <div className="flex flex-row items-start gap-[calc(16*var(--fpx))]">
        {/* 24x24 hit area, centred on the label's first 28px line. */}
        <button
          type="button"
          role="switch"
          aria-checked={switchOn}
          aria-labelledby="card-payments-label"
          onClick={card.toggleSwitch}
          className="mt-[calc(2*var(--fpx))] flex h-[calc(24*var(--fpx))] w-[calc(24*var(--fpx))] shrink-0 items-center justify-center"
        >
          {switchOn ? (
            <span
              className="relative inline-flex h-[calc(16*var(--fpx))] w-[calc(24*var(--fpx))] items-center rounded-full"
              style={{ backgroundColor: PURPLE }}
            >
              <span className="absolute right-[calc(3*var(--fpx))] h-[calc(10*var(--fpx))] w-[calc(10*var(--fpx))] rounded-full bg-white" />
            </span>
          ) : (
            <span
              className="relative inline-flex h-[calc(16*var(--fpx))] w-[calc(24*var(--fpx))] items-center rounded-full"
              style={{ border: "1px solid rgba(32,33,35,0.6)", backgroundColor: "transparent" }}
            >
              <span
                className="absolute left-[calc(3*var(--fpx))] h-[calc(10*var(--fpx))] w-[calc(10*var(--fpx))] rounded-full"
                style={{ backgroundColor: "rgba(32,33,35,0.6)" }}
              />
            </span>
          )}
        </button>
        <div className="flex min-w-0 flex-col gap-[calc(4*var(--fpx))]">
          <p
            id="card-payments-label"
            className="text-[length:calc(18*var(--fpx))] font-normal leading-[calc(28*var(--fpx))] text-ink"
          >
            {c.cardSwitchLabel}
          </p>
          <p className={`${BODY} font-normal text-ink/60`}>{t.cardHelper}</p>
        </div>
      </div>

      {switchOn && (
        <div className="flex flex-col pl-[calc(40*var(--fpx))]">
          {stage === "notConnected" && (
            <>
              <StripeButton label={c.connect} disabled={false} onClick={card.connect} />
              <p className={`mt-[calc(8*var(--fpx))] ${BODY} text-ink/60`}>{t.connectHelper}</p>
            </>
          )}
          {stage === "opening" && (
            <>
              <StripeButton label={c.opening} disabled onClick={card.connect} />
              <p className={`mt-[calc(8*var(--fpx))] ${BODY} text-ink/60`}>{c.openingHelper}</p>
            </>
          )}
          {stage === "error" && (
            <>
              <p role="alert" className={`${BODY} font-medium`} style={{ color: PURPLE }}>
                {c.connectError}
              </p>
              <div className="mt-[calc(8*var(--fpx))] flex flex-col">
                <StripeButton label={c.tryAgain} disabled={false} onClick={card.connect} />
              </div>
              <p className={`mt-[calc(8*var(--fpx))] ${BODY} text-ink/60`}>{t.connectHelper}</p>
            </>
          )}
          {stage === "setup" && (
            <>
              <StatusRow connected={false} />
              <p className={`mt-[calc(24*var(--fpx))] ${BODY} text-ink/80`}>{t.setupBody}</p>
              {card.connectFailed && (
                <p
                  role="alert"
                  className={`mt-[calc(24*var(--fpx))] ${BODY} font-medium`}
                  style={{ color: PURPLE }}
                >
                  {c.connectError}
                </p>
              )}
              <div
                className={`flex flex-col ${
                  card.connectFailed ? "mt-[calc(8*var(--fpx))]" : "mt-[calc(24*var(--fpx))]"
                }`}
              >
                <StripeButton
                  label={card.opening ? c.opening : c.finishSetup}
                  disabled={card.opening}
                  onClick={card.connect}
                />
              </div>
            </>
          )}
          {stage === "connected" && <StatusRow connected />}
        </div>
      )}
    </>
  );
}

// The USD row under a card's NUA row (secondPriceRow slot); only while
// Connected. Lifetime is NUA only.
export function UsdPriceRow({
  plan,
  state,
  invalid,
  onChange,
}: {
  plan: PlanKey;
  state: PlanFormState;
  invalid: boolean;
  onChange: (text: string) => void;
}) {
  if (!USD_PLANS.includes(plan)) {
    return (
      <div className="mt-[calc(8*var(--fpx))] flex h-[calc(48*var(--fpx))] items-center">
        <span className={`${BODY} font-normal text-ink/60`}>{c.walletOnly}</span>
      </div>
    );
  }
  const id = planUsdInputId(plan);
  const on = state.on;
  const tone = invalid
    ? "border-[color:#5405D4] bg-[rgba(55,58,73,0.05)]"
    : on
      ? "border-[color:rgba(55,58,73,0.1)] bg-[rgba(55,58,73,0.05)]"
      : "border-transparent bg-[rgba(55,58,73,0.05)] text-ink/40";
  return (
    <div className="mt-[calc(8*var(--fpx))] flex flex-row items-center gap-[calc(8*var(--fpx))]">
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        disabled={!on}
        value={state.usd}
        placeholder="0"
        onChange={(e) => onChange(e.target.value)}
        aria-label={c.usdInputAria.replace("{plan}", PLAN_LABEL[plan])}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        className={`h-[calc(48*var(--fpx))] w-[calc(80*var(--fpx))] rounded-[calc(6*var(--fpx))] border px-[calc(16*var(--fpx))] text-[length:calc(18*var(--fpx))] leading-[calc(28*var(--fpx))] text-ink outline-none placeholder:text-ink-60 focus:border-brand-purple ${tone}`}
      />
      <span className="text-[length:calc(18*var(--fpx))] font-normal leading-[calc(28*var(--fpx))] text-ink/60">
        {c.usdUnit}
      </span>
    </div>
  );
}

export function UsdPriceError({ plan }: { plan: PlanKey }) {
  return (
    <p
      id={`${planUsdInputId(plan)}-error`}
      className="mt-[calc(16*var(--fpx))] text-center text-[length:calc(16*var(--fpx))] font-medium leading-[calc(24*var(--fpx))]"
      style={{ color: PURPLE }}
    >
      {c.usdError}
    </p>
  );
}

export function CardDisclaimer() {
  return <p className={`${BODY} font-normal text-ink/80`}>{c.disclaimer}</p>;
}
