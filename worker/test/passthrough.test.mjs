import test from "node:test";
import assert from "node:assert/strict";
import { ARTICLE_PATH, BROWSER, GPT, ORIGIN, fakeData, fakeOrigin, handlerWith, req } from "./helpers.mjs";

test("T4: method, path+query, header and POST body reach fetchOrigin; manual redirects", async () => {
  const origin = fakeOrigin();
  const { handle } = handlerWith({ origin });
  await handle(req("/assets/app.js?v=3&x=%20y", { ua: BROWSER, headers: { "x-custom": "abc" } }));
  const got = origin.seen[0];
  assert.equal(got.url, ORIGIN + "/assets/app.js?v=3&x=%20y");
  assert.equal(got.method, "GET");
  assert.equal(got.headers.get("x-custom"), "abc");
  assert.equal(got.headers.get("user-agent"), BROWSER);
  assert.equal(got.redirect, "manual");

  await handle(req("/api/thing", { ua: BROWSER, method: "POST", headers: { "content-type": "text/plain" }, body: "payload-123" }));
  const post = origin.seen[1];
  assert.equal(post.method, "POST");
  assert.equal(post.url, ORIGIN + "/api/thing");
  assert.equal(await post.text(), "payload-123");
  assert.equal(post.headers.get("content-type"), "text/plain");
});

test("T4: the origin's status, headers and body come back unchanged", async () => {
  const answers = [
    () => new Response("<html>app</html>", { status: 200, headers: { "content-type": "text/html", "x-ic": "1", "set-cookie": "a=b" } }),
    () => new Response("nope", { status: 404, headers: { "x-what": "missing" } }),
    () => new Response(null, { status: 302, headers: { location: "/elsewhere" } }),
    () => new Response("boom", { status: 503 }),
  ];
  for (const answer of answers) {
    const sent = answer();
    const { handle } = handlerWith({ origin: fakeOrigin(() => sent) });
    const res = await handle(req("/anything", { ua: BROWSER }));
    assert.equal(res, sent, "the very same Response object is returned (streamed, not copied)");
  }
  const { handle } = handlerWith({
    origin: fakeOrigin(() => new Response(null, { status: 302, headers: { location: "/elsewhere" } })),
  });
  const res = await handle(req("/x", { ua: BROWSER }));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), "/elsewhere");
});

test("T4: a listed fetcher on a non-copy path also passes through", async () => {
  const { handle, data, origin } = handlerWith();
  for (const path of ["/", "/new", "/publication/x/news", "/robots.txt"]) {
    await handle(req(path, { ua: GPT }));
  }
  assert.equal(origin.seen.length, 4);
  assert.equal(data.calls.length, 0);
});

test("T5: a non-listed UA (or none) on an article path passes through, data never called", async () => {
  for (const ua of [BROWSER, "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", null]) {
    const data = fakeData();
    const { handle, origin } = handlerWith({ data });
    for (const path of [ARTICLE_PATH, "/isaiahb", "/publication/x"]) await handle(req(path, { ua }));
    assert.equal(data.calls.length, 0, String(ua));
    assert.equal(origin.seen.length, 3, String(ua));
  }
});

test("T10: a rejecting data source passes through to the origin", async () => {
  const data = fakeData({
    article: () => Promise.reject(new Error("canister down")),
    writer: () => { throw new Error("sync throw"); },
    publication: () => Promise.reject(new Error("x")),
  });
  const sent = new Response("the app", { status: 200 });
  const { handle, origin } = handlerWith({ data, origin: fakeOrigin(() => sent) });
  for (const path of [ARTICLE_PATH, "/isaiahb", "/publication/x"]) {
    assert.equal(await handle(req(path)), sent, path);
  }
  assert.equal(origin.seen.length, 3);
  assert.equal(new URL(origin.seen[0].url).pathname, ARTICLE_PATH);
});

test("T10: a data source slower than timeoutMs passes through", async () => {
  const data = fakeData({ article: () => new Promise(() => {}) });
  const sent = new Response("the app");
  const { handle } = handlerWith({ data, origin: fakeOrigin(() => sent), timeoutMs: 30 });
  const t0 = performance.now();
  assert.equal(await handle(req(ARTICLE_PATH)), sent);
  assert.ok(performance.now() - t0 < 1000);
});
