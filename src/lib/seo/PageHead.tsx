import type { ReactNode } from "react";
import type { PageTags } from "./pageHead";

// Renders a page's head tags. React 19 hoists <title>, <meta> and <link>
// into <head>; index.html's static copies are removed on start (main.tsx),
// so each tag below appears once.
export function PageHead({
  tags,
  children,
}: {
  tags: PageTags;
  children?: ReactNode;
}) {
  return (
    <>
      <title>{tags.title}</title>
      <meta name="description" content={tags.description} />
      <link rel="canonical" href={tags.canonical} />
      <meta property="og:type" content={tags.ogType} />
      <meta property="og:title" content={tags.ogTitle} />
      <meta property="og:description" content={tags.ogDescription} />
      <meta property="og:url" content={tags.ogUrl} />
      <meta property="og:image" content={tags.ogImage} />
      <meta property="og:site_name" content={tags.ogSiteName} />
      <meta name="twitter:card" content={tags.twitterCard} />
      <meta name="twitter:title" content={tags.twitterTitle} />
      <meta name="twitter:description" content={tags.twitterDescription} />
      <meta name="twitter:image" content={tags.twitterImage} />
      {children}
    </>
  );
}

// Keeps a page out of search results. Pages that render this render no
// canonical.
export function NoIndex() {
  return <meta name="robots" content="noindex" />;
}
