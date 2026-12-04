import { useAuth } from "../../contexts/useAuth";
import { useActors } from "../../contexts/useActors";
import { subscriptionPlansCopy as c } from "../../constants/copy";
import { toUpdateModel } from "./planForm";
import { useSubscriptionPlans } from "./useSubscriptionPlans";

// The writer's own subscription plans on /profile/edit (NIC-1147). Saved by
// the page's Save button through save(). The shared logic lives in
// useSubscriptionPlans; the writer's model carries no publicationInformation.
export function useWriterSubscriptionPlans() {
  const actors = useActors();
  const { principal } = useAuth();
  const principalText = principal ? principal.toText() : null;
  return useSubscriptionPlans({
    queryKey: ["writer-subscription-plans", principalText],
    id: principalText,
    authorize: actors.authorizeForProxy,
    buildModel: (form) => toUpdateModel(form),
    usdSaveError: c.usdSaveError,
  });
}
