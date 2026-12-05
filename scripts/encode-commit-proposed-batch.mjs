#!/usr/bin/env node
// Candid-encode the argument of the asset canister's commit_proposed_batch:
//   (record { batch_id : nat; evidence : blob })
// and print it as a candid blob body (each byte as backslash + 2 lowercase hex),
// ready to paste between the quotes of blob "...". Used by make-upload-proposal.sh.
// Usage: node scripts/encode-commit-proposed-batch.mjs <batch-id> <evidence-hex>
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const fail = (msg) => {
  console.error(`encode-commit-proposed-batch: ${msg}`);
  process.exit(1);
};

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (!existsSync(join(root, 'node_modules', '@icp-sdk', 'core'))) {
  fail('@icp-sdk/core is not installed - run npm ci first');
}

const [batchArg, evidenceArg, ...rest] = process.argv.slice(2);
if (batchArg === undefined || evidenceArg === undefined || rest.length > 0) {
  fail('usage: encode-commit-proposed-batch.mjs <batch-id> <evidence-hex>');
}
if (!/^[0-9]+$/.test(batchArg)) fail('batch id must be digits only');
if (!/^[0-9a-fA-F]{64}$/.test(evidenceArg)) fail('evidence must be exactly 64 hex characters');

const { IDL } = await import('@icp-sdk/core/candid');

const batchId = BigInt(batchArg);
const evidenceHex = evidenceArg.toLowerCase();
const evidence = Uint8Array.from(evidenceHex.match(/../g).map((h) => parseInt(h, 16)));

const argType = IDL.Record({ batch_id: IDL.Nat, evidence: IDL.Vec(IDL.Nat8) });
const encoded = new Uint8Array(IDL.encode([argType], [{ batch_id: batchId, evidence }]));

// Round trip: refuse unless decoding gives back exactly what we put in.
const [decoded] = IDL.decode([argType], encoded);
const back = Uint8Array.from(decoded.evidence);
const same =
  BigInt(decoded.batch_id) === batchId &&
  back.length === evidence.length &&
  back.every((b, i) => b === evidence[i]);
if (!same) fail('round-trip check failed (decoded value differs from the input)');

console.log(Array.from(encoded, (b) => '\\' + b.toString(16).padStart(2, '0')).join(''));
