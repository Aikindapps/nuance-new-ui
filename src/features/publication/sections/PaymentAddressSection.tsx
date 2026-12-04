import { publicationPlansCopy as c } from "../../../constants/copy";

const helpClass =
  "text-[length:calc(16*var(--fpx))] font-normal leading-[calc(24*var(--fpx))] text-ink/80 lg:w-[calc(824*var(--fpx))] lg:max-w-none";

const inputClassFor = (invalid: boolean) =>
  [
    "w-full rounded-[calc(6*var(--fpx))]",
    "border",
    invalid ? "border-brand-purple" : "border-ink-border/10",
    "px-[calc(16*var(--fpx))] h-[calc(48*var(--fpx))]",
    "text-[length:calc(16*var(--fpx))] leading-[calc(24*var(--fpx))] text-ink",
    "bg-ink/5 outline-none",
    "placeholder:text-ink-60",
    "focus:border-brand-purple",
    "transition-colors",
  ].join(" ");

// Payment address block of the publication settings (NIC-1149, Figma
// 1081:7119). `invalid` is already gated by the form's showErrors.
export function PaymentAddressSection({
  value,
  onChange,
  invalid,
  disabled,
}: {
  value: string;
  onChange: (text: string) => void;
  invalid: boolean;
  disabled: boolean;
}) {
  return (
    <section
      aria-labelledby="pub-payment-address-heading"
      className="flex flex-col gap-[calc(24*var(--fpx))]"
    >
      <div className="flex flex-col gap-[calc(8*var(--fpx))]">
        <p
          id="pub-payment-address-heading"
          className="text-[length:calc(22*var(--fpx))] font-bold leading-[calc(32*var(--fpx))] tracking-[calc(-0.44*var(--fpx))] text-ink/80 lg:w-[calc(824*var(--fpx))] lg:max-w-none"
        >
          {c.paymentHeading}
        </p>
        <p className={helpClass}>{c.paymentSectionHelp}</p>
      </div>
      <div className="flex flex-col gap-[calc(6*var(--fpx))]">
        <label
          htmlFor="pub-payment-address"
          className="text-[length:calc(16*var(--fpx))] font-bold leading-[calc(24*var(--fpx))] text-ink"
        >
          {c.paymentFieldLabel}
        </label>
        <p className="text-[length:calc(16*var(--fpx))] font-medium leading-[calc(24*var(--fpx))] text-ink/80">
          {c.paymentHelper}
        </p>
        <input
          id="pub-payment-address"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          spellCheck={false}
          autoComplete="off"
          placeholder={c.paymentPlaceholder}
          aria-invalid={invalid || undefined}
          className={inputClassFor(invalid)}
        />
        {invalid && (
          <p
            role="alert"
            className="text-[length:calc(14*var(--fpx))] font-normal leading-[calc(17*var(--fpx))] text-ink/80"
          >
            {c.paymentError}
          </p>
        )}
      </div>
      <p className={helpClass}>{c.paymentSplitHelp}</p>
    </section>
  );
}
