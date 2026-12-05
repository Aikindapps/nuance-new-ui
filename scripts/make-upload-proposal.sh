#!/usr/bin/env bash
set -euo pipefail

# Make the signed SNS proposal (function 1010: commit_proposed_batch) for a batch
# prepared by scripts/prepare-prod-upload.sh (NIC-1159). This script never sends:
# it writes the signed message and tells you the `quill send` command.
# Steps and background: docs/release-prod.md.

cd "$(dirname "$0")/.."

DFX_PINNED=0.30.2
PROD_CANISTER_ID=exwqn-uaaaa-aaaaf-qaeaa-cai
export DFX_VERSION="$DFX_PINNED"
DFX="${DFX:-dfx}"
QUILL="${QUILL:-quill}"
NET=ic
COMMIT_ARG=""
NOTES=""
USAGE="Usage: scripts/make-upload-proposal.sh [--network <name>] [--commit <sha>] [--notes <file>] <batch-id> <evidence-hex> <neuron-id-hex> <pem-file>"

refuse() {
  echo "REFUSED: $*" >&2
  exit 1
}

NPOS=0
BATCH_ID=""
EVIDENCE_ARG=""
NEURON_ID=""
PEM_FILE=""
while [ $# -gt 0 ]; do
  case "$1" in
    --network | --commit | --notes)
      [ $# -ge 2 ] || refuse "$1 needs a value. $USAGE"
      case "$1" in
        --network) NET="$2" ;;
        --commit) COMMIT_ARG="$2" ;;
        --notes) NOTES="$2" ;;
      esac
      shift 2
      ;;
    -*)
      refuse "unknown option '$1'. $USAGE"
      ;;
    *)
      NPOS=$((NPOS + 1))
      case "$NPOS" in
        1) BATCH_ID="$1" ;;
        2) EVIDENCE_ARG="$1" ;;
        3) NEURON_ID="$1" ;;
        4) PEM_FILE="$1" ;;
        *) refuse "too many arguments. $USAGE" ;;
      esac
      shift
      ;;
  esac
done
[ "$NPOS" -eq 4 ] || refuse "expected 4 arguments. $USAGE"

# a. inputs
printf '%s' "$BATCH_ID" | grep -Eq '^[0-9]+$' || refuse "batch id must be digits only. $USAGE"
printf '%s' "$EVIDENCE_ARG" | grep -Eq '^[0-9a-fA-F]{64}$' || refuse "evidence must be exactly 64 hex characters (as printed by prepare-prod-upload.sh)."
printf '%s' "$NEURON_ID" | grep -Eq '^[0-9a-fA-F]{64}$' || refuse "neuron id must be exactly 64 hex characters."
if [ ! -f "$PEM_FILE" ] || [ ! -r "$PEM_FILE" ]; then refuse "the PEM file does not exist or is not readable."; fi
EVIDENCE="$(printf '%s' "$EVIDENCE_ARG" | tr 'A-F' 'a-f')"
if [ -n "$COMMIT_ARG" ]; then
  printf '%s' "$COMMIT_ARG" | grep -Eq '^[0-9a-f]{40}$' || refuse "--commit must be a full 40-character lowercase hex SHA."
fi
if [ -n "$NOTES" ]; then
  if [ ! -f "$NOTES" ] || [ ! -r "$NOTES" ]; then refuse "the --notes file does not exist or is not readable."; fi
fi

# b. commit sha, from the record written by prepare-prod-upload.sh
RECORD=".release/$NET-batch-$BATCH_ID.env"
if [ -f "$RECORD" ]; then
  REC_EVIDENCE="$(grep '^EVIDENCE=' "$RECORD" | head -n 1 | cut -d= -f2-)"
  REC_COMMIT="$(grep '^COMMIT=' "$RECORD" | head -n 1 | cut -d= -f2-)"
  [ "$REC_EVIDENCE" = "$EVIDENCE" ] || refuse "evidence does not match $RECORD (typo?). Copy it from the output of prepare-prod-upload.sh."
  printf '%s' "$REC_COMMIT" | grep -Eq '^[0-9a-f]{40}$' || refuse "$RECORD has no valid COMMIT line."
  if [ -n "$COMMIT_ARG" ] && [ "$COMMIT_ARG" != "$REC_COMMIT" ]; then
    refuse "--commit differs from the commit in $RECORD."
  fi
  COMMIT="$REC_COMMIT"
else
  [ -n "$COMMIT_ARG" ] || refuse "no record $RECORD for this batch; pass --commit <40-hex sha> of the commit the batch was built from."
  COMMIT="$COMMIT_ARG"
fi

