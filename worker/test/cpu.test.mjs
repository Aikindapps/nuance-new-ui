import test from "node:test";
import assert from "node:assert/strict";
import { articleView, pages, profileView } from "./helpers.mjs";

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

function time(fn) {
  for (let i = 0; i < 10; i++) fn(); // warm up
  const runs = [];
  for (let i = 0; i < 50; i++) {
    const t0 = performance.now();
    fn();
    runs.push(performance.now() - t0);
  }
  return median(runs);
}

test("B11: building the largest copies takes well under 10 ms (median of 50)", () => {
  const para = '<p>Some <strong>bold</strong> and <em>italic</em> text with a <a href="https://example.com/x?y=1&amp;z=2">link</a> &amp; more words to fill the line.</p>\n';
  let body = "";
  while (body.length < 35_000) body += para;
  const article = articleView({ post: { content: body } });
  const a = time(() => pages.renderArticle(article));
  const writer = profileView(50);
  const w = time(() => pages.renderWriter(writer));
  console.log(`CPU median over 50 runs: article (${body.length} B body) ${a.toFixed(2)} ms, writer (50 articles) ${w.toFixed(2)} ms`);
  assert.ok(a < 5, "article " + a);
  assert.ok(w < 5, "writer " + w);
});
