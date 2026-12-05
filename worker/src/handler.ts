// All routing and response logic. The live canister reads (DataSource) and the
// origin fetch are injected, so tests run it offline with fakes.

import { parseArticleSegment } from "../../src/lib/articleUrl";
import { isListedFetcher } from "./bots";
import {
  MAX_LISTED,
  newestFirst,
  renderArticle,
  renderNotFound,
  renderPublication,
  renderWriter,
  type ArticleView,
  type ProfileView,
} from "./pages";

// Each resolves to a plain view model, or null when there is no such page, and
// rejects when a canister cannot be read.
export type DataSource = {
  article(postId: string, bucketCanisterId: string): Promise<ArticleView | null>;
  writer(handle: string): Promise<ProfileView | null>;
  publication(handle: string): Promise<ProfileView | null>;
};

export type HandlerDeps = {
  origin: string;
  fetchOrigin(req: Request): Promise<Response>;
  data: DataSource;
  // For the whole data step. Default 8,000 ms.
  timeoutMs?: number;
};

// First path segments that are app routes (src/main.tsx) or old-app routes
// (src/routes/oldAddresses.tsx), never writers. "publication" is routed on its
// own below.
const RESERVED = new Set([
  "new", "following", "write", "my-articles", "notifications", "wallet",
  "search", "explore", "profile", "callback", "activity", "user",
  "my-profile", "article", "register", "timed-out", "metrics", "assets",
  "publication",
  "verify-email", "unsubscribe",
]);

const COPY_HEADERS: Record<string, string> = {
  "content-type": "text/html; charset=utf-8",
  "content-security-policy":
    "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; sandbox",
  "x-content-type-options": "nosniff",
  vary: "User-Agent",
  "cache-control": "public, max-age=300",
};

type Route =
  | { kind: "article"; postId: string; bucketCanisterId: string }
  | { kind: "writer"; handle: string }
  | { kind: "publication"; handle: string };

const normalizeHandle = (raw: string) => raw.replace(/^@/, "").toLowerCase();

// null = not a page that gets a copy.
export function routeFor(pathname: string): Route | null {
  let path = pathname;
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  if (!path.startsWith("/")) return null;
  const raw = path.slice(1).split("/");
  if (raw.some((s) => s === "")) return null;
  let seg: string[];
  try {
    seg = raw.map(decodeURIComponent);
  } catch {
    return null;
  }
  if (seg.some((s) => s.includes("/"))) return null;

  if (seg.length === 2 && seg[0] === "publication") {
    const handle = normalizeHandle(seg[1]);
    return handle ? { kind: "publication", handle } : null;
  }
  const first = seg[0].toLowerCase();
  if (RESERVED.has(first) || seg[0].includes(".")) return null;
  if (seg.length === 1) {
    const handle = normalizeHandle(seg[0]);
    return handle ? { kind: "writer", handle } : null;
  }
  if (seg.length === 3) {
    const ids = parseArticleSegment(seg[1]);
    return ids ? { kind: "article", ...ids } : null;
  }
  return null;
}

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      p,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("data step timed out")), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export function createHandler(deps: HandlerDeps): (request: Request) => Promise<Response> {
  const timeoutMs = deps.timeoutMs ?? 8000;

  // Everything that is not a copy goes to the origin as it came in; the
  // answer (status, headers, body stream) is returned untouched.
  const passThrough = (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const hasBody = request.method !== "GET" && request.method !== "HEAD" && request.body !== null;
    const init: RequestInit & { duplex?: "half" } = {
      method: request.method,
      headers: request.headers,
      redirect: "manual",
    };
    if (hasBody) {
      init.body = request.body;
      init.duplex = "half";
    }
    return deps.fetchOrigin(new Request(deps.origin + url.pathname + url.search, init));
  };

  const respond = (request: Request, status: number, html: string): Response =>
    new Response(request.method === "HEAD" ? null : html, {
      status,
      headers: COPY_HEADERS,
    });

  const build = async (route: Route): Promise<{ status: number; html: string }> => {
    const notFound = { status: 404, html: renderNotFound() };
    if (route.kind === "article") {
      const view = await deps.data.article(route.postId, route.bucketCanisterId);
      if (!view || view.post.isDraft) return notFound;
      return { status: 200, html: renderArticle(view) };
    }
    const view =
      route.kind === "writer"
        ? await deps.data.writer(route.handle)
        : await deps.data.publication(route.handle);
    if (!view) return notFound;
    const capped = { ...view, articles: newestFirst(view.articles).slice(0, MAX_LISTED) };
    return {
      status: 200,
      html: route.kind === "writer" ? renderWriter(capped) : renderPublication(capped),
    };
  };

  return async (request) => {
    const listed =
      (request.method === "GET" || request.method === "HEAD") &&
      isListedFetcher(request.headers.get("user-agent"));
    const route = listed ? routeFor(new URL(request.url).pathname) : null;
    if (!route) return passThrough(request);

    try {
      const page = await withTimeout(build(route), timeoutMs);
      return respond(request, page.status, page.html);
    } catch {
      // Canister trouble, timeout or a page that could not be built: the
      // fetcher gets the app, as before the Worker.
      return passThrough(request);
    }
  };
}
