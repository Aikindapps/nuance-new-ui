import { CARD_SERVER_URL, newNonce } from "../article/purchase/cardCheckout";

// The writer-side calls to the off-chain card-payment server (NIC-618, D-627).
// Authorised like the reader checkout in cardCheckout.ts: a fresh nonce is
// stored on the Subscription canister through the writer's own identity
// (authorize), then POSTed; the server consumes it. The server is switched off
// today (D-495), so every call may fail with a network/CORS error or 503: all
// three functions return an error result and never throw.

type Authorize = (nonce: string) => Promise<void>;

type PostResult =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; message: string };

async function post(
  path: string,
  fields: Record<string, unknown>,
  authorize: Authorize,
  fetchImpl: typeof fetch,
): Promise<PostResult> {
  const nonce = newNonce();
  try {
    await authorize(nonce);
  } catch (e: unknown) {
    return { ok: false, message: e instanceof Error ? e.message : "authorize failed" };
  }

  let res: Response;
  try {
    res = await fetchImpl(`${CARD_SERVER_URL}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fields, nonce }),
    });
  } catch (e: unknown) {
    return { ok: false, message: e instanceof Error ? e.message : "network error" };
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const rec = (body ?? {}) as Record<string, unknown>;
  if (!res.ok) {
    return {
      ok: false,
      message: typeof rec.error === "string" ? rec.error : `HTTP ${res.status}`,
    };
  }
  return { ok: true, body: rec };
}

export type OnboardLinkResult =
  | { kind: "url"; url: string }
  | { kind: "error"; message: string };

// Stripe's hosted setup link; creates the writer's Express account or reuses it.
export async function createOnboardLink({
  authorize,
  writerId,
  returnUrl,
  fetchImpl = fetch,
}: {
  authorize: Authorize;
  writerId: string;
  // NIC-624: today's server ignores it; the petition asks it to send writers
  // back here with ?stripe_onboard=complete or =refresh.
  returnUrl: string;
  fetchImpl?: typeof fetch;
}): Promise<OnboardLinkResult> {
  const r = await post("onboard", { writerId, returnUrl }, authorize, fetchImpl);
  if (!r.ok) return { kind: "error", message: r.message };
  const url = r.body.url;
  if (typeof url !== "string" || !/^https:\/\//.test(url)) {
    return { kind: "error", message: "no onboarding url" };
  }
  return { kind: "url", url };
}

export type AccountStatusResult =
  | { kind: "ok"; active: boolean }
  | { kind: "error" };

// Whether the writer's Stripe account can take payments. The server also
// writes it to the canister's stripeIsActive.
export async function fetchAccountStatus({
  authorize,
  writerId,
  fetchImpl = fetch,
}: {
  authorize: Authorize;
  writerId: string;
  fetchImpl?: typeof fetch;
}): Promise<AccountStatusResult> {
  const r = await post("account-status", { writerId }, authorize, fetchImpl);
  if (!r.ok || typeof r.body.active !== "boolean") return { kind: "error" };
  return { kind: "ok", active: r.body.active };
}

export type CardPriceResult =
  | { kind: "ok" }
  | { kind: "error"; message: string };

// Each call creates a NEW Stripe price and replaces the stored one for the
// interval, so callers send only prices that changed.
export async function createCardPrice({
  authorize,
  writerId,
  interval,
  usdAmountCents,
  fetchImpl = fetch,
}: {
  authorize: Authorize;
  writerId: string;
  interval: "Weekly" | "Monthly" | "Annually";
  usdAmountCents: string;
  fetchImpl?: typeof fetch;
}): Promise<CardPriceResult> {
  const r = await post(
    "create-price",
    { writerId, interval, usdAmountCents },
    authorize,
    fetchImpl,
  );
  return r.ok ? { kind: "ok" } : { kind: "error", message: r.message };
}
