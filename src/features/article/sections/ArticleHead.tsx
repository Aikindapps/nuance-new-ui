import type { PostBucketType__1 } from "../../../candid/PostBucket/PostBucket";
import type { UserListItem } from "../../../candid/User/User";
import type { PostKeyProperties } from "../../../candid/PostCore/PostCore";
import { PageHead } from "../../../lib/seo/PageHead";
import {
  articleExtraMeta,
  articleJsonLd,
  articleTags,
} from "../../../lib/seo/pageHead";

// Dynamic article SEO. The common tag set (title, description, canonical,
// Open Graph, Twitter card) comes from the shared article builder in
// lib/seo/pageHead and is rendered by PageHead; this component adds the
// article-only extras (article:* meta and JSON-LD), built by the same module
// so the Cloudflare Worker's copies (worker/) emit identical tags. React 19
// hoists the tags into <head>; the static defaults in index.html are removed
// on start.
//
// Targets JS-capable consumers: modern Googlebot and link-preview unfurlers
// that run JavaScript. There is no crawler proxy in front of nuance.xyz;
// readers that do not run JavaScript get the prerendered pages (NIC-1161).

type Props = {
  post: PostBucketType__1;
  author: UserListItem | null;
  publication: UserListItem | null;
  meta: PostKeyProperties | null;
};

export function ArticleHead({ post, author, publication, meta }: Props) {
  const tags = articleTags(post);
  const extraMeta = articleExtraMeta(post, author, meta?.tags ?? []);

  return (
    <PageHead tags={tags}>
      {extraMeta.map((m) => (
        <meta key={m.key} property={m.property} content={m.content} />
      ))}

      {/* JSON-LD Article schema; the builder escapes `<` so user-controlled
          fields can't close the <script> tag (PR #7 review B1). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: articleJsonLd(post, tags, author, publication),
        }}
      />
    </PageHead>
  );
}
