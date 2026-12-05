#!/usr/bin/env bash
set -euo pipefail

# Prepare the production upload (NIC-1159): build the prod bundle and upload it to
# the nuance.xyz site container as a PROPOSED batch. Nothing on the site changes
# until a DAO proposal (SNS function 1010) commits the batch.
# Steps and background: docs/release-prod.md.
# Usage: scripts/prepare-prod-upload.sh [--network <name>]

cd "$(dirname "$0")/.."

DFX_PINNED=0.30.2
PROVEN_MODULE_HASH=2cc4ec4381dee231379270a08403c984986c9fc0c2eaadb64488b704a3104cc0
PROD_CANISTER_ID=exwqn-uaaaa-aaaaf-qaeaa-cai
export DFX_VERSION="$DFX_PINNED"
DFX="${DFX:-dfx}"
NET=ic

refuse() {
  echo "REFUSED: $*" >&2
  exit 1
}

while [ $# -gt 0 ]; do
  case "$1" in
    --network)
      [ $# -ge 2 ] || refuse "--network needs a value. Usage: scripts/prepare-prod-upload.sh [--network <name>]"
      NET="$2"
      shift 2
      ;;
    *)
      refuse "unknown argument '$1'. Usage: scripts/prepare-prod-upload.sh [--network <name>]"
      ;;
  esac
done

# a. dfx pin
command -v "$DFX" >/dev/null 2>&1 || refuse "dfx not found. Install it with: dfxvm install $DFX_PINNED (or point DFX= at a $DFX_PINNED binary)."
DFX_SEEN="$("$DFX" --version 2>/dev/null || true)"
[ "$DFX_SEEN" = "dfx $DFX_PINNED" ] || refuse "dfx must be exactly $DFX_PINNED, found '$DFX_SEEN'. Install it with: dfxvm install $DFX_PINNED (or point DFX= at a $DFX_PINNED binary)."

# b. git state
[ -z "$(git status --porcelain)" ] || refuse "the working tree is not clean (modified or untracked files). Commit, stash or remove them, then run again."
git fetch --quiet origin main || refuse "could not fetch origin/main. Check the network and that the remote is named origin."
git merge-base --is-ancestor HEAD origin/main || refuse "HEAD is not part of origin/main. Check out a commit that is on origin/main."
COMMIT="$(git rev-parse HEAD)"
BEHIND="$(git rev-list --count HEAD..origin/main)" || refuse "could not compare HEAD with origin/main (see git's message above). Nothing was uploaded."
if [ "$BEHIND" = "0" ]; then
  echo "Commit: $COMMIT (tip of origin/main)"
else
  echo "Commit: $COMMIT ($BEHIND commits behind origin/main)"
fi

# Canister id: must resolve (never let dfx create a canister), and on ic must be the site container.
CANISTER_ID="$("$DFX" canister id nuance_prod --network "$NET" 2>/dev/null || true)"
[ -n "$CANISTER_ID" ] || refuse "nuance_prod has no canister id on network '$NET'. Check canister_ids.json (or deploy the local test canister first)."
if [ "$NET" = "ic" ] && [ "$CANISTER_ID" != "$PROD_CANISTER_ID" ]; then
  refuse "nuance_prod on ic resolves to $CANISTER_ID, expected $PROD_CANISTER_ID. Check canister_ids.json."
fi

# c. live module hash
INFO="$("$DFX" canister info nuance_prod --network "$NET" --identity anonymous 2>&1)" || refuse "could not read canister info for nuance_prod on '$NET': $INFO"
MODULE_HASH="$(printf '%s\n' "$INFO" | sed -n 's/^Module hash: 0x\([0-9a-fA-F]*\).*/\1/p' | head -n 1)"
[ "$MODULE_HASH" = "$PROVEN_MODULE_HASH" ] || refuse "the site container runs module hash '$MODULE_HASH', a version these scripts were not proven against. See docs/release-prod.md (Why the pins)."

# d. identity must have Prepare
WHOAMI="$("$DFX" identity whoami)" || refuse "could not read the active identity (see dfx's message above). Nothing was uploaded."
PRINCIPAL="$("$DFX" identity get-principal)" || refuse "could not read the active identity's principal - wrong or cancelled passphrase? (see dfx's message above). Nothing was uploaded."
echo "Identity: $WHOAMI ($PRINCIPAL)"
PREPARE_LIST="$("$DFX" canister call nuance_prod list_permitted '(record { permission = variant { Prepare } })' --network "$NET" --identity anonymous 2>&1)" || refuse "could not read the Prepare list of nuance_prod on '$NET': $PREPARE_LIST"
printf '%s\n' "$PREPARE_LIST" | grep -qF "principal \"$PRINCIPAL\"" || refuse "identity '$WHOAMI' ($PRINCIPAL) is not in the Prepare list of nuance_prod. Switch with: dfx identity use <uploader>. Granting Prepare takes a DAO vote."

