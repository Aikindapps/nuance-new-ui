import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { useActors } from "../../contexts/useActors";
import { LoginModal, LOGIN_MODAL_TITLE_ID } from "../../components/LoginModal/LoginModal";
import { useModal } from "../../services/modal";
import { stopOutcome, type EmailSignupTarget } from "./emailSignup";

export type EmailStopStatus = "confirm" | "working" | "error";

// No useToast() here: the modal service renders windows outside ToastProvider.
// The toast comes in through onStopped.
export function useEmailStop(
  target: EmailSignupTarget,
  onStopped: () => void | Promise<void>,
  onClose: () => void,
) {
  const actors = useActors();
  const modal = useModal();
  const [status, setStatus] = useState<EmailStopStatus>("confirm");
  // Synchronous lock: a double click or Enter+click must send one call.
  const locked = useRef(false);
  // Closing mid-call: the reply must not touch a window opened since.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const unsubscribe = useCallback(() => {
    if (locked.current) return;
    locked.current = true;
    setStatus("working");
    Promise.resolve()
      .then(() =>
        actors.unsubscribeEmailByCaller(
          target.handle,
          target.kind === "publication" ? target.canisterId : null,
        ),
      )
      .then((result) => stopOutcome(result))
      .catch(() => "error" as const)
      .then(async (outcome) => {
        locked.current = false;
        if (outcome === "done") {
          try {
            await onStopped();
          } catch {
            // the emails are off either way; still close the window
          }
          if (alive.current) onClose();
          return;
        }
        if (!alive.current) return;
        if (outcome === "login") {
          modal.open(createElement(LoginModal), { ariaLabelledBy: LOGIN_MODAL_TITLE_ID });
          return;
        }
        setStatus("error");
      });
  }, [actors, target, onStopped, onClose, modal]);

  return { status, unsubscribe };
}
