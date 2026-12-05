import Button from "@mui/material/Button";
import { Popup } from "../../components/ui/Popup";
import { ButtonSpinner } from "../../components/ui/ButtonSpinner";
import { primaryButtonSx, secondaryButtonSx } from "../../components/ui/modalButtons";
import { SubscribeSheet } from "../article/purchase/SubscribeSheet";
import { useIsMobileViewport } from "../../lib/useIsMobileViewport";
import { emailSignupCopy as copy } from "./emailSignupCopy";
import type { EmailSignupTarget } from "./emailSignup";
import { useEmailStop } from "./useEmailStop";
import { disabledCancelSx, fpxSx } from "./windowButtonSx";

// DOM id for the Modal service's aria-labelledby.
export const EMAIL_STOP_TITLE_ID = "email-stop-title";

const ERROR_ID = "email-stop-error";

// Confirm window for stopping a writer's / publication's emails, in the
// desktop popup or the phone sheet (same seam as EmailSignupWindow).
export function EmailStopWindow({
  target,
  onStopped,
  onClose,
}: {
  target: EmailSignupTarget;
  onStopped: () => void | Promise<void>;
  onClose: () => void;
}) {
  const isMobile = useIsMobileViewport();
  const { status, unsubscribe } = useEmailStop(target, onStopped, onClose);

  const working = status === "working";
  const failed = status === "error";

  const title = copy.stopTitle.replace("{name}", () => target.name);
  const bodyText = copy.stopBody.replace("{name}", () => target.name);

  const textClass = isMobile
    ? "mt-4 text-[length:calc(16*var(--fpx))] font-normal leading-[calc(24*var(--fpx))]"
    : "mt-2 max-w-[calc(400*var(--fpx))] text-body font-normal";

  const full = isMobile;
  const keep = (
    <Button
      fullWidth={full}
      sx={{ ...secondaryButtonSx, ...fpxSx, ...disabledCancelSx }}
      onClick={onClose}
      disabled={working}
    >
      {copy.keep}
    </Button>
  );
  const primary = (
    <Button
      fullWidth={full}
      sx={{
        ...primaryButtonSx,
        ...fpxSx,
        ...(!full ? { width: "calc(200*var(--fpx))" } : null),
      }}
      onClick={unsubscribe}
      disabled={working}
    >
      {working ? (
        <span className="inline-flex items-center gap-[calc(8*var(--fpx))]">
          <ButtonSpinner />
          {copy.unsubscribing}
        </span>
      ) : failed ? (
        copy.tryAgain
      ) : (
        copy.unsubscribe
      )}
    </Button>
  );

  const content = (
    <>
      <p className={`${textClass} text-ink-80`}>{bodyText}</p>
      {failed && (
        <p id={ERROR_ID} role="alert" className={`${textClass} text-notification`}>
          {copy.errStop}
        </p>
      )}
    </>
  );

  if (isMobile) {
    return (
      <SubscribeSheet
        titleId={EMAIL_STOP_TITLE_ID}
        title={title}
        titleClassName="text-title-sm font-bold text-ink [overflow-wrap:anywhere]"
        dismissable
        onDismiss={onClose}
        closeAriaLabel={copy.closeAriaLabel}
        footer={
          <>
            {primary}
            {keep}
          </>
        }
      >
        {content}
      </SubscribeSheet>
    );
  }

  return (
    <Popup
      titleId={EMAIL_STOP_TITLE_ID}
      title={title}
      titleClassName="min-w-0 text-title-md font-bold text-ink [overflow-wrap:anywhere]"
      onClose={onClose}
      closeAriaLabel={copy.closeAriaLabel}
      footer={
        <>
          {keep}
          {primary}
        </>
      }
    >
      {content}
    </Popup>
  );
}
