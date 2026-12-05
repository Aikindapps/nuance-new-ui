// The live DataSource: anonymous, query calls only, straight from the
// canisters. No query-signature verification (it would not fit the free
// plan's 10 ms CPU budget). Subrequests per page: article 3, writer or
// publication at most 2 + MAX_BUCKETS.

import { HttpAgent } from "@icp-sdk/core/agent";
import { Principal } from "@icp-sdk/core/principal";
import { createActor as createPostCore } from "../../src/candid/PostCore/PostCore";
import { createActor as createPostBucket } from "../../src/candid/PostBucket/PostBucket";
import { createActor as createUser } from "../../src/candid/User/User";
import type { PostKeyProperties } from "../../src/candid/PostCore/PostCore";
import { IC_HOST } from "../../src/lib/agent";
import canisterIds from "../../src/config/canister_ids.json";
import type { DataSource } from "./handler";
import { MAX_LISTED, newestFirst, type ListedArticle, type ProfileView } from "./pages";

// Distinct post buckets read for one list page; posts in further buckets are
// left out of the copy.
const MAX_BUCKETS = 6;

let agentPromise: Promise<HttpAgent> | undefined;

// One agent per isolate. Workers need fetch bound to globalThis.
function getAgent(): Promise<HttpAgent> {
  agentPromise ??= HttpAgent.create({
    host: IC_HOST,
    fetch: globalThis.fetch.bind(globalThis),
    verifyQuerySignatures: false,
  });
  agentPromise.catch(() => {
    agentPromise = undefined;
  });
  return agentPromise;
}

async function postCore() {
  return createPostCore(canisterIds.PostCore.ic, { agent: await getAgent() });
}

async function users() {
  return createUser(canisterIds.User.ic, { agent: await getAgent() });
}

async function bucket(id: string) {
  return createPostBucket(id, { agent: await getAgent() });
}

function isPrincipal(text: string): boolean {
  try {
    return Principal.fromText(text).toText() === text;
  } catch {
    return false;
  }
}

// The newest published posts of a list, with titles and urls read from their
// buckets (one call per bucket, in parallel).
async function listArticles(keyProps: PostKeyProperties[]): Promise<ListedArticle[]> {
  const newest = newestFirst(keyProps.filter((k) => !k.isDraft)).slice(0, MAX_LISTED);
  const byBucket = new Map<string, string[]>();
  for (const kp of newest) {
    if (!byBucket.has(kp.bucketCanisterId) && byBucket.size >= MAX_BUCKETS) continue;
    const ids = byBucket.get(kp.bucketCanisterId) ?? [];
    ids.push(kp.postId);
    byBucket.set(kp.bucketCanisterId, ids);
  }
  const bodies = await Promise.all(
    Array.from(byBucket, async ([bucketId, ids]) =>
      (await bucket(bucketId)).getPostsByPostIds(ids, false),
    ),
  );
  const byId = new Map(bodies.flat().map((p) => [p.postId, p]));
  const listed: ListedArticle[] = [];
  for (const kp of newest) {
    const p = byId.get(kp.postId);
    if (!p || p.isDraft) continue;
    listed.push({
      url: p.url,
      handle: p.handle,
      postId: p.postId,
      bucketCanisterId: p.bucketCanisterId,
      title: p.title,
      publishedDate: p.publishedDate || kp.publishedDate,
      created: p.created || kp.created,
    });
  }
  return listed;
}

async function profile(
  handle: string,
  readKeyProps: () => Promise<PostKeyProperties[]>,
): Promise<ProfileView | null> {
  const [item, keyProps] = await Promise.all([
    users().then((u) => u.getUserListItemByHandle(handle)),
    readKeyProps(),
  ]);
  if (item.__kind__ === "err") return null;
  return {
    handle: item.ok.handle || handle,
    displayName: item.ok.displayName,
    bio: item.ok.bio,
    avatar: item.ok.avatar,
    articles: await listArticles(keyProps),
  };
}

export const liveData: DataSource = {
  async article(postId, bucketCanisterId) {
    if (!isPrincipal(bucketCanisterId)) return null;
    const [composite, keyProps] = await Promise.all([
      bucket(bucketCanisterId).then((b) => b.getPostCompositeQuery(postId)),
      postCore().then((c) => c.getPostKeyProperties(postId)),
    ]);
    // err = not found, or a draft this caller may not read.
    if (composite.__kind__ === "err") return null;
    const post = composite.ok;
    // The url names the bucket; PostCore says where the post really is.
    if (keyProps.__kind__ === "err" || keyProps.ok.bucketCanisterId !== bucketCanisterId) {
      throw new Error("post is not registered in that bucket");
    }

    const authorHandle = post.isPublication && post.creatorHandle ? post.creatorHandle : post.handle;
    const pubHandle = post.isPublication ? post.handle : "";
    // getUsersByHandles matches on lowercased handles.
    const handles = Array.from(
      new Set([authorHandle, pubHandle].filter(Boolean).map((h) => h.toLowerCase())),
    );
    const list = handles.length
      ? await users()
          .then((u) => u.getUsersByHandles(handles))
          .catch(() => [])
      : [];
    const byHandle = new Map(list.map((u) => [u.handle.toLowerCase(), u]));
    const named = (h: string) => {
      const u = h ? byHandle.get(h.toLowerCase()) : undefined;
      return u ? { handle: u.handle, displayName: u.displayName } : null;
    };

    return {
      post,
      author: named(authorHandle),
      publication: named(pubHandle),
      tags: keyProps.ok.tags,
    };
  },

  writer: (handle) => profile(handle, async () => (await postCore()).getUserPosts(handle)),

  publication: (handle) =>
    profile(handle, async () => (await (await postCore()).getPostsByFollowers([handle], 0, MAX_LISTED)).posts),
};
