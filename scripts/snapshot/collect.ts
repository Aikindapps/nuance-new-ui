// Live reads for the sitemap (NIC-1162): every public post, anonymous query
// calls only. PostCore lists post ids and buckets; each PostBucket supplies
// the url, title and handles.
import { createAgent } from "../../src/lib/agent";
import { createPostBucketActor, createPostCoreActor } from "../../src/lib/actors";
import type { SnapshotRecord } from "./sitemap";

const CORE_BATCH = 1000;
const BUCKET_BATCH = 200;
const CONCURRENCY = 8;
const RETRIES = 2;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Up to RETRIES retries, then throws naming the call and batch.
async function withRetries<T>(label: string, call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (e) {
      if (attempt >= RETRIES) {
        const reason = e instanceof Error ? e.message : String(e);
        throw new Error(`${label} failed after ${attempt + 1} attempts: ${reason}`);
      }
      await sleep(500 * (attempt + 1));
    }
  }
}

// Runs the jobs with at most CONCURRENCY in flight; results keep job order.
async function runAll<T>(jobs: Array<() => Promise<T>>): Promise<T[]> {
  const results: T[] = new Array(jobs.length);
  let next = 0;
  async function worker(): Promise<void> {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await jobs[i]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, jobs.length) }, worker));
  return results;
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

// A scheduled article that is not live yet carries a publish date in the
// future (the editor rewrites publishedDate to the go-live time). The
// canister may already withhold it; this keeps it out either way.
function notYetLive(publishedDate: string, now: number): boolean {
  return /^\d+$/.test(publishedDate) && Number(publishedDate) > now;
}

export async function collectRecords(): Promise<SnapshotRecord[]> {
  const agent = await createAgent();
  const core = createPostCoreActor(agent);
  const now = new Date().getTime();

  const highest = Number(await withRetries("PostCore.currentId", () => core.currentId()));
  const allIds = Array.from({ length: highest }, (_, i) => String(i + 1));

  const keyBatches = await runAll(
    chunk(allIds, CORE_BATCH).map((ids) => () =>
      withRetries(`PostCore.getPostsByPostIds ids ${ids[0]}-${ids[ids.length - 1]}`, () =>
        core.getPostsByPostIds(ids),
      ),
    ),
  );

  const idsByBucket = new Map<string, string[]>();
  for (const key of keyBatches.flat()) {
    if (key.isDraft || notYetLive(key.publishedDate, now)) continue;
    const list = idsByBucket.get(key.bucketCanisterId) ?? [];
    list.push(key.postId);
    idsByBucket.set(key.bucketCanisterId, list);
  }

  const jobs: Array<() => Promise<SnapshotRecord[]>> = [];
  for (const [bucketId, ids] of idsByBucket) {
    const bucket = createPostBucketActor(agent, bucketId);
    for (const batch of chunk(ids, BUCKET_BATCH)) {
      jobs.push(async () => {
        const label = `PostBucket ${bucketId} getPostsByPostIds ids ${batch[0]}-${batch[batch.length - 1]} (${batch.length} ids)`;
        const posts = await withRetries(label, () => bucket.getPostsByPostIds(batch, false));
        return posts
          .filter((p) => !p.isDraft && !notYetLive(p.publishedDate, now))
          .map((p) => ({
            url: p.url,
            title: p.title,
            handle: p.handle,
            creatorHandle: p.creatorHandle,
            isPublication: p.isPublication,
            modified: p.modified,
          }));
      });
    }
  }
  return (await runAll(jobs)).flat();
}
