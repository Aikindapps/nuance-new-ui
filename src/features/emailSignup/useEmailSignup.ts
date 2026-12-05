import { useCallback, useEffect, useRef, useState } from "react";
import { useActors } from "../../contexts/useActors";
import { emailSignupCopy as copy } from "./emailSignupCopy";
import {
  confirmBaseFor,
  isValidSignupEmail,
  refusalMessage,
  type EmailSignupTarget,
} from "./emailSignup";

export type EmailSignupStatus = "form" | "sending" | "sent";
// invalid = the client check failed (no call); refusal = the server or the
// network said no.
export type EmailSignupError = { kind: "invalid" | "refusal"; message: string };

export function useEmailSignup(target: EmailSignupTarget) {
  const actors = useActors();
  const [value, setValueState] = useState("");
  const [status, setStatus] = useState<EmailSignupStatus>("form");
  const [error, setError] = useState<EmailSignupError | null>(null);
  const [sentEmail, setSentEmail] = useState("");
  // The server refused at least once: the primary reads "Try again".
  const [retry, setRetry] = useState(false);
  // Synchronous lock: a double click or Enter+click must send one call.
  const locked = useRef(false);
  // Closing mid-send: the reply is ignored.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const setValue = useCallback((next: string) => {
    setValueState(next);
    setError(null);
    setRetry(false);
  }, []);

  const submit = useCallback(() => {
    if (locked.current) return;
    const email = value.trim();
    if (!isValidSignupEmail(email)) {
      setError({ kind: "invalid", message: copy.errInvalid });
      return;
    }
    locked.current = true;
    setError(null);
    setStatus("sending");
    const base = confirmBaseFor(window.location.origin);
    Promise.resolve()
      .then(() =>
        target.kind === "writer"
          ? actors.subscribeToAuthorByEmail(target.handle, email, base)
          : actors.subscribeToPublicationByEmail(
              target.canisterId,
              target.handle,
              target.name,
              email,
              base,
            ),
      )
      .then((result) => {
        if (result.__kind__ === "ok") {
          return { ok: true as const };
        }
        return { ok: false as const, message: refusalMessage(result.err, target) };
      })
      .catch(() => ({ ok: false as const, message: copy.errUnreachable }))
      .then((outcome) => {
        locked.current = false;
        if (!alive.current) return;
        if (outcome.ok) {
          setSentEmail(email);
          setStatus("sent");
          return;
        }
        setError({ kind: "refusal", message: outcome.message });
        setRetry(true);
        setStatus("form");
      });
  }, [actors, target, value]);

  return { value, setValue, status, error, retry, sentEmail, submit };
}
