// Allowlist cleaner for the stored article body. Pure string work (no DOM in
// Workers) and linear time: one forward scan, no backtracking patterns, every
// indexOf resumes where the last one stopped.

const ALLOWED = new Set([
  "p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em",
  "i", "u", "s", "blockquote", "pre", "code", "ul", "ol", "li", "a", "img",
  "figure", "figcaption", "table", "thead", "tbody", "tr", "th", "td",
]);
const VOID = new Set(["br", "hr", "img"]);

// Removed together with their content. RAW ones hold text that is not markup
// (skipped to the closing tag); the others nest, so their depth is counted.
const RAW = new Set(["script", "style", "iframe", "textarea", "title"]);
const NESTED = new Set([
  "object", "embed", "noscript", "template", "svg", "math", "form",
  "select", "button", "head",
]);
// Removed alone (no content).
const EMPTY_DROPPED = new Set(["input", "link", "meta", "base"]);

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function isAlpha(c: number): boolean {
  return (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
}

function isSpace(c: number): boolean {
  return c === 32 || c === 9 || c === 10 || c === 12 || c === 13;
}

function escapeAttr(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Text: keep well-formed entities, escape a bare "&" and every "<" that did
// not start a tag. Linear: the entity check looks at most 12 characters ahead.
function escapeText(s: string): string {
  let out = "";
  let last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c === 60) {
      out += s.slice(last, i) + "&lt;";
      last = i + 1;
    } else if (c === 38) {
      let j = i + 1;
      const end = Math.min(s.length, i + 12);
      if (s.charCodeAt(j) === 35) j++;
      while (j < end && /[0-9A-Za-z]/.test(s[j])) j++;
      if (!(j > i + 1 && s.charCodeAt(j) === 59)) {
        out += s.slice(last, i) + "&amp;";
        last = i + 1;
      }
    }
  }
  return out + s.slice(last);
}

// Decodes the five common named entities and numeric ones, so the URL checks
// below look at what a browser would see. Anything else stays literal and is
// then escaped (a leftover "&Tab;" becomes text, not a tab).
function decodeAttr(v: string): string {
  if (v.indexOf("&") < 0) return v;
  return v.replace(/&(?:#[xX]([0-9a-fA-F]{1,6})|#([0-9]{1,7})|([a-z]{2,4}));/g, (m, hex, dec, name) => {
    if (name) return NAMED[name] ?? m;
    const n = hex ? parseInt(hex, 16) : parseInt(dec, 10);
    if (!(n > 0 && n <= 0x10ffff) || (n >= 0xd800 && n <= 0xdfff)) return "\uFFFD";
    return String.fromCodePoint(n);
  });
}

function hasControl(v: string): boolean {
  for (let i = 0; i < v.length; i++) {
    const c = v.charCodeAt(i);
    if (c <= 0x1f || c === 0x7f) return true;
  }
  return false;
}

function safeHref(raw: string): string | null {
  const v = decodeAttr(raw);
  if (hasControl(v) || v !== v.trim()) return null;
  const lower = v.toLowerCase();
  if (
    lower.startsWith("https://") ||
    lower.startsWith("http://") ||
    lower.startsWith("mailto:")
  ) {
    return v;
  }
  // A path, not a protocol-relative address ("//" or "/\\" reach another host).
  if (v.startsWith("/") && v[1] !== "/" && v[1] !== "\\") return v;
  return null;
}

function safeSrc(raw: string): string | null {
  const v = decodeAttr(raw);
  if (hasControl(v) || v !== v.trim()) return null;
  return v.toLowerCase().startsWith("https://") ? v : null;
}

type Tag = { name: string; closing: boolean; attrs: Map<string, string>; end: number };

// Reads a tag starting at html[i] === "<" followed by a letter or "/" + letter.
// Returns null when it is not closed before the end of input.
function readTag(html: string, i: number): Tag | null {
  const n = html.length;
  let j = i + 1;
  const closing = html.charCodeAt(j) === 47;
  if (closing) j++;
  const nameStart = j;
  while (j < n) {
    const c = html.charCodeAt(j);
    if (isSpace(c) || c === 47 || c === 62) break;
    j++;
  }
  const name = html.slice(nameStart, j).toLowerCase();
  const attrs = new Map<string, string>();
  while (j < n) {
    const c = html.charCodeAt(j);
    if (c === 62) return { name, closing, attrs, end: j + 1 };
    if (isSpace(c) || c === 47) {
      j++;
      continue;
    }
    const aStart = j;
    while (j < n) {
      const d = html.charCodeAt(j);
      if (isSpace(d) || d === 47 || d === 62 || d === 61) break;
      j++;
    }
    const aName = html.slice(aStart, j).toLowerCase();
    while (j < n && isSpace(html.charCodeAt(j))) j++;
    let value = "";
    if (html.charCodeAt(j) === 61) {
      j++;
      while (j < n && isSpace(html.charCodeAt(j))) j++;
      const q = html.charCodeAt(j);
      if (q === 34 || q === 39) {
        const close = html.indexOf(html[j], j + 1);
        if (close < 0) return null;
        value = html.slice(j + 1, close);
        j = close + 1;
      } else {
        const vStart = j;
        while (j < n && !isSpace(html.charCodeAt(j)) && html.charCodeAt(j) !== 62) j++;
        value = html.slice(vStart, j);
      }
    }
    if (aName && !attrs.has(aName)) attrs.set(aName, value);
  }
  return null;
}

