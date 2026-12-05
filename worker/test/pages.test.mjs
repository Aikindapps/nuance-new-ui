import test from "node:test";
import assert from "node:assert/strict";
import { ARTICLE_PATH, BUCKET, articleView, fakeData, handlerWith, listed, profileView, req } from "./helpers.mjs";

const html = async (res) => await res.text();
const ldOf = (page) => {
  const m = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(m, "ld+json block present");
  return m[1];
};

test("T6: article copy has title, links, UTC date, tags, cleaned body, canonical, og, JSON-LD", async () => {
  const view = articleView({
    post: { isPublication: true, handle: "nuance", creatorHandle: "isaiahb" },
    publication: { handle: "Nuance", displayName: "The Nuance Review" },
  });
  const { handle } = handlerWith({ data: fakeData({ article: () => view }) });
  const res = await handle(req(ARTICLE_PATH));
  assert.equal(res.status, 200);
  const page = await html(res);
  assert.ok(page.startsWith("<!doctype html>"));
  assert.ok(page.includes('<html lang="en">'));
  assert.ok(page.includes('<meta charset="utf-8">'));
  assert.ok(page.includes("<title>Caffeine &amp; Revolution — Nuance</title>"));
  assert.ok(page.includes('<h1>Caffeine &amp; Revolution</h1>'));
  assert.ok(page.includes("How coffee changed the world"));
  assert.ok(page.includes('By <a href="/isaiahb">Isaiah B</a> (@isaiahb)'));
  assert.ok(page.includes('in <a href="/publication/nuance">The Nuance Review</a>'));
  // 23:59:59 UTC on the 5th: the UTC day, whatever the machine's zone.
  assert.ok(page.includes('<time datetime="2024-12-05T23:59:59.000Z">2024-12-05</time>'));
  assert.ok(page.includes('<a href="/explore/topic/coffee">Coffee</a>'));
  assert.ok(page.includes("<p>Hello <strong>world</strong></p>"));
  assert.ok(!page.includes("alert(1)"));
  assert.ok(page.includes('<link rel="canonical" href="https://nuance.xyz' + ARTICLE_PATH + '">'));
  assert.ok(page.includes('<meta property="og:title" content="Caffeine &amp; Revolution">'));
  assert.ok(page.includes('<meta property="og:image" content="https://img.test/h.png">'));
  assert.ok(page.includes('<meta property="article:author" content="Isaiah B">'));
  assert.ok(page.includes('<meta property="article:published_time" content="2024-12-05T23:59:59.000Z">'));
  assert.ok(page.includes('<meta property="article:tag" content="Coffee">'));
  assert.ok(page.includes('<img src="https://img.test/h.png"'));
  assert.ok(page.includes('<a class="site" href="/">Nuance</a>'));

  const ld = ldOf(page);
  const parsed = JSON.parse(ld);
  assert.equal(parsed.headline, "Caffeine & Revolution");
  assert.equal(parsed.datePublished, "2024-12-05T23:59:59.000Z");
  assert.equal(parsed.publisher.name, "The Nuance Review");
  assert.ok(!ld.toLowerCase().includes("</script"));
  assert.equal((page.match(/<script/g) || []).length, 1, "only the JSON-LD script");
});

test("T6: the canonical comes from the stored url (Unicode percent-encoded), never the request path", async () => {
  const url = `/ösman/4083-${BUCKET}/icp-tokenomics-problem`;
  const view = articleView({ post: { url, handle: "ösman", creatorHandle: "ösman", postId: "4083" } });
  const { handle } = handlerWith({ data: fakeData({ article: () => view }) });
  const page = await html(await handle(req(`/%C3%B6sman/4083-${BUCKET}/a-different-slug`)));
  const enc = `/%C3%B6sman/4083-${BUCKET}/icp-tokenomics-problem`;
  assert.ok(page.includes(`<link rel="canonical" href="https://nuance.xyz${enc}">`));
  assert.ok(page.includes(`<meta property="og:url" content="https://nuance.xyz${enc}">`));
  assert.ok(!page.includes("a-different-slug"));
  assert.ok(page.includes('href="/%C3%B6sman"'), "writer link is encoded");
});

test("T6: a title that tries to close the JSON-LD script cannot", async () => {
  const view = articleView({ post: { title: '</script><script>alert(1)</script>', subtitle: "" } });
  const { handle } = handlerWith({ data: fakeData({ article: () => view }) });
  const page = await html(await handle(req(ARTICLE_PATH)));
  const ld = ldOf(page);
  assert.ok(!ld.toLowerCase().includes("</script"));
  assert.equal(JSON.parse(ld).headline, '</script><script>alert(1)</script>');
  assert.equal((page.match(/<script/gi) || []).length, 1);
  assert.ok(!page.includes("<script>alert"));
});