# c. dfx pin, then validate on the canister (no permission needed)
command -v "$DFX" >/dev/null 2>&1 || refuse "dfx not found. Install it with: dfxvm install $DFX_PINNED (or point DFX= at a $DFX_PINNED binary)."
DFX_SEEN="$("$DFX" --version 2>/dev/null || true)"
[ "$DFX_SEEN" = "dfx $DFX_PINNED" ] || refuse "dfx must be exactly $DFX_PINNED, found '$DFX_SEEN'. Install it with: dfxvm install $DFX_PINNED (or point DFX= at a $DFX_PINNED binary)."
CANISTER_ID="$("$DFX" canister id nuance_prod --network "$NET" 2>/dev/null || true)"
[ -n "$CANISTER_ID" ] || refuse "nuance_prod has no canister id on network '$NET'. Check canister_ids.json."
if [ "$NET" = "ic" ] && [ "$CANISTER_ID" != "$PROD_CANISTER_ID" ]; then
  refuse "nuance_prod on ic resolves to $CANISTER_ID, expected $PROD_CANISTER_ID. Check canister_ids.json."
fi
EVIDENCE_ESCAPED="$(printf '%s' "$EVIDENCE" | sed 's/\(..\)/\\\1/g')"
VALIDATE="$("$DFX" canister call nuance_prod validate_commit_proposed_batch "(record { batch_id = $BATCH_ID : nat; evidence = blob \"$EVIDENCE_ESCAPED\" })" --network "$NET" --identity anonymous 2>&1)" || refuse "validate_commit_proposed_batch could not be called: $VALIDATE"
printf '%s' "$VALIDATE" | tr -s '[:space:]' ' ' | grep -Eq 'variant ?\{ ?Ok ?=' || refuse "the site container rejected batch $BATCH_ID with this evidence: $VALIDATE"
echo "Validated: $VALIDATE"

# d. encode the payload
[ -d node_modules/@icp-sdk/core ] || refuse "node_modules/@icp-sdk/core is missing - run npm ci first."
PAYLOAD="$(node scripts/encode-commit-proposed-batch.mjs "$BATCH_ID" "$EVIDENCE")" || refuse "could not encode the payload (see message above)."
[ -n "$PAYLOAD" ] || refuse "the encoder printed nothing."

# e. proposal text
GENERATED="The new Nuance app build to be served on nuance.xyz. Executes function 1010 (commit_proposed_batch on the site container $PROD_CANISTER_ID) for batch $BATCH_ID. Built from commit $COMMIT of https://github.com/Aikindapps/nuance-new-ui. Evidence: $EVIDENCE. The evidence was checked with validate_commit_proposed_batch before this proposal was made."
if [ -n "$NOTES" ]; then
  RAW_SUMMARY="$(printf '%s\n\n%s' "$(cat "$NOTES")" "$GENERATED")"
else
  RAW_SUMMARY="$GENERATED"
fi
SUMMARY_BYTES="$(printf '%s' "$RAW_SUMMARY" | wc -c | tr -d ' ')"
[ "$SUMMARY_BYTES" -le 29000 ] || refuse "the proposal summary is $SUMMARY_BYTES bytes, the limit is 29000. Shorten the notes file."
# candid-escape: backslash, double quote, tab, newline (CR dropped)
escape_text() {
  tr -d '\r' | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | awk '{ gsub(/\t/, "\\t"); printf "%s%s", (NR > 1 ? "\\n" : ""), $0 }'
}
SUMMARY="$(printf '%s' "$RAW_SUMMARY" | escape_text)"
PROPOSAL="(record { title = \"Upgrade Nuance Assets Canister\"; url = \"https://github.com/Aikindapps/nuance-new-ui/commit/$COMMIT\"; summary = \"$SUMMARY\"; action = opt variant { ExecuteGenericNervousSystemFunction = record { function_id = 1010 : nat64; payload = blob \"$PAYLOAD\" } } })"

# f. sign with quill (never send)
command -v "$QUILL" >/dev/null 2>&1 || refuse "quill not found. Install quill 0.5.9 (https://github.com/dfinity/quill/releases) or point QUILL= at it."
echo "Using $("$QUILL" --version 2>&1 | head -n 1). These scripts were tested with quill 0.5.9."
OUT=".release/$NET-proposal-1010-batch-$BATCH_ID.json"
mkdir -p .release
if ! "$QUILL" sns --canister-ids-file sns_canister_ids.json --pem-file "$PEM_FILE" make-proposal --proposal "$PROPOSAL" "$NEURON_ID" > "$OUT"; then
  rm -f "$OUT"
  refuse "quill could not make the proposal message (see its message above)."
fi
chmod 600 "$OUT"

# g. what to do next
echo
echo "Signed message: $OUT"
echo "It expires 5 minutes after it was made. If it expires, run this script again."
if [ "$NET" = "ic" ]; then
  echo "To submit it (quill shows the message and asks y/N):"
  echo "  quill send $OUT"
else
  echo "TEST ONLY - validated against $NET, do not send."
fi
