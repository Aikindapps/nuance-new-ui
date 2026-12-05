import { useCallback, useEffect, useRef, useState } from "react";
import { useActors } from "../../contexts/useActors";
import type { ActorsValue } from "../../contexts/useActors";
import { readLinkParam } from "./linkParams";

// State machine of /verify-email (NIC-1153).
export type ConfirmState =
  | { kind: "checking" }
  | { kind: "incomplete" }
  | { kind: "subscribed"; name: string | null; href: string }
  | { kind: "unrecognised" }
  | { kind: "expired" }
  | { kind: "unreachable" };

const EXPIRED_ERR = "Verification token has expired. Please subscribe again.";
const LOOKUP_CAP_MS = 4000;

type Lookup = { name: string; href: string };

// Name + link of the subscribed writer/publication. Best effort, capped at 4 s;
// any failure falls back to the handle and the writer link, never an error.
function lookupTarget(actors: ActorsValue, handle: string): Promise<Lookup> {
  const lower = encodeURIComponent(handle.toLowerCase());
  const fallback: Lookup = { name: handle, href: "/" + lower };
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), LOOKUP_CAP_MS);
    Promise.allSettled([
      (async () => actors.getUserListItemByHandle(handle))(),
      (async () => actors.getPublicationCanisters())(),
    ])
      .then(([user, pubs]) => {
        let name = handle;
        if (user.status === "fulfilled" && user.value.__kind__ === "ok") {
          name = user.value.ok.displayName.trim() || handle;
        }
        const isPublication =
          pubs.status === "fulfilled" &&
          pubs.value.some(([h]) => h.toLowerCase() === handle.toLowerCase());
        resolve({ name, href: (isPublication ? "/publication/" : "/") + lower });
      })
      .finally(() => clearTimeout(timer));
  });
}

async function confirm(actors: ActorsValue, token: string): Promise<ConfirmState> {
  let result;
  try {
    result = await actors.verifyEmailSubscription(token);
  } catch {
    return { kind: "unreachable" };
  }
  if (result.__kind__ === "err") {
    return result.err.trim() === EXPIRED_ERR ? { kind: "expired" } : { kind: "unrecognised" };
  }
  const handle = result.ok.authorHandle.trim();
  if (handle === "") return { kind: "subscribed", name: null, href: "/" };
  const target = await lookupTarget(actors, handle);
  return { kind: "subscribed", ...target };
}

export function useConfirmEmail(search: string): {
  state: ConfirmState;
  retry: () => void;
} {
  const actors = useActors();
  const token = readLinkParam(search, "token");
  const [result, setResult] = useState<ConfirmState>({ kind: "checking" });
  const [attempt, setAttempt] = useState(0);
  // The in-flight verify call. Tokens are single use, so it must start once per
  // open (StrictMode and actors identity changes re-run the effect): each run
  // only subscribes to this promise with its own ignore flag (NIC-1153).
  const call = useRef<{ token: string; promise: Promise<ConfirmState> } | null>(null);

  useEffect(() => {
    if (token === null) return;
    if (call.current?.token !== token) {
      call.current = { token, promise: confirm(actors, token) };
    }
    let ignore = false;
    call.current.promise.then((next) => {
      if (!ignore) setResult(next);
    });
    return () => {
      ignore = true;
    };
  }, [actors, token, attempt]);

  const retry = useCallback(() => {
    call.current = null;
    setResult({ kind: "checking" });
    setAttempt((n) => n + 1);
  }, []);

  return { state: token === null ? { kind: "incomplete" } : result, retry };
}
