import { useQuery } from "@tanstack/react-query";
import { useActors } from "../../contexts/useActors";
import { useAuth } from "../../contexts/useAuth";
import { emailSubscribedKey, type EmailSignupTarget } from "./emailSignup";

// Does the signed-in reader already get this writer's / publication's emails?
// Signed out, loading or a failed call = false.
export function useEmailSubscribed(target: EmailSignupTarget) {
  const actors = useActors();
  const { status, principal } = useAuth();
  const enabled = status === "authenticated" && principal !== null;
  const key = emailSubscribedKey(principal ? principal.toText() : "", target);
  const query = useQuery({
    queryKey: key,
    queryFn: () =>
      actors.isEmailSubscribedByCaller(
        target.handle,
        target.kind === "publication" ? target.canisterId : null,
      ),
    enabled,
    // A reader who confirms the email link in another tab sees the on-state
    // on return.
    refetchOnWindowFocus: true,
  });
  return { subscribed: enabled && query.data === true, key };
}
