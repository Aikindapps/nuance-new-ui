// Sitemap builder for the production upload (NIC-1162). PURE: records in,
// files out. No I/O, no clock, no environment, so identical input in any
// order gives identical bytes in any time zone.
import { SITE_ORIGIN, canonicalUrl } from "../../src/lib/seo/pageHead";

export type SnapshotRecord = {
  url: string;
  title: string;
  handle: string;
  creatorHandle: string;
  isPublication: boolean;
  // Milliseconds since epoch as decimal text.
  modified: string;
};

export type SitemapFile = { file: string; xml: string };

export const MAX_URLS_PER_FILE = 45000;

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>\n';
const XMLNS = "http://www.sitemaps.org/schemas/sitemap/0.9";
// Largest instant whose ISO text still has a four-digit year.
const MAX_MS = 253402300799999;

type Entry = { loc: string; ms: number | null };

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// "1733356800000" -> 1733356800000; empty, 0 or garbage -> null.
function parseMs(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const ms = Number(raw);
  return ms > 0 && ms <= MAX_MS ? ms : null;
}

// UTC "YYYY-MM-DDThh:mm:ssZ".
function lastmodText(ms: number): string {
  return new Date(ms).toISOString().slice(0, 19) + "Z";
}

function newest(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return a > b ? a : b;
}

// The stored path, or the path of an absolute nuance.xyz URL; null if unusable.
function articlePath(url: string): string | null {
  const path = url.startsWith(SITE_ORIGIN + "/") ? url.slice(SITE_ORIGIN.length) : url;
  return path.startsWith("/") ? path : null;
}

function normalizeHandle(raw: string): string {
  return raw.replace(/^@/, "").toLowerCase();
}

function byLoc(a: Entry, b: Entry): number {
  return a.loc < b.loc ? -1 : a.loc > b.loc ? 1 : 0;
}

// Merge entries with the same loc (newest lastmod wins) and sort by loc.
function collapse(entries: Entry[]): Entry[] {
  const byKey = new Map<string, Entry>();
  for (const e of entries) {
    const seen = byKey.get(e.loc);
    if (seen) seen.ms = newest(seen.ms, e.ms);
    else byKey.set(e.loc, { loc: e.loc, ms: e.ms });
  }
  return [...byKey.values()].sort(byLoc);
}

function urlset(entries: Entry[]): string {
  const rows = entries.map((e) => {
    const lastmod = e.ms === null ? "" : `    <lastmod>${lastmodText(e.ms)}</lastmod>\n`;
    return `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n${lastmod}  </url>\n`;
  });
  return `${XML_HEADER}<urlset xmlns="${XMLNS}">\n${rows.join("")}</urlset>\n`;
}

function sitemapIndex(files: string[]): string {
  const rows = files.map(
    (f) => `  <sitemap>\n    <loc>${escapeXml(`${SITE_ORIGIN}/${f}`)}</loc>\n  </sitemap>\n`,
  );
  return `${XML_HEADER}<sitemapindex xmlns="${XMLNS}">\n${rows.join("")}</sitemapindex>\n`;
}

// Returns sitemap.xml (the index) plus its children: sitemap-articles-1.xml,
// -2, ... (at most MAX_URLS_PER_FILE urls each), sitemap-writers.xml and
// sitemap-publications.xml. The index lists articles in numeric order, then
// writers, then publications. Throws when there is no article to list.
export function buildSitemaps(records: SnapshotRecord[]): SitemapFile[] {
  const articles: Entry[] = [];
  const writers: Entry[] = [];
  const publications: Entry[] = [];

  for (const r of records) {
    const path = articlePath(r.url);
    if (path === null) continue;
    const ms = parseMs(r.modified);
    articles.push({ loc: canonicalUrl(path), ms });

    const writer = normalizeHandle(r.isPublication ? r.creatorHandle : r.handle);
    if (writer) writers.push({ loc: canonicalUrl("/" + writer), ms });
    if (r.isPublication) {
      const pub = normalizeHandle(r.handle);
      if (pub) publications.push({ loc: canonicalUrl("/publication/" + pub), ms });
    }
  }

  const articleList = collapse(articles);
  if (articleList.length === 0) throw new Error("no articles to list in the sitemap");

  const children: SitemapFile[] = [];
  for (let i = 0; i < articleList.length; i += MAX_URLS_PER_FILE) {
    children.push({
      file: `sitemap-articles-${children.length + 1}.xml`,
      xml: urlset(articleList.slice(i, i + MAX_URLS_PER_FILE)),
    });
  }
  const writerList = collapse(writers);
  if (writerList.length > 0) {
    children.push({ file: "sitemap-writers.xml", xml: urlset(writerList) });
  }
  const publicationList = collapse(publications);
  if (publicationList.length > 0) {
    children.push({ file: "sitemap-publications.xml", xml: urlset(publicationList) });
  }

  return [{ file: "sitemap.xml", xml: sitemapIndex(children.map((c) => c.file)) }, ...children];
}