# e. install and build
npm ci || refuse "npm ci failed (see its output above). Nothing was uploaded."
VITE_DEPLOY_TARGET=prod npm run build || refuse "npm run build failed (see its output above). Nothing was uploaded."

# f. snapshot hook (NIC-1161)
if node -e 'process.exit(require("./package.json").scripts?.snapshot ? 0 : 1)'; then
  VITE_DEPLOY_TARGET=prod npm run snapshot || refuse "npm run snapshot failed (see its output above). Nothing was uploaded."
else
  echo "No snapshot step yet (NIC-1161)."
fi

# g. dist guard
[ -f dist/index.html ] || refuse "dist/index.html is missing after the build."
for f in ii-alternative-origins ic-domains; do
  if [ ! -f "dist/.well-known/$f" ] || ! cmp -s "dist/.well-known/$f" "public-prod/.well-known/$f"; then
    refuse "dist/.well-known/$f is missing or differs from public-prod/.well-known/$f. Without it existing users cannot sign in; fix the build, do not upload."
  fi
done

# h. the build must not touch tracked files
[ -z "$(git status --porcelain)" ] || refuse "the build changed or added files in the working tree. Nothing was uploaded."

# i. upload as a proposed batch
DFX_LOG="$(mktemp)"
trap 'rm -f "$DFX_LOG"' EXIT
# No pipe or redirect here: a password-protected identity prompts for its passphrase on
# stderr, which must stay a terminal. dfx's own --log tee keeps a plain copy for parsing.
if ! "$DFX" --log tee --logfile "$DFX_LOG" deploy nuance_prod --network "$NET" --by-proposal; then
  echo "REFUSED: dfx deploy --by-proposal failed (see its message above). If a batch is already proposed, delete it first: see docs/release-prod.md, 'If you need to start over'." >&2
  exit 1
fi
PROPOSED="$(grep -E 'Proposed commit of batch [0-9]+ with evidence [0-9a-fA-F]{64}' "$DFX_LOG" | tail -n 1 || true)"
[ -n "$PROPOSED" ] || { echo "REFUSED: dfx did not print the 'Proposed commit of batch ... with evidence ...' line, so no batch id was captured. See docs/release-prod.md, 'If you need to start over'." >&2; exit 1; }
BATCH_ID="$(printf '%s\n' "$PROPOSED" | sed -n 's/.*Proposed commit of batch \([0-9][0-9]*\) with evidence.*/\1/p')"
EVIDENCE="$(printf '%s\n' "$PROPOSED" | sed -n 's/.*with evidence \([0-9a-fA-F]\{64\}\).*/\1/p' | tr 'A-F' 'a-f')"
if [ -z "$BATCH_ID" ] || [ -z "$EVIDENCE" ]; then echo "REFUSED: could not parse batch id and evidence from: $PROPOSED" >&2; exit 1; fi

# j. record
mkdir -p .release
RECORD=".release/$NET-batch-$BATCH_ID.env"
{
  echo "COMMIT=$COMMIT"
  echo "BATCH_ID=$BATCH_ID"
  echo "EVIDENCE=$EVIDENCE"
  echo "NETWORK=$NET"
  echo "CANISTER_ID=$CANISTER_ID"
  echo "MODULE_HASH=$MODULE_HASH"
  echo "DFX_VERSION=$DFX_PINNED"
  echo "UPLOADER=$PRINCIPAL"
  echo "PREPARED_AT_UTC=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
} > "$RECORD"

# k. summary
NEXT_NET=""
[ "$NET" = "ic" ] || NEXT_NET="--network $NET "
echo
echo "Commit:   $COMMIT"
echo "Batch id: $BATCH_ID"
echo "Evidence: $EVIDENCE"
echo "Saved:    $RECORD"
echo "Next:     scripts/make-upload-proposal.sh $NEXT_NET$BATCH_ID $EVIDENCE <neuron-id> <pem-file>"
echo "Nothing on the site changes until the proposal is adopted and executed."
