import { emailSignupCopy as copy } from "./emailSignupCopy";

export type EmailSignupTarget =
  | { kind: "writer"; handle: string; name: string }
  | { kind: "publication"; canisterId: string; handle: string; name: string };

// The live site's canister. UAT and local dev get the nuance.xyz link
// (decision D-636): the server only trusts the bases listed below.
export const LIVE_ASSETS_CANISTER_ID = "exwqn-uaaaa-aaaaf-qaeaa-cai";

const DEFAULT_BASE = "https://nuance.xyz/verify-email";

// Mirrors the server's email check, on the trimmed value.
export function isValidSignupEmail(raw: string): boolean {
  const email = raw.trim();
  if (email.length < 3 || email.length > 254) return false;
  for (let i = 0; i < email.length; i++) {
    const code = email.charCodeAt(i);
    if (code <= 32 || code === 127) return false;
  }
  const parts = email.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (local.length === 0) return false;
  if (!domain.includes(".")) return false;
  if (domain.startsWith(".") || domain.includes("..")) return false;
  return !email.endsWith(".");
}

// The confirm-link base the server will accept for this page's origin.
export function confirmBaseFor(origin: string): string {
  if (
    origin === "https://nuance.xyz" ||
    origin === "https://www.nuance.xyz" ||
    origin === "http://localhost:8081"
  ) {
    return origin + "/verify-email";
  }
  const canisterOrigin = new RegExp(
    "^https://" +
      LIVE_ASSETS_CANISTER_ID.replace(/\./g, "\\.") +
      "\\.(raw\\.)?(icp0\\.io|ic0\\.app)$",
  );
  if (canisterOrigin.test(origin)) {
    return origin + "/verify-email";
  }
  return DEFAULT_BASE;
}

// Server refusal string -> words for the reader.
export function refusalMessage(err: string, target: EmailSignupTarget): string {
  const e = err.trim();
  switch (e) {
    case "Invalid email address.":
      return copy.errInvalid;
    case "You're already subscribed.":
      return copy.errAlreadySubscribed.replace("{name}", () => target.name);
    case "Too many verification emails sent recently. Try again later.":
      return copy.errRateLimited;
    case "You cannot subscribe to your own email broadcasts.":
      return copy.errOwn;
    case "Author not found.":
    case "Publication target is invalid.":
      return target.kind === "writer"
        ? copy.errWriterNotFound
        : copy.errPublicationNotFound;
    default:
      return copy.errCouldntSend;
  }
}
