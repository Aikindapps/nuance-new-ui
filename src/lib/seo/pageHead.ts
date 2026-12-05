import { buildArticleUrl } from "../articleUrl";
import {
  extractExcerpt,
  formatIsoDate,
} from "../../features/article/lib/articleSeo";
import { categoryPath } from "../../features/publication/lib/categories";
import {
  exploreCopy,
  homeMetadata,
  publicationCopy,
  writerProfileCopy,
} from "../../constants/copy";

// Head tags for every public page, as plain data. Pure on purpose (no React,
// no DOM, no import.meta): PageHead.tsx renders it in the browser and the
// prerender script (NIC-1161) calls the same builders from Node.

export const SITE_ORIGIN = "https://nuance.xyz";
export const SITE_NAME = "Nuance";
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;

// Marks the static tags in index.html (and, later, in prerendered pages) that
// the app removes on start so each page's own tags appear exactly once.
export const STATIC_HEAD_ATTR = "data-static-head";

export type PageTags = {
  title: string;
  description: string;
  canonical: string;
  ogType: "website" | "article" | "profile";
  ogTitle: string;
  ogDescription: string;
  ogUrl: string;
  ogImage: string;
  ogSiteName: string;
  twitterCard: "summary_large_image" | "summary";
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
};

// SITE_ORIGIN + path, with every non-printable-ASCII character (<= 0x20 or
// >= 0x7F) percent-encoded as UTF-8. Existing %XX escapes and all other ASCII
// are left alone, so an already-encoded path is not encoded twice.
export function canonicalUrl(path: string): string {
  const encoded = path.replace(/[^\x21-\x7e]/gu, (ch) => {
    try {
      return encodeURIComponent(ch);
    } catch {
      return "%EF%BF%BD"; // lone surrogate
    }
  });
  return SITE_ORIGIN + encoded;
}

function absoluteImage(image: string): string {
  const src = image.trim();
  if (/^https?:\/\//i.test(src)) return src;
  if (src.startsWith("/") && !src.startsWith("//")) return SITE_ORIGIN + src;
  return DEFAULT_OG_IMAGE;
}

type BuildInput = {
  title: string;
  // Defaults to `title` (the article page shows a longer document title).
  shareTitle?: string;
  // Text the description is cut from; `fallback` is used when it is empty.
  text: string;
  fallback: string;
  path: string;
  ogType: PageTags["ogType"];
  image: string;
  // An avatar is a square picture: it gets the small "summary" card.
  imageKind: "header" | "avatar";
};

function buildPageTags(i: BuildInput): PageTags {
  const description = extractExcerpt(i.text, 155) || i.fallback;
  const canonical = canonicalUrl(i.path);
  const image = absoluteImage(i.image);
  const shareTitle = i.shareTitle ?? i.title;
  return {
    title: i.title,
    description,
    canonical,
    ogType: i.ogType,
    ogTitle: shareTitle,
    ogDescription: description,
    ogUrl: canonical,
    ogImage: image,
    ogSiteName: SITE_NAME,
    twitterCard:
      i.imageKind === "avatar" && image !== DEFAULT_OG_IMAGE
        ? "summary"
        : "summary_large_image",
    twitterTitle: shareTitle,
    twitterDescription: description,
    twitterImage: image,
  };
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);
}

function normalizeHandle(raw: string): string {
  return raw.replace(/^@/, "").toLowerCase();
}

export function homeTags(variant: "popular" | "new"): PageTags {
  const meta = homeMetadata[variant];
  return buildPageTags({
    title: meta.title,
    text: meta.description,
    fallback: meta.description,
    path: variant === "new" ? "/new" : "/",
    ogType: "website",
    image: "",
    imageKind: "header",
  });
}

export type ArticleTagsInput = {
  url: string;
  handle: string;
  postId: string;
  bucketCanisterId: string;
  title: string;
  subtitle: string;
  content: string;
  headerImage: string;
};

export function articleTags(post: ArticleTagsInput): PageTags {
  const title = post.title || "Article";
  // The back end's own post path is what search engines indexed; the
  // app-built path is only a fallback for a record without one.
  const path =
    typeof post.url === "string" && post.url.startsWith("/")
      ? post.url
      : buildArticleUrl({
          handle: post.handle,
          postId: post.postId,
          bucketCanisterId: post.bucketCanisterId,
          title,
        });
  return buildPageTags({
    title: `${title} — ${SITE_NAME}`,
    shareTitle: title,
    text: post.subtitle?.trim() || post.content,
    fallback: "Read this article on Nuance.",
    path,
    ogType: "article",
    image: post.headerImage?.trim() ?? "",
    imageKind: "header",
  });
}

// What the article's extra head tags need beyond articleTags' input.
export type ArticleSeoInput = ArticleTagsInput & {
  creatorHandle: string;
  publishedDate: string;
  created: string;
  modified: string;
};

type NamedUser = { handle?: string; displayName?: string } | null;

const NUANCE_LOGO = `${SITE_ORIGIN}/og-image.png`;

function articleDates(post: ArticleSeoInput) {
  const published =
    formatIsoDate(post.publishedDate) || formatIsoDate(post.created);
  const modifiedRaw = formatIsoDate(post.modified);
  const modified = modifiedRaw && modifiedRaw !== published ? modifiedRaw : "";
  return { published, modified };
}

