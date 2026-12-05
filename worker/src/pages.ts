// Pure HTML builders: a plain view model in, a full HTML document out. No
// script runs in these pages, so the only <script> is the JSON-LD data block.

import { buildArticleUrl } from "../../src/lib/articleUrl";
import {
  SITE_NAME,
  SITE_ORIGIN,
  articleExtraMeta,
  articleJsonLd,
  articleTags,
  canonicalUrl,
  publicationTags,
  writerTags,
  type ArticleSeoInput,
  type PageTags,
} from "../../src/lib/seo/pageHead";
import { formatIsoDate } from "../../src/features/article/lib/articleSeo";
import {
  nftPurchaseCopy,
  subscriptionPurchaseCopy,
} from "../../src/constants/copy";
import { sanitizeArticleHtml } from "./sanitize";

export type NamedUser = { handle: string; displayName: string };

export type ArticleView = {
  post: ArticleSeoInput & {
    isPremium: boolean;
    isMembersOnly: boolean;
    isDraft: boolean;
    isPublication: boolean;
  };
  author: NamedUser | null;
  publication: NamedUser | null;
  tags: Array<{ tagId: string; tagName: string }>;
};

// One row of a writer's or publication's article list.
export type ListedArticle = {
  url: string;
  handle: string;
  postId: string;
  bucketCanisterId: string;
  title: string;
  publishedDate: string;
  created: string;
};

export type ProfileView = {
  handle: string;
  displayName: string;
  bio: string;
  avatar: string;
  articles: ListedArticle[];
};

export const MAX_LISTED = 50;

export function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// UTC instant of a ms-as-text timestamp: "" when missing/unparseable.
function isoOf(post: { publishedDate: string; created: string }): string {
  return formatIsoDate(post.publishedDate) || formatIsoDate(post.created);
}

function timeTag(iso: string): string {
  return iso ? `<time datetime="${esc(iso)}">${iso.slice(0, 10)}</time>` : "";
}

// Newest first by publishedDate, falling back to created. UTC ms numbers, so
// the order never depends on the machine's time zone.
export function newestFirst<T extends { publishedDate: string; created: string }>(
  items: T[],
): T[] {
  const ms = (p: T) => Date.parse(isoOf(p)) || 0;
  return items
    .map((item, i) => ({ item, i, t: ms(item) }))
    .sort((a, b) => b.t - a.t || a.i - b.i)
    .map((x) => x.item);
}

// A site-relative, percent-encoded href for a stored post path. The stored
// url wins; the app-built path only stands in for one that is not a path.
export function postHref(p: {
  url: string;
  handle: string;
  postId: string;
  bucketCanisterId: string;
  title: string;
}): string {
  const path =
    typeof p.url === "string" && p.url.startsWith("/") && !p.url.startsWith("//")
      ? p.url
      : buildArticleUrl({
          handle: p.handle,
          postId: p.postId,
          bucketCanisterId: p.bucketCanisterId,
          title: p.title || "Article",
        });
  return canonicalUrl(path).slice(SITE_ORIGIN.length);
}

const writerHref = (handle: string) => `/${encodeURIComponent(handle.toLowerCase())}`;
const publicationHref = (handle: string) =>
  `/publication/${encodeURIComponent(handle.toLowerCase())}`;

const STYLE =
  "body{font:16px/1.6 system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem;color:#111}" +
  "img{max-width:100%;height:auto}a{color:#0b57d0}.site{font-weight:700;text-decoration:none}" +
  ".meta{color:#555}ul.tags{list-style:none;padding:0;display:flex;gap:.5rem;flex-wrap:wrap}";

function metaProp(property: string, content: string): string {
  return `<meta property="${esc(property)}" content="${esc(content)}">`;
}

function headTags(t: PageTags): string[] {
  return [
    `<title>${esc(t.title)}</title>`,
    `<meta name="description" content="${esc(t.description)}">`,
    `<link rel="canonical" href="${esc(t.canonical)}">`,
    metaProp("og:type", t.ogType),
    metaProp("og:title", t.ogTitle),
    metaProp("og:description", t.ogDescription),
    metaProp("og:url", t.ogUrl),
    metaProp("og:image", t.ogImage),
    metaProp("og:site_name", t.ogSiteName),
    `<meta name="twitter:card" content="${esc(t.twitterCard)}">`,
    `<meta name="twitter:title" content="${esc(t.twitterTitle)}">`,
    `<meta name="twitter:description" content="${esc(t.twitterDescription)}">`,
    `<meta name="twitter:image" content="${esc(t.twitterImage)}">`,
  ];
}

