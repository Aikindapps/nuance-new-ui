import { useState } from "react";
import { Principal } from "@icp-sdk/core/principal";
import { useActors } from "../../contexts/useActors";
import { publicationPlansCopy as c } from "../../constants/copy";
import { PLAN_ORDER, toUpdateModel } from "./planForm";
import { useSubscriptionPlans } from "./useSubscriptionPlans";

function isValidPrincipal(text: string): boolean {
  try {
    return Principal.fromText(text).toText() === text;
  } catch {
    return false;
  }
}

// A publication's subscription plans + payment address on
// /publication/:handle/manage/settings (NIC-1149). The record is keyed by the
// publication canister id. publicationInformation is ALWAYS sent on the NUA
// write: without it the canister saves the editor's own personal plans.
export function usePublicationSubscriptionPlans(canisterId: string) {
  const actors = useActors();

  // Card calls are authorised as an editor of the publication.
  const authorize = async (nonce: string): Promise<void> => {
    const r = await actors.authorizeForProxyAsEditor(canisterId, nonce);
    if (r.__kind__ === "err") throw new Error(r.err);
  };

  const [receiver, setReceiver] = useState("");
  const [baselineReceiver, setBaselineReceiver] = useState("");
  const [seeded, setSeeded] = useState(false);

  // Resolved below once the shared hook has the details; the owner callbacks
  // only run at save time, after those values exist.
  const trimmed = receiver.trim();
  const receiverDirty = trimmed !== baselineReceiver;

  // Needs the form, so it is computed from the shared hook's state below.
  const stateRef: { storedReceiver: string; allOff: boolean } = {
    storedReceiver: "",
    allOff: true,
  };

  const effectiveFor = (allOff: boolean, stored: string): string | null => {
    if (isValidPrincipal(trimmed)) return trimmed;
    if (trimmed === "" && allOff && stored !== "") return stored;
    return null;
  };

  const plans = useSubscriptionPlans({
    queryKey: ["publication-subscription-plans", canisterId],
    id: canisterId,
    authorize,
    extraDirty: receiverDirty,
    usdSaveError: c.usdSaveError,
    buildModel: (form) => {
      const allOff = PLAN_ORDER.every((p) => !form[p].on);
      const eff = effectiveFor(allOff, stateRef.storedReceiver);
      if (eff === null) throw new Error(c.paymentError);
      return toUpdateModel(form, [Principal.fromText(eff), canisterId]);
    },
    onNuaSaved: () => {
      const eff = effectiveFor(stateRef.allOff, stateRef.storedReceiver);
      if (eff !== null) {
        setBaselineReceiver(eff);
        setReceiver(eff);
      }
    },
  });

  const stored = plans.details?.paymentReceiverPrincipalId ?? "";
  const storedValid = isValidPrincipal(stored) ? stored : "";
  stateRef.storedReceiver = storedValid;
  stateRef.allOff = plans.form === null || PLAN_ORDER.every((p) => !plans.form![p].on);

  // Seeded ONCE together with the form.
  if (!seeded && plans.form !== null) {
    setSeeded(true);
    setReceiver(storedValid);
    setBaselineReceiver(storedValid);
  }

  const anyOn = plans.form !== null && PLAN_ORDER.some((p) => plans.form![p].on);
  const effectiveReceiver = effectiveFor(stateRef.allOff, storedValid);
  const receiverInvalid =
    plans.form !== null &&
    (plans.isPlansDirty || receiverDirty || anyOn) &&
    effectiveReceiver === null;

  const isDirty = (usdActive: boolean): boolean => plans.isDirty(usdActive) || receiverDirty;

  const hasErrors = (usdActive: boolean): boolean => plans.hasErrors(usdActive) || receiverInvalid;

  return {
    ...plans,
    isDirty,
    hasErrors,
    receiver,
    setReceiver,
    receiverInvalid,
    authorize,
  };
}
