# Releasing to nuance.xyz (NIC-1159)

Runbook for Nick. Run everything from a clean clone of this repo (remote named `origin`).

## 1. What this does

nuance.xyz is served by one asset canister, the "site container"
`exwqn-uaaaa-aaaaf-qaeaa-cai`. Its only controller is the Nuance SNS root, so nobody can
change the live site directly. A release has two parts:

1. **Prepare** — you upload the new build as a *proposed batch*. The site does not change.
2. **Propose** — you submit an SNS proposal (function 1010, `commit_proposed_batch`). If the
   DAO adopts it, SNS governance applies the batch.

**Nothing changes on nuance.xyz until the proposal is adopted and executed.**

## 2. Prerequisites

- **dfx 0.30.2**, installed with dfxvm: `dfxvm install 0.30.2`. The scripts select it
  themselves and refuse any other version. (Why exactly this one: newer dfx refuses the
  site container's older version; older dfx rejects this repo's asset config. See section 10.)
- **An identity in the container's Prepare list.** Check:
  ```bash
  dfx identity get-principal
  dfx canister call exwqn-uaaaa-aaaaf-qaeaa-cai list_permitted '(record { permission = variant { Prepare } })' --network ic --identity anonymous
  ```
  Your principal must appear in the list. If it does not, granting it takes its own DAO vote;
  sort that out before planning a release. If the identity is password-protected, dfx asks for
  its passphrase in Step 1 (when the script reads the principal, and again for the upload).
- **quill 0.5.9** and a **PEM key** that is allowed to submit proposals for a Nuance SNS
  neuron, plus that neuron's id (64 hex characters). A rejected proposal costs the neuron the
  SNS rejection fee. quill reads a plain PEM file. For a dfx identity, write one with
  `dfx identity export <identity> > <path outside the repo>`. Keep it outside the repo and delete
  it after `quill send`. The key behind it must be allowed to submit proposals for the neuron
  (for example added as a hotkey on that Nuance neuron in the NNS app).
- **Node and npm** (Node 22).
- A **clean clone**: no modified or untracked files; remote called `origin`.

## 3. Before the first upload

Save what the live site serves today, for comparison and rollback:

```bash
dfx canister call exwqn-uaaaa-aaaaf-qaeaa-cai list '(record {})' --query --network ic --identity anonymous > old-site-assets.txt
```

## 4. Step 1 — Prepare

Check out the commit to release (ideally the one already checked on UAT; it must be on
origin/main), then:

```bash
git checkout <commit>
dfx identity use <uploader>
bash scripts/prepare-prod-upload.sh
```

It checks, before building anything: the dfx version, a clean tree and that the commit is on
origin/main, that the live site container is the version these scripts were proven against, and
that your identity is in the Prepare list. Then it runs `npm ci`, the production build, checks
that the two sign-in files in `dist/.well-known/` match `public-prod/.well-known/`, and uploads
with `dfx deploy nuance_prod --network ic --by-proposal`. dfx may ask for the identity passphrase
more than once; type it at the prompt (the script never captures dfx's terminal output).

After the build it runs the sitemap snapshot (`npm run snapshot`): it reads every public article, writer
and publication from the live canisters (anonymous query calls) and writes `dist/sitemap.xml` plus its
child files into `dist/`, so the upload carries them. It takes under a minute (about 10 seconds with a good
connection). If it fails, the script stops with `REFUSED:` and nothing is uploaded; run it again.

It ends with the commit, the **batch id** and the **evidence**, and saves them in
`.release/ic-batch-<N>.env` (never committed). Any line starting `REFUSED:` means nothing was
uploaded; fix what it says and run again.

## 5. Step 2 — Propose

```bash
bash scripts/make-upload-proposal.sh <batch> <evidence> <neuron-id> <pem-file>
```

Optionally add `--notes <file>` (before the batch id) with a release description for the
proposal summary. The script asks the site container to validate the batch and evidence, builds
the proposal, and has quill sign it into `.release/ic-proposal-1010-batch-<N>.json`. It never
sends it. The signed message **expires 5 minutes after it was made**; if it did, run the script
again. Then send it:

```bash
quill send .release/ic-proposal-1010-batch-<N>.json
```

quill shows the message and asks y/N. Check the title, the commit link and function id 1010,
then answer y.

## 6. Step 3 — Vote

The proposal appears under the Nuance SNS proposals (NNS app, or the SNS dashboard) with the
title "Upgrade Nuance Assets Canister". Neuron holders vote; when it is adopted, SNS governance
runs it, which applies the batch. Until then the site is unchanged.

## 7. Step 4 — Checks after execution

- https://nuance.xyz loads the new app (hard refresh).
- The sign-in files are the ones from this repo:
  ```bash
  curl -s https://nuance.xyz/.well-known/ii-alternative-origins | cmp - public-prod/.well-known/ii-alternative-origins
  curl -s https://nuance.xyz/.well-known/ic-domains | cmp - public-prod/.well-known/ic-domains
  curl -sI https://nuance.xyz/.well-known/ii-alternative-origins
  ```
  `cmp` prints nothing when they match; the last command must show `content-type: application/json`.
- `curl -sI https://nuance.xyz/` shows the Content-Security-Policy configured in
  `public/.ic-assets.json5`.
- An article address opened directly (not through the home page) loads.
- Sign in with an account made on the old app and land in the same account (same handle).

## 8. If you need to start over

A proposed batch blocks the next upload until it is committed or deleted. If a vote failed or
was rejected, or you want to prepare a new build, delete the batch with the uploader identity:

```bash
dfx canister call nuance_prod delete_batch '(record { batch_id = <N> })' --network ic
```

Then run Step 1 again. (A deleted batch can no longer be committed, so an open proposal for it
would fail.)

## 9. Rollback

Rollback is the same two steps, run from the old app's last release in Aikindapps/nuance
(newest release tag `NotCool-Lime-v5` = commit 64518ea). Either:

- its GitHub workflows: "Prepare frontend assets PROD" (tag input), then "Nuance assets upgrade
  proposal" (batch id + evidence); or
- locally at that tag with dfx 0.22.0: `dfx deploy --network ic nuance_assets --by-proposal`,
  then a 1010 proposal for that batch.

Compare the restored site's asset list with `old-site-assets.txt`. A rollback takes a full vote
like any upload.

## 10. Why the pins

**dfx 0.30.2.** The site container runs an older asset canister (api_version 1). dfx 0.33.0 and
newer refuse `--by-proposal` against api_version below 3, and dfx 0.22.0 rejects the
`security_policy` field in `public/.ic-assets.json5` (added in 0.23.0). 0.30.2, the version
already used for UAT, accepts the config and adapts its upload to the old container. It only
uploads; it never installs code.

**PROVEN_MODULE_HASH.** The scripts were proven against the site container's current module
(hash `2cc4ec43…04cc0`, the asset canister bundled with dfx 0.21/0.22). They refuse to run if the
live hash differs. If the DAO ever upgrades the site container, re-prove the scripts against the
new version on a local replica before changing the constant in `scripts/prepare-prod-upload.sh`.
