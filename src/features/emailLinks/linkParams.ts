// Reads one query parameter from the RAW query string (NIC-1153). URLSearchParams
// would turn a raw "+" in an email address into a space, so split by hand and
// decode with decodeURIComponent only. First occurrence wins; a missing or empty
// value, or malformed percent-encoding, gives null.
export function readLinkParam(search: string, name: string): string | null {
  const query = search.startsWith("?") ? search.slice(1) : search;
  for (const pair of query.split("&")) {
    const eq = pair.indexOf("=");
    const rawKey = eq === -1 ? pair : pair.slice(0, eq);
    let key: string;
    try {
      key = decodeURIComponent(rawKey);
    } catch {
      continue;
    }
    if (key !== name) continue;
    if (eq === -1) return null;
    try {
      const value = decodeURIComponent(pair.slice(eq + 1));
      return value === "" ? null : value;
    } catch {
      return null;
    }
  }
  return null;
}