function document_(head: string[], body: string): string {
  return (
    "<!doctype html>\n" +
    '<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    head.join("\n") +
    `\n<style>${STYLE}</style>\n</head>\n<body>\n` +
    `<p><a class="site" href="/">${SITE_NAME}</a></p>\n` +
    body +
    "\n</body>\n</html>\n"
  );
}

function httpsImage(src: string, alt: string): string {
  const s = (src ?? "").trim();
  return /^https:\/\//i.test(s) ? `<img src="${esc(s)}" alt="${esc(alt)}">` : "";
}

export function renderArticle(view: ArticleView): string {
  const { post, author, publication, tags: tagList } = view;
  const tags = articleTags(post);
  const title = post.title || "Article";

  const authorHandle = (post.creatorHandle || post.handle).toLowerCase();
  const authorName = author?.displayName || authorHandle;
  let byline = `By <a href="${esc(writerHref(authorHandle))}">${esc(authorName)}</a> (@${esc(authorHandle)})`;
  if (post.isPublication && post.handle) {
    const pubName = publication?.displayName || post.handle.toLowerCase();
    byline += ` in <a href="${esc(publicationHref(post.handle))}">${esc(pubName)}</a>`;
  }

  const locked =
    (post.isPremium || post.isMembersOnly) && post.content.trim() === "";
  const paywall = post.isPremium ? nftPurchaseCopy : subscriptionPurchaseCopy;
  const content = locked
    ? (post.subtitle ? `<p>${esc(post.subtitle)}</p>\n` : "") +
      `<p>${esc(paywall.paywallHeading)}</p>\n<p>${esc(paywall.paywallBody)}</p>`
    : sanitizeArticleHtml(post.content);

  const iso = isoOf(post);
  const image = locked ? httpsImage(post.headerImage, "") : httpsImage(post.headerImage, title);
  const tagItems = tagList
    .map(
      (t) =>
        `<li><a href="/explore/topic/${esc(encodeURIComponent(t.tagName.toLowerCase()))}">${esc(t.tagName)}</a></li>`,
    )
    .join("");

  const body =
    "<article>\n" +
    `<h1>${esc(title)}</h1>\n` +
    (post.subtitle && !locked ? `<p class="subtitle">${esc(post.subtitle)}</p>\n` : "") +
    `<p class="meta">${byline}${iso ? " · " + timeTag(iso) : ""}</p>\n` +
    (image ? image + "\n" : "") +
    `<div class="content">\n${content}\n</div>\n` +
    (tagItems ? `<ul class="tags">${tagItems}</ul>\n` : "") +
    "</article>";

  const head = [
    ...headTags(tags),
    ...articleExtraMeta(post, author, tagList).map((m) => metaProp(m.property, m.content)),
    `<script type="application/ld+json">${articleJsonLd(post, tags, author, publication)}</script>`,
  ];
  return document_(head, body);
}

function renderProfile(view: ProfileView, tags: PageTags, name: string, kind: string): string {
  const articles = newestFirst(view.articles).slice(0, MAX_LISTED);
  const items = articles
    .map((a) => {
      const iso = isoOf(a);
      return `<li><a href="${esc(postHref(a))}">${esc(a.title || "Untitled")}</a>${iso ? " " + timeTag(iso) : ""}</li>`;
    })
    .join("\n");
  const body =
    "<main>\n" +
    httpsImage(view.avatar, name) +
    `\n<h1>${esc(name)}</h1>\n` +
    `<p class="meta">${kind} @${esc(view.handle.toLowerCase())}</p>\n` +
    (view.bio.trim() ? `<p>${esc(view.bio)}</p>\n` : "") +
    (items ? `<h2>Articles</h2>\n<ul>\n${items}\n</ul>` : "") +
    "\n</main>";
  return document_(headTags(tags), body);
}

export function renderWriter(view: ProfileView): string {
  const h = view.handle.toLowerCase();
  const tags = writerTags(h, view.displayName, view.bio, view.avatar);
  return renderProfile(view, tags, view.displayName || `@${h}`, "Writer");
}

export function renderPublication(view: ProfileView): string {
  const h = view.handle.toLowerCase();
  const tags = publicationTags(h, view.displayName, view.bio, view.avatar);
  return renderProfile(view, tags, view.displayName || h, "Publication");
}

export function renderNotFound(): string {
  return document_(
    [`<title>Not found — ${SITE_NAME}</title>`, '<meta name="robots" content="noindex">'],
    "<main>\n<h1>Not found</h1>\n<p>This page does not exist on Nuance.</p>\n</main>",
  );
}
