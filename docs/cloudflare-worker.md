# Readable copies for AI tools: the Cloudflare Worker (NIC-1161)

Runbook for Nick. Nothing here is done by the crew: you build, upload and switch on the Worker yourself.

## Before you start

- nuance.xyz is already an active zone in this Cloudflare account (its DNS is there today).
- Keep the Internet Computer's own setup for nuance.xyz as it is: the `_acme-challenge` and `_canister-id` records, and the domain's registration with the IC. The no-Worker path (step 3 below) and the rollback rely on it.
- `www.nuance.xyz` is not covered by the route. Leave its DNS record exactly as it is.

## 1. What it does

When an AI tool or link-preview fetcher (ChatGPT, Claude, Perplexity, Bing, Twitter/X, Facebook, LinkedIn, Slack, WhatsApp, Discord, Telegram, Apple, Amazon, …) asks for a public article, writer or publication on nuance.xyz, the Worker answers with a plain readable HTML page built live from the canisters. Every other request, including Google's crawlers and all people, passes straight through to the site unchanged.

**Switch it on only AFTER the new app is live on nuance.xyz**: the copies link to the new app's addresses (`/<writer>`, `/publication/<handle>`, `/<handle>/<id>-<bucket>/<slug>`).

Details worth knowing:

- Pass-through goes to the asset canister's own address, `https://exwqn-uaaaa-aaaaf-qaeaa-cai.icp0.io` (setting `ORIGIN` in `worker/wrangler.toml`), not to nuance.xyz.
- Sign-in is unaffected: Internet Identity uses `https://exwqn-uaaaa-aaaaf-qaeaa-cai.ic0.app` and the app talks to `https://icp-api.io` directly, so neither goes through nuance.xyz.
- If a canister is slow or down (more than 8 seconds), the fetcher simply gets the app, as it does today. The Worker never answers a copy with an error of its own.
- The list of fetchers is `worker/src/bots.ts`.

## 2. Build

```
git pull
npm ci
npm run build:worker
```

You should see `dist-worker/nuance-worker.js` reported at roughly 280 kB (about 82 kB gzip) and "built". `dist-worker/` is not committed.

## 3. Upload without switching on

```
npx wrangler@4.171.0 login
npx wrangler@4.171.0 deploy --config worker/wrangler.toml
```

`login` opens a browser: sign in to the Cloudflare account that owns nuance.xyz. `deploy` uploads the Worker named `nuance-readable-pages` and prints an address like `https://nuance-readable-pages.<your-subdomain>.workers.dev`. Nothing about nuance.xyz changes: there is no route in the file.

## 4. Check before switching on

Replace `$W` with the workers.dev address that deploy printed.

```
W=https://nuance-readable-pages.<your-subdomain>.workers.dev
P=/isaiahb/16721-434go-diaaa-aaaaf-qakwq-cai/caffeine-revolution-

# An AI fetcher: you should see HTTP 200 and an HTML page with the article text
curl -s -i -A "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)" "$W$P" | head -40

# A browser: you should see the app's index.html (a short page with <div id="root">), not the article text
curl -s --compressed -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" "$W$P" | head -c 600
```

Then open the workers.dev address in a browser: the app loads. Signing in will not work there; that is expected (Internet Identity only knows nuance.xyz and the canister address).

## 5. Switch on

In the Cloudflare dashboard, for the nuance.xyz zone, in this order. Do not skip ahead: each step has a check, and step 3 tests the site without the Worker.

1. **SSL/TLS > Edge Certificates**: Universal SSL is enabled and its certificate shows **Active**. Do not go further until it is Active. Then **SSL/TLS > Overview**: encryption mode **Full (strict)**.
2. **Security > Settings**, filter **Bot traffic**:
   - **Bot fight mode**: OFF.
   - **AI Crawler and Agent access policies**: allow Training, Search and Agent (user-action fetchers). Do not choose Disallow or Block for any of them.
   - **Bot Preference Sync** (the managed robots.txt): OFF.

   Why: Cloudflare's bot settings run before the Worker. If any of these is on, Cloudflare blocks or challenges ChatGPT, Claude and Perplexity before the Worker can answer them, or adds lines to robots.txt telling them to stay away. (Menu names change now and then; if one is not where this says, search the Security settings for "bot" or "AI".)
