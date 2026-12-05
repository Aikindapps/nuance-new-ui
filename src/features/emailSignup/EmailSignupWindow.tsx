import type { ReactNode } from "react";
import Button from "@mui/material/Button";
import { Popup } from "../../components/ui/Popup";
import { ButtonSpinner } from "../../components/ui/ButtonSpinner";
import { primaryButtonSx, secondaryButtonSx } from "../../components/ui/modalButtons";
import { SubscribeSheet } from "../article/purchase/SubscribeSheet";
import { useIsMobileViewport } from "../../lib/useIsMobileViewport";
import { emailSignupCopy as copy } from "./emailSignupCopy";
import type { EmailSignupTarget } from "./emailSignup";
import { useEmailSignup } from "./useEmailSignup";

// DOM id for the Modal service's aria-labelledby.
export const EMAIL_SIGNUP_TITLE_ID = "email-signup-title";

const FIELD_ID = "email-signup-field";
const ERROR_ID = "email-signup-error";

// The app's MUI buttons are a fixed 48px; scale them with the page.
const fpxSx = { height: "calc(48*var(--fpx))", px: "calc(24*var(--fpx))" };
const disabledCancelSx = {
  "&.Mui-disabled": {
    color: "var(--color-brand-purple)",
    border: "1px solid var(--color-brand-purple)",
    opacity: 0.5,
  },
};

// Email field + signup state, in the desktop window (NIC-1154) or the phone
// sheet; chosen with the same seam as LoginModal.
export function EmailSignupWindow({
  target,
  onClose,
}: {
  target: EmailSignupTarget;
  onClose: () => void;
}) {
  const isMobile = useIsMobileViewport();
  const { value, setValue, status, error, retry, sentEmail, submit } =
    useEmailSignup(target);

  const sending = status === "sending";
  const sent = status === "sent";
  const invalid = error?.kind === "invalid";
  const refusal = error?.kind === "refusal";

  const title = sent
    ? copy.sentTitle
    : copy.title.replace("{name}", () => target.name);
  const bodyText = sent
    ? copy.sentBody
        .replace("{email}", () => sentEmail)
        .replace("{name}", () => target.name)
    : copy.body.replace("{name}", () => target.name);

  const bodyClass = isMobile
    ? "mt-4 text-[length:calc(16*var(--fpx))] font-normal leading-[calc(24*var(--fpx))] text-ink-80"
    : "mt-2 text-body font-normal text-ink-80";

  const errorClass =
    "text-[length:calc(16*var(--fpx))] font-normal leading-[calc(24*var(--fpx))] text-notification";

  const inputClass = [
    "h-[calc(48*var(--fpx))] w-full rounded-[calc(6*var(--fpx))] px-4 text-body font-normal text-ink-80 outline-none placeholder:text-ink-60 disabled:border-transparent disabled:text-ink-40",
    invalid
      ? "border-2 border-notification bg-notification/10"
      : "border border-ink-border/15 bg-ink-border/5 focus:border-brand-purple disabled:bg-ink-border/5",
  ].join(" ");

  const field: ReactNode = sent ? null : (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className={`${isMobile ? "mt-4" : "mt-6"} flex flex-col gap-[calc(6*var(--fpx))]`}
    >
      <label
        htmlFor={FIELD_ID}
        className={`text-[length:calc(16*var(--fpx))] font-medium leading-[calc(24*var(--fpx))] ${sending ? "text-ink-60" : "text-ink"}`}
      >
        {copy.emailLabel}
      </label>
      {invalid && (
        <p id={ERROR_ID} role="alert" className={errorClass}>
          {error.message}
        </p>
      )}
      <input
        id={FIELD_ID}
        type="email"
        autoComplete="email"
        autoFocus
        value={value}
        disabled={sending}
        placeholder={copy.emailPlaceholder}
        aria-invalid={invalid || undefined}
        aria-describedby={error ? ERROR_ID : undefined}
        onChange={(e) => setValue(e.target.value)}
        className={inputClass}
      />
      {refusal && (
        <p id={ERROR_ID} role="alert" className={`mt-[calc(6*var(--fpx))] ${errorClass}`}>
          {error.message}
        </p>
      )}
    </form>
  );

  const full = isMobile;
  const cancel = (
    <Button
      fullWidth={full}
      sx={{ ...secondaryButtonSx, ...fpxSx, ...disabledCancelSx }}
      onClick={onClose}
      disabled={sending}
    >
      {copy.cancel}
    </Button>
  );
  const primary = sent ? (
    <Button fullWidth={full} sx={{ ...primaryButtonSx, ...fpxSx }} onClick={onClose}>
      {copy.done}
    </Button>
  ) : (
    <Button
      fullWidth={full}
      sx={{
        ...primaryButtonSx,
        ...fpxSx,
        ...(!full && (!retry || sending) ? { width: "calc(180*var(--fpx))" } : null),
      }}
      onClick={submit}
      disabled={sending}
    >
      {sending ? (
        <span className="inline-flex items-center gap-[calc(8*var(--fpx))]">
          <ButtonSpinner />
          {copy.signingUp}
        </span>
      ) : retry ? (
        copy.tryAgain
      ) : (
        copy.signUp
      )}
    </Button>
  );

  if (isMobile) {
    return (
      <SubscribeSheet
        titleId={EMAIL_SIGNUP_TITLE_ID}
        title={title}
        titleClassName="text-title-sm font-bold text-ink [overflow-wrap:anywhere]"
        dismissable
        onDismiss={onClose}
        closeAriaLabel={copy.closeAriaLabel}
        footer={
          <>
            {primary}
            {!sent && cancel}
          </>
        }
      >
        <p className={bodyClass}>{bodyText}</p>
        {field}
      </SubscribeSheet>
    );
  }

  return (
    <Popup
      titleId={EMAIL_SIGNUP_TITLE_ID}
      title={title}
      titleClassName="self-start min-w-0 text-title-sm font-bold text-ink [overflow-wrap:anywhere]"
      onClose={onClose}
      closeAriaLabel={copy.closeAriaLabel}
      footer={
        <>
          {!sent && cancel}
          {primary}
        </>
      }
    >
      <p className={bodyClass}>{bodyText}</p>
      {field}
    </Popup>
  );
}
