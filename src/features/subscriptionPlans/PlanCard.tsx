import type { ReactNode } from "react";
import { subscriptionPlansCopy as c } from "../../constants/copy";
import { nuaInvalid, planInputId, type PlanKey, type PlanFormState } from "./planForm";

const PURPLE = "#5405D4";

// One plan: label, NUA price, plan switch. `secondPriceRow` is an optional
// row under the NUA row (the USD one, D-627); `secondPriceError` is its error
// line, which sits below the NUA error line when both show.
export function PlanCard({
  plan,
  label,
  state,
  onToggle,
  onNuaChange,
  secondPriceRow,
  secondPriceError,
}: {
  plan: PlanKey;
  label: string;
  state: PlanFormState;
  onToggle: () => void;
  onNuaChange: (text: string) => void;
  secondPriceRow?: ReactNode;
  secondPriceError?: ReactNode;
}) {
  const inputId = planInputId(plan);
  const errorId = `${inputId}-error`;
  const invalid = nuaInvalid(state);
  const on = state.on;

  const inputTone = invalid
    ? "border-[color:#5405D4] bg-[rgba(55,58,73,0.05)]"
    : on
      ? "border-[color:rgba(55,58,73,0.1)] bg-[rgba(55,58,73,0.05)]"
      : "border-transparent bg-[rgba(55,58,73,0.05)] text-ink/40";

  return (
    <div
      className={`flex flex-col items-center rounded-[calc(16*var(--fpx))] border px-[calc(16*var(--fpx))] pt-[calc(40*var(--fpx)-1px)] ${
        on ? "border-[color:rgba(84,5,212,0.4)]" : "border-ink-border/20"
      }`}
    >
      <span className="text-[length:calc(18*var(--fpx))] font-medium leading-[calc(28*var(--fpx))] text-ink">
        {label}
      </span>
      <div className="mt-[calc(8*var(--fpx))] flex flex-row items-center gap-[calc(8*var(--fpx))]">
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          disabled={!on}
          value={state.nua}
          placeholder="0"
          onChange={(e) => onNuaChange(e.target.value)}
          aria-label={c.inputAria.replace("{plan}", label)}
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          className={`h-[calc(48*var(--fpx))] w-[calc(80*var(--fpx))] rounded-[calc(6*var(--fpx))] border px-[calc(16*var(--fpx))] text-[length:calc(18*var(--fpx))] leading-[calc(28*var(--fpx))] text-ink outline-none placeholder:text-ink-60 focus:border-brand-purple ${inputTone}`}
        />
        <span className="text-[length:calc(18*var(--fpx))] font-medium leading-[calc(28*var(--fpx))] text-ink/60">
          {c.unit}
        </span>
      </div>
      {secondPriceRow}
      {invalid && (
        <p
          id={errorId}
          className="mt-[calc(16*var(--fpx))] text-center text-[length:calc(16*var(--fpx))] font-medium leading-[calc(24*var(--fpx))]"
          style={{ color: PURPLE }}
        >
          {c.errorMin}
        </p>
      )}
      {secondPriceError}
      {/* Pinned to the bottom so the switches line up across a grid row.
          The button is a 24x24 hit area; the negative margin keeps the 24x16
          visual where the spec puts it. */}
      <div className="mt-auto pb-[calc(48*var(--fpx)-1px)] pt-[calc(40*var(--fpx))] lg:pt-[calc(24*var(--fpx))]">
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={c.switchAria.replace("{plan}", label)}
          onClick={onToggle}
          className="-my-[calc(4*var(--fpx))] flex h-[calc(24*var(--fpx))] w-[calc(24*var(--fpx))] items-center justify-center"
        >
          {on ? (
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
      </div>
    </div>
  );
}