3. **DNS**: the `nuance.xyz` record, change from "DNS only" to **Proxied** (orange cloud). Add NO route yet. Do not touch `_acme-challenge`, `_canister-id`, `www` or any other record. Check right away:
   - The site opens and works in a browser.
   - `curl -sI https://nuance.xyz/ | grep -i cf-ray` prints a `cf-ray:` line.
   - robots.txt through nuance.xyz is byte-identical to the canister's own: run the commands below; the two hashes must be the same.

   ```
   curl -s https://nuance.xyz/robots.txt | shasum -a 256
   curl -s https://exwqn-uaaaa-aaaaf-qaeaa-cai.icp0.io/robots.txt | shasum -a 256
   ```

   This is also exactly what everyone gets if the Worker's free daily limit is ever used up (Fail open, see section 8), so it is worth seeing once.
4. **Workers Routes** (Workers & Pages > nuance-readable-pages > Settings > Domains & Routes, or the zone's Workers Routes): add route `nuance.xyz/*` to the Worker `nuance-readable-pages`. Set the request limit failure mode to **Fail open**.

## 6. Checks after switching on

```
P=/isaiahb/16721-434go-diaaa-aaaaf-qakwq-cai/caffeine-revolution-

# AI fetcher: HTTP 200, the article text, and a cf-ray header
curl -s -i -A "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)" "https://nuance.xyz$P" | head -40

# Browser UA: the app's index.html, and a cf-ray header
curl -s -i --compressed -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" "https://nuance.xyz$P" | head -20

# Still served by the site: the sign-in alternative origins
curl -s https://nuance.xyz/.well-known/ii-alternative-origins
```

- Both responses should include a `cf-ray:` header (this shows Cloudflare is now in front).
- In a browser: nuance.xyz loads and works, and an account made on the old app still signs in to the same account.
- `/.well-known/ii-alternative-origins` still prints the JSON list of origins.

A curl with a bot's name is not the real crawler, and Cloudflare may treat it differently, so the curl results above do not prove the real ones get through. The next day, check what Cloudflare did to the real traffic:

- **Security > Analytics > Events**: there should be no blocks or challenges for GPTBot, ClaudeBot, PerplexityBot, OAI-SearchBot or ChatGPT-User. If there are, the **Service** column names the setting that did it: switch that setting off.
- **Workers & Pages > nuance-readable-pages > Metrics**: it shows requests and few or no errors.

## 7. Rollback

1. Remove the Workers Route `nuance.xyz/*`. Copies stop; the site keeps working through Cloudflare.
2. Only if Cloudflare itself must go: in DNS, set the `nuance.xyz` record back to **DNS only** (grey cloud). Visitors then go straight to the IC as before.

**Caveat:** this only works if the IC still holds a valid certificate for nuance.xyz. While the proxy is on, Cloudflare's own certificate handling can interfere with the IC's certificate renewals (see the IC custom-domain guide). So before rolling back, check the IC certificate's expiry. This asks the IC directly, with nuance.xyz as the site name, so it works whether the proxy is on or off:

```
echo | openssl s_client -connect icp0.io:443 -servername nuance.xyz 2>/dev/null | openssl x509 -noout -issuer -enddate
```

You want to see a `notAfter=` date in the future (the IC's certificates are normally renewed well before expiry). If the date is in the past or within a few days, set the record to DNS only first and check again after the IC has had time to renew; ask the crew if it does not renew.

(Once the record is back on "DNS only", `echo | openssl s_client -connect nuance.xyz:443 -servername nuance.xyz 2>/dev/null | openssl x509 -noout -issuer -enddate` shows the same certificate. While it is Proxied, that command shows Cloudflare's certificate instead.)

**Standing check:** while the record is Proxied, run the certificate command above once a month. If `notAfter` is within 30 days and does not move after a few days, tell the crew in #agent-os.

## 8. Free-plan limits

The Workers free plan allows **100,000 requests per day** across everything the route catches (every page view, script and image of nuance.xyz, not only fetchers) and **10 ms of CPU per request** (waiting for the canisters does not count; building a page takes well under 1 ms).

- Usage: Cloudflare dashboard > Workers & Pages > nuance-readable-pages > Metrics (requests, errors, CPU time), or Workers & Pages > Overview for the account-wide total.
- **Fail open**: when the daily limit is used up, requests are not answered with an error; they go straight to the origin (nuance.xyz as it was before the Worker). People keep getting the site and fetchers get the app, but no copies are built until the counter resets (00:00 UTC).
- If you reach the limit often, say so: the Workers Paid plan removes it.