export function sanitizeArticleHtml(html: string): string {
  const lower = html.toLowerCase();
  const n = html.length;
  let out = "";
  let i = 0;
  let textStart = 0;
  // Open allowed elements, plus a count per name so a stray closing tag is
  // recognised without scanning the stack.
  const stack: string[] = [];
  const open = new Map<string, number>();
  let skipName = "";
  let skipDepth = 0;

  const flushText = (to: number) => {
    if (to > textStart && !skipName) out += escapeText(html.slice(textStart, to));
  };

  while (i < n) {
    const lt = html.indexOf("<", i);
    if (lt < 0) break;
    const next = html.charCodeAt(lt + 1);

    if (skipName && RAW.has(skipName)) {
      // Raw text: only the matching closing tag ends it.
      const close = lower.indexOf("</" + skipName, lt);
      if (close < 0) {
        textStart = n;
        i = n;
        break;
      }
      const gt = html.indexOf(">", close);
      skipName = "";
      i = textStart = gt < 0 ? n : gt + 1;
      continue;
    }

    if (next === 33 || next === 63) {
      // <!-- comment -->, <!doctype>, <?...>: dropped.
      flushText(lt);
      let end: number;
      if (html.startsWith("<!--", lt)) {
        const close = html.indexOf("-->", lt + 2);
        end = close < 0 ? n : close + 3;
      } else {
        const gt = html.indexOf(">", lt);
        end = gt < 0 ? n : gt + 1;
      }
      i = textStart = end;
      continue;
    }

    const isTag =
      isAlpha(next) || (next === 47 && isAlpha(html.charCodeAt(lt + 2)));
    if (!isTag) {
      // A stray "<": text (escaped by escapeText).
      i = lt + 1;
      continue;
    }

    flushText(lt);
    const tag = readTag(html, lt);
    if (!tag) {
      // Never closed: the rest of the input is inside this tag. Drop it.
      textStart = n;
      i = n;
      break;
    }
    i = textStart = tag.end;
    const { name } = tag;

    if (skipName) {
      if (name === skipName) skipDepth += tag.closing ? -1 : 1;
      if (skipDepth <= 0) skipName = "";
      continue;
    }
    if (!tag.closing && (RAW.has(name) || NESTED.has(name))) {
      skipName = name;
      skipDepth = 1;
      continue;
    }
    if (EMPTY_DROPPED.has(name) || !ALLOWED.has(name)) continue;

    if (tag.closing) {
      if (VOID.has(name) || !open.get(name)) continue;
      let top: string | undefined;
      while ((top = stack.pop()) !== undefined) {
        open.set(top, open.get(top)! - 1);
        out += "</" + top + ">";
        if (top === name) break;
      }
      continue;
    }

    if (name === "img") {
      const src = safeSrc(tag.attrs.get("src") ?? "");
      if (src === null) continue;
      out += '<img src="' + escapeAttr(src) + '"';
      const alt = tag.attrs.get("alt");
      if (alt !== undefined) out += ' alt="' + escapeAttr(decodeAttr(alt)) + '"';
      out += ">";
    } else if (name === "a") {
      const href = tag.attrs.has("href") ? safeHref(tag.attrs.get("href")!) : null;
      out += "<a" + (href === null ? "" : ' href="' + escapeAttr(href) + '"') + ' rel="nofollow noopener">';
    } else {
      out += "<" + name + ">";
    }
    if (!VOID.has(name)) {
      stack.push(name);
      open.set(name, (open.get(name) ?? 0) + 1);
    }
  }

  flushText(n);
  // An unterminated removed element (skipName still set) outputs nothing.
  while (stack.length > 0) out += "</" + stack.pop() + ">";
  return out;
}
