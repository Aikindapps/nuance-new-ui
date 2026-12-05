import Button from "@mui/material/Button";
import { Link, useLocation } from "react-router-dom";
import { ButtonSpinner } from "../components/ui/ButtonSpinner";
import { primaryButtonSx } from "../components/ui/modalButtons";
import { EMAIL_LINK_CLASS, EmailLinkPage } from "../features/emailLinks/EmailLinkPage";
import { emailLinksCopy } from "../features/emailLinks/emailLinksCopy";
import { useUnsubscribeLink } from "../features/emailLinks/useUnsubscribeLink";

// /unsubscribe?token=T&email=E -- opened from an email's Unsubscribe link
// (NIC-1153). Opening changes nothing; only the button calls the server.

// primaryButtonSx scaled with the page, fixed width so the busy state doesn't jump.
const buttonSx = [
  ...(Array.isArray(primaryButtonSx) ? primaryButtonSx : [primaryButtonSx]),
  {
    width: "calc(224*var(--fpx))",
    height: "calc(48*var(--fpx))",
    px: "calc(24*var(--fpx))",
  },
];

export function Unsubscribe() {
  const { search } = useLocation();
  const { state, email, submit } = useUnsubscribeLink(search);
  const copy = emailLinksCopy;
  const c = copy.unsubscribe;
  const shown = email ?? "";
  const home = (
    <Link to="/" className={`mt-8 inline-block ${EMAIL_LINK_CLASS}`}>
      {copy.homeLink}
    </Link>
  );

  switch (state) {
    case "asking":
    case "working": {
      const working = state === "working";
      return (
        <EmailLinkPage heading={c.askingHeading} body={c.askingBody(shown)} busy={working}>
          <div className="mt-8 flex flex-col items-center gap-4">
            <Button sx={buttonSx} onClick={submit} disabled={working}>
              {working ? (
                <span className="inline-flex items-center gap-[calc(8*var(--fpx))]">
                  <ButtonSpinner />
                  {c.unsubscribing}
                </span>
              ) : (
                c.unsubscribe
              )}
            </Button>
            {working ? (
              <span aria-disabled="true" className={`${EMAIL_LINK_CLASS} opacity-50`}>
                {c.keep}
              </span>
            ) : (
              <Link to="/" className={EMAIL_LINK_CLASS}>
                {c.keep}
              </Link>
            )}
          </div>
        </EmailLinkPage>
      );
    }
    case "unsubscribed":
      return (
        <EmailLinkPage heading={c.doneHeading} body={c.doneBody(shown)}>
          {home}
        </EmailLinkPage>
      );
    case "nothing":
      return (
        <EmailLinkPage heading={c.nothingHeading} body={c.nothingBody(shown)}>
          {home}
        </EmailLinkPage>
      );
    case "invalid":
      return (
        <EmailLinkPage heading={c.invalidHeading} body={c.invalidBody}>
          {home}
        </EmailLinkPage>
      );
    case "unreachable":
      return (
        <EmailLinkPage heading={c.unreachableHeading} body={c.unreachableBody}>
          <button type="button" onClick={submit} className={`mt-8 inline-block ${EMAIL_LINK_CLASS}`}>
            {copy.tryAgain}
          </button>
        </EmailLinkPage>
      );
  }
}