test("T7: locked premium and members-only articles show the paywall wording and no body", async () => {
  const cases = [
    [{ isPremium: true }, "This is a premium article.", "Unlock it permanently by purchasing an NFT key"],
    [{ isMembersOnly: true }, "This is a members-only article.", "Subscribe to get unlimited access"],
  ];
  for (const [flags, heading, body] of cases) {
    const view = articleView({ post: { ...flags, content: "", subtitle: "A teaser" } });
    const { handle } = handlerWith({ data: fakeData({ article: () => view }) });
    const page = await html(await handle(req(ARTICLE_PATH)));
    assert.ok(page.includes(heading), heading);
    assert.ok(page.includes(body), body);
    assert.ok(page.includes("<p>A teaser</p>"));
    assert.ok(!page.includes('class="subtitle"'), "subtitle is not shown twice");
    assert.ok(!page.includes("Hello"));
  }
  // Premium wins when both flags are set, as in the app.
  const both = articleView({ post: { isPremium: true, isMembersOnly: true, content: "  " } });
  const { handle } = handlerWith({ data: fakeData({ article: () => both }) });
  const page = await html(await handle(req(ARTICLE_PATH)));
  assert.ok(page.includes("This is a premium article."));
  // A premium article whose body the canister returned is shown in full.
  const open = articleView({ post: { isPremium: true } });
  const h2 = handlerWith({ data: fakeData({ article: () => open }) }).handle;
  const p2 = await html(await h2(req(ARTICLE_PATH)));
  assert.ok(p2.includes("<p>Hello <strong>world</strong></p>"));
  assert.ok(!p2.includes("This is a premium article."));
});

test("T8: writer and publication copies list at most 50 newest articles, linked by stored url", async () => {
  const mixed = [3, 0, 2, 1].map((i) => listed(i)).concat(
    Array.from({ length: 56 }, (_, k) => listed(10 + k)),
  );
  for (const kind of ["writer", "publication"]) {
    const view = { ...profileView(0), articles: mixed };
    const { handle } = handlerWith({ data: fakeData({ [kind]: () => view }) });
    const path = kind === "writer" ? "/alice" : "/publication/alice";
    const res = await handle(req(path));
    assert.equal(res.status, 200);
    const page = await html(res);
    assert.ok(page.includes("<h1>Alice A</h1>"));
    assert.ok(page.includes("@alice"));
    assert.ok(page.includes("Writes about &lt;things&gt;"));
    assert.ok(page.includes('<img src="https://img.test/a.png"'));
    const links = [...page.matchAll(/<li><a href="([^"]+)">Post (\d+)<\/a>/g)];
    assert.equal(links.length, 50);
    // Newest first: Post 65 down to Post 16 (publishedDate grows with the number).
    assert.deepEqual(links.map((m) => m[2]), Array.from({ length: 50 }, (_, k) => String(65 - k)));
    assert.equal(links[0][1], `/w/65-${BUCKET}/post-65`);
    assert.ok(!page.includes("Post 0<"));
    assert.ok(page.includes('<link rel="canonical" href="https://nuance.xyz' + (kind === "writer" ? "/alice" : "/publication/alice") + '">'));
  }
});

test("T8: list dates are UTC and fall back to created", async () => {
  const articles = [
    { ...listed(1, NEAR_MS()), title: "Late" },
    { ...listed(2, "0"), title: "Fallback", created: "1733443199000" },
  ];
  const { handle } = handlerWith({ data: fakeData({ writer: () => ({ ...profileView(0), articles }) }) });
  const page = await html(await handle(req("/alice")));
  assert.equal([...page.matchAll(/2024-12-05<\/time>/g)].length, 2);
});
function NEAR_MS() {
  return "1733443199000";
}

test("T9: not found (no record, draft article) gives a 404 with noindex", async () => {
  const draft = articleView({ post: { isDraft: true } });
  const cases = [
    [ARTICLE_PATH, { article: () => null }],
    [ARTICLE_PATH, { article: () => draft }],
    ["/nobody", { writer: () => null }],
    ["/publication/nothing", { publication: () => null }],
  ];
  for (const [path, over] of cases) {
    const { handle, origin } = handlerWith({ data: fakeData(over) });
    const res = await handle(req(path));
    assert.equal(res.status, 404, path);
    const page = await html(res);
    assert.ok(page.includes('<meta name="robots" content="noindex">'));
    assert.ok(!page.includes("Hello"));
    assert.equal(origin.seen.length, 0);
  }
});

test("T11: security headers on 200 and 404 copies; HEAD has the same head and no body", async () => {
  const want = {
    "content-type": "text/html; charset=utf-8",
    "content-security-policy":
      "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; sandbox",
    "x-content-type-options": "nosniff",
    vary: "User-Agent",
    "cache-control": "public, max-age=300",
  };
  const found = handlerWith().handle;
  const missing = handlerWith({ data: fakeData({ writer: () => null }) }).handle;
  for (const [h, path, status] of [[found, "/alice", 200], [found, ARTICLE_PATH, 200], [missing, "/alice", 404]]) {
    const get = await h(req(path));
    const head = await h(req(path, { method: "HEAD" }));
    assert.equal(get.status, status);
    assert.equal(head.status, status);
    for (const [k, v] of Object.entries(want)) {
      assert.equal(get.headers.get(k), v, k);
      assert.equal(head.headers.get(k), v, "HEAD " + k);
    }
    assert.ok((await get.text()).length > 100);
    assert.equal(await head.text(), "");
  }
});
