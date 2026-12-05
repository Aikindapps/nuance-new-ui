import { useModal } from "../../services/modal";
import { EmailSignupWindow, EMAIL_SIGNUP_TITLE_ID } from "./EmailSignupWindow";
import { emailSignupCopy } from "./emailSignupCopy";
import type { EmailSignupTarget } from "./emailSignup";

// Outline button that opens the email-signup window (NIC-1154).
export function EmailUpdatesButton({
  target,
  className,
}: {
  target: EmailSignupTarget;
  className?: string;
}) {
  const modal = useModal();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() =>
        modal.open(<EmailSignupWindow target={target} onClose={modal.close} />, {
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
      {emailSignupCopy.buttonLabel}
    </button>
  );
}
