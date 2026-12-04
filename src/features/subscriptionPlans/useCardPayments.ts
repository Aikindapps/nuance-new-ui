import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useActors } from "../../contexts/useActors";
import { useAuth } from "../../contexts/useAuth";
import { useToast } from "../../services/toast";
import { subscriptionPlansCopy as c } from "../../constants/copy";
import type { WriterSubscriptionDetails } from "../../candid/Subscription/Subscription";
import { openCheckoutTab } from "../article/purchase/cardCheckout";
import { createOnboardLink, fetchAccountStatus } from "./cardSettingsServer";

const RECHECK_MS = 30_000;
const BACK_PARAM = "stripe_onboard";

export type StripeStage = "notConnected" | "opening" | "error" | "setup" | "connected";

// The card-payments switch and the Stripe state of the writer's plans section
// (NIC-618, D-627). `details`: undefined while loading / failed, null for a
// writer with no record.
export function useCardPayments(
  details: WriterSubscriptionDetails | null | undefined,
  refetchDetails: () => unknown,
  // A publication's card settings (NIC-1149); absent = the writer's own.
  owner?: {
    payeeId: string;
    authorize: (nonce: string) => Promise<void>;
    returnPath: string;
  },
) {
  const actors = useActors();
  const { principal } = useAuth();
  const toast = useToast();
  const principalText = owner
    ? owner.payeeId
    : principal
      ? principal.toText()
      : null;
  const authorize = owner ? owner.authorize : actors.authorizeForProxy;
  const returnPath = owner ? owner.returnPath : "/profile/edit";

  // The switch is ON when a Stripe account exists. Nothing the app can call
  // stops card payments, so from then on it is locked ON (D-629, NIC-624).
  const [onboarded, setOnboarded] = useState(false);
  const [userOn, setUserOn] = useState(false);
  const hasAccount = !!details?.stripeAccountId || onboarded;
  const switchOn = hasAccount || userOn;

  const toggleSwitch = () => {
    if (hasAccount) {
      toast.show(c.cardLockedToast, "error");
      return;
    }
    setUserOn(!switchOn);
  };

  // Account status: the server's answer wins; until it answers (or if it
  // fails) the stored flag is used, without an error.
  const [statusActive, setStatusActive] = useState<boolean | null>(null);
  const [statusSettled, setStatusSettled] = useState(false);
  const active = statusActive ?? details?.stripeIsActive ?? false;
  const storedActiveRef = useRef(false);
  const lastCheckRef = useRef(0);
  const checkedRef = useRef(false);

  useEffect(() => {
    storedActiveRef.current = details?.stripeIsActive ?? false;
  }, [details]);

  const checkStatus = useCallback(async () => {
    if (!principalText) return;
    lastCheckRef.current = Date.now();
    const res = await fetchAccountStatus({
      authorize,
      writerId: principalText,
    });
    if (res.kind === "ok") {
      setStatusActive(res.active);
      // The server has just written "active" to the canister.
      if (res.active && !storedActiveRef.current) void refetchDetails();
    }
    setStatusSettled(true);
  }, [authorize, principalText, refetchDetails]);

  useEffect(() => {
    if (!hasAccount || !principalText || checkedRef.current) return;
    checkedRef.current = true;
    void checkStatus();
  }, [hasAccount, principalText, checkStatus]);

  // A writer who finished on Stripe in the other tab sees Connected on return.
  const incomplete = hasAccount && !active;
  useEffect(() => {
    if (!incomplete) return;
    const onFocus = () => {
      if (Date.now() - lastCheckRef.current >= RECHECK_MS) void checkStatus();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [incomplete, checkStatus]);

  // Back from Stripe (NIC-624 asks the server to return writers with
  // ?stripe_onboard=complete|refresh): drop the param at once so a reload does
  // not repeat this, then toast once if setup is not finished.
  const [searchParams, setSearchParams] = useSearchParams();
  const backRef = useRef(
    ["complete", "refresh"].includes(
      new URLSearchParams(window.location.search).get(BACK_PARAM) ?? "",
    ),
  );
  const hasBackParam = searchParams.has(BACK_PARAM);
  useEffect(() => {
    if (!hasBackParam) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete(BACK_PARAM);
        return next;
      },
      { replace: true },
    );
  }, [hasBackParam, setSearchParams]);

  useEffect(() => {
    if (!backRef.current || details === undefined) return;
    if (hasAccount && !statusSettled) return;
    backRef.current = false;
    if (!active) toast.show(c.setupToast, "error");
  }, [details, hasAccount, statusSettled, active, toast]);

  // Connect / Try again / Finish setup.
  const [opening, setOpening] = useState(false);
  const [connectFailed, setConnectFailed] = useState(false);
  const busyRef = useRef(false);

  const connect = () => {
    if (busyRef.current) return;
    busyRef.current = true;
    // Synchronous, inside the click, so pop-up blockers allow the tab.
    const tab = openCheckoutTab(c.opening);
    setOpening(true);
    setConnectFailed(false);
    void (async () => {
      const res = principalText
        ? await createOnboardLink({
            authorize,
            writerId: principalText,
            returnUrl: window.location.origin + returnPath,
          })
        : ({ kind: "error", message: "not signed in" } as const);
      busyRef.current = false;
      setOpening(false);
      if (res.kind === "url") {
        if (tab && !tab.closed) {
          tab.location.href = res.url;
        } else {
          window.location.assign(res.url);
        }
        setOnboarded(true);
        void refetchDetails();
        return;
      }
      if (tab && !tab.closed) tab.close();
      setConnectFailed(true);
    })();
  };

  let stage: StripeStage;
  if (!hasAccount) {
    stage = opening ? "opening" : connectFailed ? "error" : "notConnected";
  } else {
    stage = active ? "connected" : "setup";
  }

  return {
    switchOn,
    toggleSwitch,
    stage,
    opening,
    connectFailed,
    connect,
    // Card prices are shown (and count for dirty / validation / save).
    usdActive: switchOn && stage === "connected",
  };
}
