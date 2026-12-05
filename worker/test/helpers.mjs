// Shared by the worker tests: loads the TypeScript sources the way
// scripts/snapshot/check.mjs does (vite runnerImport) and builds fixtures.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
export const root = join(here, "../..");

const load = async (file) =>
  (await runnerImport(join(root, "worker/src", file), { configFile: false, root })).module;

export const { createHandler, routeFor } = await load("handler.ts");
export const { isListedFetcher } = await load("bots.ts");
export const { sanitizeArticleHtml } = await load("sanitize.ts");
export const pages = await load("pages.ts");

export const ORIGIN = "https://origin.test";
export const GPT = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)";
export const BROWSER =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export const BUCKET = "434go-diaaa-aaaaf-qakwq-cai";

export const req = (path, { ua = GPT, method = "GET", headers = {}, body } = {}) =>
  new Request("https://nuance.xyz" + path, {
    method,
    headers: { ...(ua === null ? {} : { "user-agent": ua }), ...headers },
    body,
  });

export const ARTICLE_PATH = `/isaiahb/16721-${BUCKET}/caffeine-revolution-`;

// 2024-12-05T23:59:59Z: the next calendar day in UTC+14.
export const NEAR_MIDNIGHT_MS = "1733443199000";

export const articleView = (over = {}) => ({
  post: {
    url: ARTICLE_PATH,
    handle: "isaiahb",
    creatorHandle: "isaiahb",
    postId: "16721",
    bucketCanisterId: BUCKET,
    title: "Caffeine & Revolution",
    subtitle: "How coffee changed the world",
    content: "<p>Hello <strong>world</strong></p><script>alert(1)</script>",
    headerImage: "https://img.test/h.png",
    isPremium: false,
    isMembersOnly: false,
    isDraft: false,
    isPublication: false,
    publishedDate: NEAR_MIDNIGHT_MS,
    created: "1733000000000",
    modified: "1733443261000",
    ...over.post,
  },
  author: { handle: "IsaiahB", displayName: "Isaiah B" },
  publication: null,
  tags: [
    { tagId: "1", tagName: "Coffee" },
    { tagId: "2", tagName: "History" },
  ],
  ...Object.fromEntries(Object.entries(over).filter(([k]) => k !== "post")),
});

export const listed = (i, publishedDate = String(1700000000000 + i * 86400000)) => ({
  url: `/w/${i}-${BUCKET}/post-${i}`,
  handle: "w",
  postId: String(i),
  bucketCanisterId: BUCKET,
  title: `Post ${i}`,
  publishedDate,
  created: "1600000000000",
});

export const profileView = (count) => ({
  handle: "alice",
  displayName: "Alice A",
  bio: "Writes about <things>",
  avatar: "https://img.test/a.png",
  articles: Array.from({ length: count }, (_, i) => listed(i)),
});

// A DataSource that records calls; each method can be overridden.
export function fakeData(over = {}) {
  const calls = [];
  const rec = (name, fn) => async (...args) => {
    calls.push([name, ...args]);
    return fn(...args);
  };
  return {
    calls,
    article: rec("article", over.article ?? (() => articleView())),
    writer: rec("writer", over.writer ?? (() => profileView(3))),
    publication: rec("publication", over.publication ?? (() => profileView(3))),
  };
}

// fetchOrigin that records the request it got and answers with `answer`.
export function fakeOrigin(answer = () => new Response("origin body", { status: 200 })) {
  const seen = [];
  return {
    seen,
    fetchOrigin: async (r) => {
      seen.push(r);
      return answer(r);
    },
  };
}

export function handlerWith({ data = fakeData(), origin = fakeOrigin(), timeoutMs } = {}) {
  return {
    data,
    origin,
    handle: createHandler({ origin: ORIGIN, fetchOrigin: origin.fetchOrigin, data, timeoutMs }),
  };
}
