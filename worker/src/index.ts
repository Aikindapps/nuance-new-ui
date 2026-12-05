// Cloudflare Worker in front of nuance.xyz: listed fetchers that cannot run
// JavaScript get a readable copy of public articles, writers and publications
// built live from the canisters; every other request passes through to the
// site. See docs/cloudflare-worker.md.

import { createHandler } from "./handler";
import { liveData } from "./data";

export type Env = { ORIGIN?: string };

// The asset canister's own address, not the custom domain.
const DEFAULT_ORIGIN = "https://exwqn-uaaaa-aaaaf-qaeaa-cai.icp0.io";

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const handler = createHandler({
      origin: (env?.ORIGIN || DEFAULT_ORIGIN).replace(/\/+$/, ""),
      fetchOrigin: (req) => fetch(req),
      data: liveData,
    });
    return handler(request);
  },
};