// JSON-LD Article schema, serialized for a <script type="application/ld+json">
// block. Optional fields are omitted when empty so the emitted JSON stays clean
// (Google's Rich Results test flags empty values as warnings). `<` is escaped
// to \u003c so user-controlled string fields (article title, description) can't
// break out of the <script> tag: `</script>` inside raw-text-tokenized script
// content would otherwise terminate the JSON-LD block and let following HTML
// execute. Standard JSON-LD-in-HTML defense; see PR #7 review B1.
export function articleJsonLd(
  post: ArticleSeoInput,
  tags: PageTags,
  author: NamedUser,
  publication: NamedUser,
): string {
  const title = post.title || "Article";
  const authorHandle = (post.creatorHandle || post.handle).toLowerCase();
  const authorUrl = `${SITE_ORIGIN}/${authorHandle}`;
  const { published, modified } = articleDates(post);

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description: tags.description,
    image: tags.ogImage,
    mainEntityOfPage: { "@type": "WebPage", "@id": tags.canonical },
    author: {
      "@type": "Person",
      name: author?.displayName || authorHandle,
      url: authorUrl,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_ORIGIN,
      logo: { "@type": "ImageObject", url: NUANCE_LOGO },
    },
  };
  if (published) jsonLd.datePublished = published;
  if (modified) jsonLd.dateModified = modified;
  if (publication?.displayName) {
    jsonLd.publisher = {
      "@type": "Organization",
      name: publication.displayName,
      url: `${SITE_ORIGIN}/publication/${(publication.handle || "").toLowerCase()}`,
    };
  }
  return JSON.stringify(jsonLd).replace(/</g, "\\u003c");
}

// The article-only <meta property=...> tags, in emitted order: author,
// published_time, modified_time, then one article:tag per tag.
export function articleExtraMeta(
  post: ArticleSeoInput,
  author: NamedUser,
  tagNames: ReadonlyArray<{ tagId: string; tagName: string }>,
): Array<{ property: string; content: string; key: string }> {
  const authorHandle = (post.creatorHandle || post.handle).toLowerCase();
  const { published, modified } = articleDates(post);
  const metas = [
    {
      property: "article:author",
      content: author?.displayName || authorHandle,
      key: "article:author",
    },
  ];
  if (published) {
    metas.push({
      property: "article:published_time",
      content: published,
      key: "article:published_time",
    });
  }
  if (modified) {
    metas.push({
      property: "article:modified_time",
      content: modified,
      key: "article:modified_time",
    });
  }
  for (const tag of tagNames) {
    metas.push({
      property: "article:tag",
      content: tag.tagName,
      key: `article:tag:${tag.tagId}`,
    });
  }
  return metas;
}

export function writerTags(
  handle: string,
  displayName: string,
  bio: string,
  avatar: string,
): PageTags {
  const h = normalizeHandle(handle);
  const name = displayName || `@${h}`;
  return buildPageTags({
    title: `${name} ${writerProfileCopy.metaTitleSuffix}`,
    text: bio,
    fallback: fill(writerProfileCopy.metaDescriptionFallback, { name }),
    path: `/${h}`,
    ogType: "profile",
    image: avatar,
    imageKind: "avatar",
  });
}

export function publicationTags(
  handle: string,
  displayName: string,
  bio: string,
  avatar: string,
  category?: { label: string; slug: string },
): PageTags {
  const h = normalizeHandle(handle);
  const name = displayName || h;
  if (category) {
    const label = category.label.trim();
    return buildPageTags({
      title: `${label} · ${name} ${publicationCopy.metaTitleSuffix}`,
      text: fill(publicationCopy.categoryMetaDescription, { category: label, name }),
      fallback: "",
      path: categoryPath(h, category.slug),
      ogType: "website",
      image: avatar,
      imageKind: "avatar",
    });
  }
  return buildPageTags({
    title: `${name} ${publicationCopy.metaTitleSuffix}`,
    text: bio,
    fallback: fill(publicationCopy.metaDescriptionFallback, { name }),
    path: `/publication/${h}`,
    ogType: "website",
    image: avatar,
    imageKind: "avatar",
  });
}

export function topicTags(tag: string): PageTags {
  return buildPageTags({
    title: `${tag} ${exploreCopy.metaTitleSuffix}`,
    text: fill(exploreCopy.topicMetaDescription, { tag }),
    fallback: "",
    path: `/explore/topic/${encodeURIComponent(tag.toLowerCase())}`,
    ogType: "website",
    image: "",
    imageKind: "header",
  });
}

function explorePage(
  title: string,
  description: string,
  path: string,
): PageTags {
  return buildPageTags({
    title: `${title} ${exploreCopy.metaTitleSuffix}`,
    text: description,
    fallback: description,
    path,
    ogType: "website",
    image: "",
    imageKind: "header",
  });
}

export function explorePublicationsTags(): PageTags {
  return explorePage(
    exploreCopy.publicationsTitle,
    exploreCopy.publicationsMetaDescription,
    "/explore/publications",
  );
}

export function exploreWritersTags(): PageTags {
  return explorePage(
    exploreCopy.writersTitle,
    exploreCopy.writersMetaDescription,
    "/explore/writers",
  );
}

export function exploreTopicsTags(): PageTags {
  return explorePage(
    exploreCopy.topicsTitle,
    exploreCopy.topicsMetaDescription,
    "/explore/topics",
  );
}
