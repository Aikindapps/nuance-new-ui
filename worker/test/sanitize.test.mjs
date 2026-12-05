import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeArticleHtml as clean } from "./helpers.mjs";

const RN = 'rel="nofollow noopener"';

test("T12: scripts, handlers, bad links, frames, svg, styles and comments are neutralised", () => {
  const cases = [
    ["<p>a</p><script>alert(1)</script><p>b</p>", "<p>a</p><p>b</p>"],
    ["<SCRIPT>alert(1)</SCRIPT >ok", "ok"],
    ["<script>if (a<b) {}</script>after", "after"],
    ["x<script>never closed", "x"],
    ['<img src=x onerror=alert(1)>', ""],
    ['<img src="http://a.test/i.png" onerror="alert(1)">', ""],
    ['<img src="https://a.test/i.png" onerror="alert(1)" alt="A &quot;pic&quot;">', '<img src="https://a.test/i.png" alt="A &quot;pic&quot;">'],
    ['<img src="javascript:alert(1)">', ""],
    ['<img src="data:image/png;base64,AAAA">', ""],
    ['<a href="javascript:alert(1)">x</a>', `<a ${RN}>x</a>`],
    ['<a href="JaVaScRiPt:alert(1)">x</a>', `<a ${RN}>x</a>`],
    ['<a href="jav&#x61;script:alert(1)">x</a>', `<a ${RN}>x</a>`],
    ['<a href="&#106;avascript:alert(1)">x</a>', `<a ${RN}>x</a>`],
    ['<a href="//evil.example">x</a>', `<a ${RN}>x</a>`],
    ['<a href="/\\evil.example">x</a>', `<a ${RN}>x</a>`],
    ['<a href="/&#9;/evil.example">x</a>', `<a ${RN}>x</a>`],
    ['<a href="data:text/html,x">x</a>', `<a ${RN}>x</a>`],
    ['<a href="https://ok.test/a?x=1&amp;y=2" target="_blank" onclick="x()">x</a>', `<a href="https://ok.test/a?x=1&amp;y=2" ${RN}>x</a>`],
    ['<a href="http://ok.test">x</a>', `<a href="http://ok.test" ${RN}>x</a>`],
    ['<a href="mailto:a@b.test">x</a>', `<a href="mailto:a@b.test" ${RN}>x</a>`],
    ['<a href="/alice/1-b/slug">x</a>', `<a href="/alice/1-b/slug" ${RN}>x</a>`],
    ["<p>a</p><iframe src=\"https://e.test\">fallback</iframe><p>b</p>", "<p>a</p><p>b</p>"],
    ["a<svg><script>alert(1)</script><circle/></svg>b", "ab"],
    ["a<svg><svg></svg><g>inner</g></svg>b", "ab"],
    ["a<style>p{color:red}</style>b", "ab"],
    ["a<!-- <b>hidden</b> -->b", "ab"],
    ["a<!-- never closed", "a"],
    ["<!doctype html>x", "x"],
    ["<p>one<strong>two", "<p>one<strong>two</strong></p>"],
    ["<ul><li>a<li>b</ul>", "<ul><li>a<li>b</li></li></ul>"],
    ["a < b", "a &lt; b"],
    ["1<2 and 3 > 2", "1&lt;2 and 3 > 2"],
    ["Tom & Jerry &amp; co &#169; &bogus", "Tom &amp; Jerry &amp; co &#169; &amp;bogus"],
    ['<p class="x" id="y" style="color:red">t</p>', "<p>t</p>"],
    ['<a href="https://x.test/?q=&quot;&gt;&lt;b">q</a>', `<a href="https://x.test/?q=&quot;&gt;&lt;b" ${RN}>q</a>`],
    ["<a href='https://x.test/\"onmouseover=\"x'>q</a>", `<a href="https://x.test/&quot;onmouseover=&quot;x" ${RN}>q</a>`],
    ["<custom-tag>kept <b>text</b></custom-tag>", "kept <b>text</b>"],
    ["<form action=/x><input name=a>typed<button>go</button></form>after", "after"],
    ["a<textarea><b>x</textarea>b<template><p>t</p></template>c", "abc"],
    ["<object data=x><param>y</object>z", "z"],
    ["<noscript><img src=x></noscript>k", "k"],
    ["<meta charset=x><link rel=stylesheet href=x><base href=//e>t", "t"],
    ["<head><title>T</title></head>body", "body"],
    ["a</p>b</b>c", "abc"],
    ["<p>x</p></p><b>y</b>", "<p>x</p><b>y</b>"],
    ["line<br/>two<hr>", "line<br>two<hr>"],
    ["<math><mi>x</mi></math>m", "m"],
    ["<p>\u00fcnicode \u2603</p>", "<p>\u00fcnicode \u2603</p>"],
    ["<table><thead><tr><th>h</th></tr></thead><tbody><tr><td>c</td></tr></tbody></table>", "<table><thead><tr><th>h</th></tr></thead><tbody><tr><td>c</td></tr></tbody></table>"],
    ["<figure><img src=\"https://a.test/x.png\"><figcaption>cap</figcaption></figure>", '<figure><img src="https://a.test/x.png"><figcaption>cap</figcaption></figure>'],
    ["<p", ""],
    ["<a href=\"https://x.test", ""],
    ["", ""],
  ];
  for (const [input, want] of cases) assert.equal(clean(input), want, input);
});

test("T12: output only ever contains allowed elements and attributes", () => {
  const nasty = [
    '<img src=x onerror=1><a href="javascript:1" onclick=2>t</a><svg onload=3><p onmouseover=4>x</p></svg>',
    "<<script>script>alert(1)<</script>/script>",
    '<a href="https://ok.test" href="javascript:1">dup</a>',
    "<p/onclick=alert(1)>x</p>",
    "<b <script>alert(1)</script>>x</b>",
  ];
  const allowed = /^(p|br|hr|h[1-6]|strong|b|em|i|u|s|blockquote|pre|code|ul|ol|li|a|img|figure|figcaption|table|thead|tbody|tr|th|td)$/;
  for (const input of nasty) {
    const out = clean(input);
    for (const m of out.matchAll(/<\/?([a-zA-Z][^\s>]*)([^>]*)>/g)) {
      assert.match(m[1], allowed, out);
      assert.ok(!/on\w+=/i.test(m[2]), out);
    }
    assert.ok(!/<script/i.test(out), out);
    assert.ok(!/javascript:/i.test(out), out);
  }
});

test("T12: linear time on hostile input", () => {
  const big = 400_000;
  const inputs = [
    "<".repeat(big),
    "<a ".repeat(big / 3),
    "<p>".repeat(big / 3),
    "</p>".repeat(big / 4),
    "<b>".repeat(big / 3) + "</p>".repeat(big / 4),
    '<a href="'.repeat(big / 9),
    "<!--".repeat(big / 4),
    "<script>".repeat(big / 8),
    "&".repeat(big),
    "<svg>".repeat(big / 5),
    "<img src=\"https://a.test/\"".repeat(big / 25),
  ];
  const t0 = performance.now();
  for (const input of inputs) clean(input);
  assert.ok(performance.now() - t0 < 2000, "took " + (performance.now() - t0) + " ms");
});
