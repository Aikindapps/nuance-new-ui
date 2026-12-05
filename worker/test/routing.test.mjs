import test from "node:test";
import assert from "node:assert/strict";
import { ARTICLE_PATH, BUCKET, handlerWith, req, routeFor, fakeData } from "./helpers.mjs";

const seg = `16721-${BUCKET}`;

test("T3: routeFor maps paths to copy kinds exactly as B1", () => {
  const cases = [
    [ARTICLE_PATH, { kind: "article", postId: "16721", bucketCanisterId: BUCKET }],
    [ARTICLE_PATH + "/", { kind: "article", postId: "16721", bucketCanisterId: BUCKET }],
    [`/%C3%B6sman/4083-${BUCKET}/icp-tokenomics-problem`, { kind: "article", postId: "4083", bucketCanisterId: BUCKET }],
    ["/isaiahb", { kind: "writer", handle: "isaiahb" }],
    ["/isaiahb/", { kind: "writer", handle: "isaiahb" }],
    ["/@IsaiahB", { kind: "writer", handle: "isaiahb" }],
    ["/%C3%96sman", { kind: "writer", handle: "ösman" }],
    ["/publication/Nuance", { kind: "publication", handle: "nuance" }],
    ["/publication/nuance/", { kind: "publication", handle: "nuance" }],
    // Pass-through.
    ["/", null],
    ["/publication/nuance/news", null],
    ["/publication/nuance/manage/articles", null],
    ["/publication", null],
    ["/isaiahb/16721-" + BUCKET + "/slug/extra", null],
    ["/isaiahb/nohyphen/slug", null],
    ["/isaiahb/-" + BUCKET + "/slug", null],
    ["/isaiahb/16721/slug", null],
    ["/isaiahb//slug", null],
    ["/isaiahb//", null],
    ["/%E0%A4%A", null],
    ["/%ZZ", null],
    ["/a%2Fb", null],
    ["/@", null],
    ["/favicon.svg", null],
    ["/robots.txt", null],
    ["/sitemap.xml", null],
    ["/.well-known/ii-alternative-origins", null],
    ["/google1234abcd.html", null],
    ["/assets/index-abc.js", null],
    ["/og-image.png", null],
    ["/some.dotted/" + seg + "/slug", null],
  ];
  for (const [path, want] of cases) assert.deepEqual(routeFor(path), want, path);
  for (const first of [
    "new", "following", "write", "my-articles", "notifications", "wallet", "search",
    "explore", "profile", "callback", "activity", "user", "my-profile", "article",
    "register", "timed-out", "metrics", "assets",
    "verify-email", "unsubscribe",
  ]) {
    assert.equal(routeFor("/" + first), null, "/" + first);
    assert.equal(routeFor(`/${first}/${seg}/slug`), null, `/${first}/3 segments`);
    assert.equal(routeFor(`/${first.toUpperCase()}`), null, first.toUpperCase());
  }
});

test("T3: only GET and HEAD of a listed fetcher get a copy", async () => {
  for (const [method, copy] of [["GET", true], ["HEAD", true], ["POST", false], ["PUT", false], ["DELETE", false]]) {
    const { handle, data, origin } = handlerWith();
    const res = await handle(req("/isaiahb", { method, body: copy ? undefined : "x" }));
    assert.equal(data.calls.length, copy ? 1 : 0, method);
    assert.equal(origin.seen.length, copy ? 0 : 1, method);
    assert.equal(res.status, 200);
  }
});

test("T3: the handler asks the data source with the parsed ids and handle", async () => {
  const data = fakeData();
  const { handle } = handlerWith({ data });
  await handle(req(ARTICLE_PATH));
  await handle(req("/@Alice"));
  await handle(req("/publication/Pub"));
  assert.deepEqual(data.calls, [
    ["article", "16721", BUCKET],
    ["writer", "alice"],
    ["publication", "pub"],
  ]);
});
