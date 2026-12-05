import type { PostBucketType__1 } from "../../../candid/PostBucket/PostBucket";
import type { UserListItem } from "../../../candid/User/User";
import type { PostKeyProperties } from "../../../candid/PostCore/PostCore";
import { PageHead } from "../../../lib/seo/PageHead";
import {
  SITE_NAME,
  SITE_ORIGIN,
  articleTags,
} from "../../../lib/seo/pageHead";
import { formatIsoDate } from "../lib/articleSeo";

// Dynamic article SEO. The common tag set (title, description, canonical,
// Open Graph, Twitter card) comes from the shared article builder in
// lib/seo/pageHead and is rendered by PageHead; this component adds the
// article-only extras (article:* meta and JSON-LD). React 19 hoists the tags
// into <head>; the static defaults in index.html are removed on start.
//
// Targets JS-capable consumers: modern Googlebot and link-preview unfurlers
// that run JavaScript. There is no crawler proxy in front of nuance.xyz;
// readers that do not run JavaScript get the prerendered pages (NIC-1161).

const NUANCE_LOGO = `${SITE_ORIGIN}/og-image.png`;

type Props = {
  post: PostBucketType__1;
  author: UserListItem | null;
  publication: UserListItem | null;
  meta: PostKeyProperties | null;
};

export function ArticleHead({ post, author, publication, meta }: Props) {
  const title = post.title || "Article";
  const tags = articleTags(post);
  const { description, canonical: url, ogImage: image } = tags;

  const authorHandle = (post.creatorHandle || post.handle).toLowerCase();
  const authorName = author?.displayName || authorHandle;
  const authorUrl = `${SITE_ORIGIN}/${authorHandle}`;

  const published = formatIsoDate(post.publishedDate) || formatIsoDate(post.created);
  const modifiedRaw = formatIsoDate(post.modified);
  const modified = modifiedRaw && modifiedRaw !== published ? modifiedRaw : "";

  const tagNames = meta?.tags ?? [];

  // JSON-LD Article schema. Optional fields are omitted when empty so the
  // emitted JSON stays clean (Google's Rich Results test flags empty values
  // as warnings).
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    image,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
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

  return (
    <PageHead tags={tags}>
      <meta property="article:author" content={authorName} />
      {published && <meta property="article:published_time" content={published} />}
      {modified && <meta property="article:modified_time" content={modified} />}
      {tagNames.map((tag) => (
        <meta key={tag.tagId} property="article:tag" content={tag.tagName} />
      ))}

      {/* JSON-LD Article schema. Escape `<` to `<` so user-controlled
          string fields (article title, description) can't break out of the
          <script> tag — `</script>` inside raw-text-tokenized script content
          would otherwise terminate the JSON-LD block and let following HTML
          execute. Standard JSON-LD-in-HTML defense; see PR #7 review B1. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </PageHead>
  );
}
