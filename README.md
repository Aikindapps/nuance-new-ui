# Nuance UI (new)

Fresh frontend for [Nuance](https://nuance.xyz), the on-chain blogging platform by
Aikin Dapps. A ground-up rebuild of the user interface against the `UX-Overhaul-2`
Figma design. Talks to the existing live mainnet canisters — no backend changes.

Lives alongside the canister monorepo at
[`aikindapps/Nuance`](https://github.com/aikindapps/Nuance) and supersedes the earlier
standalone [`aikindapps/nuance-frontend`](https://github.com/aikindapps/nuance-frontend).

## Scope

- **Frontend only.** No Motoko changes.
- **Local development + a personal UAT mainnet canister** (see [Deployment](#deployment)).
  `nuance.xyz` is SNS-governed; any production update requires a community
  proposal + vote. This repo only prepares the upload and the proposal (see
  [Deployment](#deployment)).

## Stack

| Concern      | Choice                                                         |
|--------------|----------------------------------------------------------------|
| Build        | Vite 8                                                         |
| Framework    | React 19 + TypeScript                                          |
| Styling      | Tailwind v4 (CSS-first, `@theme` in `src/index.css`)           |
| Routing      | React Router v7                                                |
| Data         | TanStack Query over `@icp-sdk/core` + generated Candid bindings |
| Font         | Manrope (Google Fonts — free substitute for Figma's GT Walsheim) |
| Auth (soon)  | Internet Identity + Plug + NFID                                |

## Running it

Requires Node 20+ and a modern browser.

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` — the page fetches live mainnet data from the
canisters listed in `src/config/canister_ids.json` via `https://icp-api.io`.

Routes currently implemented:

- `/` — Popular home (backed by `PostCore.getPopularThisWeek`)
- `/new` — Latest home (backed by `PostCore.getLatestPosts`)

## Layout

```
src/
  routes/          Page-level components (one per URL)
  features/
    home/
      sections/    Hero, TabBar, ArticleGrid, CtaBanner, PopularWriters,
                   PopularPublications
      hooks/       useArticles (infinite scroll), usePopularDiscovery
                   (writers + publications + topics from one shared sample)
      types.ts     Article
  components/ui/   Reusable primitives: Header, Tag, Tab, SectionHeading,
                   Avatar, AuthorBlock, PublicationBlock, ArticleSummary/,
                   icons/ (LogoNuance, IconSearch, IconClaps, IconVerified,
                   IconNft)
  lib/             HTTP agent + actor factories, formatCount, useInView
  candid/          Generated TypeScript bindings per canister
                   (PostCore, PostBucket, User, Storage + root .did files)
  config/          canister_ids.json — mainnet canister IDs
  assets/          SVG assets pulled from Figma
  index.css        @theme design tokens (colors, typography, radii,
                   purple-glow shadows, brand gradient)
```

## Data flow

Home page (both `/` and `/new`) runs this pipeline per page of results:

1. `PostCore.getPopularThisWeek(from, to)` or `getLatestPosts(from, to)` —
   returns `PostKeyProperties[]` with tags and bucket pointers.
2. Group by `bucketCanisterId`, fire one call per bucket to
   `PostBucket.getPostsByPostIds(ids, false)` to get full post bodies.
3. Collect unique author / publication handles, **lowercase them**, call
   `User.getUsersByHandles(handles)` once to hydrate avatars, display names,
   verified flags, follower counts.

The `.toLowerCase()` step is non-obvious but non-optional — the User canister
looks up via a lowercase reverse index and silently returns nothing for any
case-preserved handle. See `docs/decisions.md` and source comments.

## Documentation

- [`docs/decisions.md`](docs/decisions.md) — numbered log of architectural
  decisions with inputs, options considered, and rationale
- [`docs/page-11-audit.md`](docs/page-11-audit.md) — Figma-vs-code fidelity
  audit for the logged-out home page

## Known out-of-scope

- No authentication yet. Header "Login" / CTA "Get started" buttons link to
  placeholder routes.
- No article detail, editor, profile, or notifications screens yet.
- No SSR / pre-rendering. Home is CSR; SEO architecture is unblocked but the
  rendering-mode choice is deferred to the production handoff per
  `docs/decisions.md#5`.
- Bundle size is ~608 kB of unminified JS. Code-splitting is a follow-up.

## Deployment

**Production (`nuance.xyz`) still changes only by a Nuance DAO vote.** This repo
prepares the upload (a proposed batch on the site container) and the proposal
that applies it; the DAO decides. Steps: [docs/release-prod.md](docs/release-prod.md).

### UAT mainnet canister

A personal, dfx-managed asset canister (`nuance_uat`) for validating the rebuild
in a real boundary-node + certified-response environment before the SNS-gated
prod swap. It belongs to the operator, **not** the Nuance DAO — no SNS proposal
needed (decision #41).

> [!WARNING]
> **UAT writes hit production data.** The backend canisters are shared and
> cannot be isolated, so any write you make on UAT — publishing, commenting,
> liking, following — mutates **real `nuance.xyz` data**. UAT is "new UI on a
> separate URL against prod backends," not a sandbox.

**Prerequisites**
- `dfx` 0.30.2+.
- A password-protected mainnet identity named `nick-mainnet`
  (`dfx identity new nick-mainnet --storage-mode password-protected`).
- Cycles in that identity's cycles-ledger account (faucet coupon, or
  `dfx cycles convert --amount <ICP> --ic`). ~1 TC is plenty.

**Deploy**
```bash
npm run deploy:uat
```
One command: builds with `VITE_DEPLOY_TARGET=uat`, guards that the active
identity is `nick-mainnet`, deploys, and prints the URL. The canister is served
at `https://<canister-id>.icp0.io/`.

**Login behavior.** Internet Identity 2.0 derives the principal per origin, so
signing in on UAT with the *same* Google account as `nuance.xyz` produces a
**different** principal — the UAT origin is not in prod's
`.well-known/ii-alternative-origins` whitelist. OpenID does not unify principals
across canisters. Only a `VITE_DEPLOY_TARGET=prod` build (served from the
whitelisted prod origin) carries existing principals over.

**Prod-only files.** `public-prod/` holds files only the production build ships
(currently the two sign-in files in `.well-known/`). A `VITE_DEPLOY_TARGET=prod`
build copies them into `dist/` after `public/`, overwriting same-named files;
UAT/dev builds never include them. `public/.ic-assets.json5` keeps
`.well-known` in the upload.

**Note on `canister_ids.json`.** The dfx-generated `canister_ids.json` at the
**repo root** holds the public UAT canister id and is committed on purpose, so
deploys from any clone target the same canister. Do not confuse it with
`src/config/canister_ids.json`, which is the runtime map of backend canister
ids the app talks to.

### Verify profile (Decide ID)

The Decide ID client id is the public production client, built into
`useDecideIdVerification.ts`; no env var is needed (`VITE_DECIDEID_CLIENT_ID`
overrides it for a one-off build). The production User canister only accepts
the return address `https://nuance.xyz/callback`, so on UAT or localhost Verify
profile stops with "We couldn't start verification" — this is expected. The
end-to-end check is on https://nuance.xyz after cutover (exactly that origin —
not www., not a raw canister URL).
