import { useCallback, useRef, useState } from "react";
import { useActors } from "../../contexts/useActors";
import { readLinkParam } from "./linkParams";

// State machine of /unsubscribe (NIC-1153). Opening the page never calls the
// server; only submit() does.
export type UnsubscribeState =
  | "asking"
  | "working"
  | "unsubscribed"
  | "nothing"
  | "invalid"
  | "unreachable";

const NO_SUBSCRIPTION_ERR = "No subscription found for this email.";

export function useUnsubscribeLink(search: string): {
  state: UnsubscribeState;
  email: string | null;
  submit: () => void;
} {
  const actors = useActors();
  const token = readLinkParam(search, "token");
  const email = readLinkParam(search, "email");
  const [state, setState] = useState<UnsubscribeState>("asking");
  // Synchronous lock: a double click or Enter+click must send one call.
  const locked = useRef(false);

  const submit = useCallback(() => {
    if (token === null || email === null || locked.current) return;
    locked.current = true;
    setState("working");
    actors
      .unsubscribeEmailByToken(token, email)
      .then((result) => {
        if (result.__kind__ === "ok") return "unsubscribed" as const;
        return result.err.trim() === NO_SUBSCRIPTION_ERR ? ("nothing" as const) : ("invalid" as const);
      })
      .catch(() => "unreachable" as const)
      .then((next) => {
        locked.current = false;
        setState(next);
      });
  }, [actors, token, email]);

  return { state: token === null || email === null ? "invalid" : state, email, submit };
}
