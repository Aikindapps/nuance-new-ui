import { Link, useLocation } from "react-router-dom";
import { EMAIL_LINK_CLASS, EmailLinkPage } from "../features/emailLinks/EmailLinkPage";
import { emailLinksCopy } from "../features/emailLinks/emailLinksCopy";
import { useConfirmEmail } from "../features/emailLinks/useConfirmEmail";

// /verify-email?token=T -- opened from the confirm-your-email link (NIC-1153).
export function VerifyEmail() {
  const { search } = useLocation();
  const { state, retry } = useConfirmEmail(search);
  const copy = emailLinksCopy;
  const c = copy.confirm;
  const home = (
    <Link to="/" className={`mt-8 inline-block ${EMAIL_LINK_CLASS}`}>
      {copy.homeLink}
    </Link>
  );

  switch (state.kind) {
    case "checking":
      return <EmailLinkPage spinner busy heading={c.checkingHeading} body={c.checkingBody} />;
    case "subscribed":
      return (
        <EmailLinkPage
          heading={c.subscribedHeading}
          body={state.name ? c.subscribedBody(state.name) : c.subscribedBodyNoName}
        >
          {state.name ? (
            <Link to={state.href} className={`mt-8 inline-block ${EMAIL_LINK_CLASS}`}>
              {c.subscribedLink(state.name)}
            </Link>
          ) : (
            home
          )}
        </EmailLinkPage>
      );
    case "unrecognised":
      return (
        <EmailLinkPage heading={c.unrecognisedHeading} body={c.unrecognisedBody}>
          {home}
        </EmailLinkPage>
      );
    case "expired":
      return (
        <EmailLinkPage heading={c.expiredHeading} body={c.expiredBody}>
          {home}
        </EmailLinkPage>
      );
    case "incomplete":
      return (
        <EmailLinkPage heading={c.incompleteHeading} body={c.incompleteBody}>
          {home}
        </EmailLinkPage>
      );
    case "unreachable":
      return (
        <EmailLinkPage heading={c.unreachableHeading} body={c.unreachableBody}>
          <button type="button" onClick={retry} className={`mt-8 inline-block ${EMAIL_LINK_CLASS}`}>
            {copy.tryAgain}
          </button>
        </EmailLinkPage>
      );
  }
}
