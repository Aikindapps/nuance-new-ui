import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useModal } from "../../services/modal";
import { useToast } from "../../services/toast";
import { EmailSignupWindow, EMAIL_SIGNUP_TITLE_ID } from "./EmailSignupWindow";
import { EmailStopWindow, EMAIL_STOP_TITLE_ID } from "./EmailStopWindow";
import { emailSignupCopy } from "./emailSignupCopy";
import type { EmailSignupTarget } from "./emailSignup";
import { useEmailSubscribed } from "./useEmailSubscribed";

// Outline button that opens the email-signup window (NIC-1154), or the stop
// window when the signed-in reader already gets the emails.
export function EmailUpdatesButton({
  target,
  className,
}: {
  target: EmailSignupTarget;
  className?: string;
}) {
  const modal = useModal();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { subscribed, key } = useEmailSubscribed(target);

  // Runs from the stop window, which lives outside ToastProvider: the toast
  // has to be shown from here.
  const onStopped = useCallback(async () => {
    // A cancelled in-flight refetch reverts its state asynchronously; wait
    // for it so it can't overwrite the new value.
    await queryClient.cancelQueries({ queryKey: key });
    queryClient.setQueryData(key, false);
    toast.show(
      emailSignupCopy.stopped.replace("{name}", () => target.name),
      "success",
    );
  }, [queryClient, key, toast, target.name]);

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() =>
        subscribed
          ? modal.open(
              <EmailStopWindow
                target={target}
                onStopped={onStopped}
                onClose={modal.close}
              />,
              { ariaLabelledBy: EMAIL_STOP_TITLE_ID },
            )
          : modal.open(<EmailSignupWindow target={target} onClose={modal.close} />, {
              ariaLabelledBy: EMAIL_SIGNUP_TITLE_ID,
            })
      }
      className={[
        "h-[calc(48*var(--fpx))] shrink-0 cursor-pointer whitespace-nowrap rounded-card border border-brand-purple bg-white px-6 text-body font-medium text-brand-purple hover:bg-brand-purple-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {subscribed ? emailSignupCopy.onLabel : emailSignupCopy.buttonLabel}
    </button>
  );
}
