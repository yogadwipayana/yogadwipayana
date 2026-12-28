const PROBE_ORIGIN = "https://same-origin.invalid";

/**
 * Turn an untrusted `next` value into a same-origin path for post-auth
 * redirects, or return `fallback`.
 *
 * The value is resolved with the URL parser against a placeholder origin and
 * accepted only if it stays on that origin. This catches every way a "path"
 * can escape to another host (`//evil.com`, `/\evil.com`, `/\t/evil.com`,
 * `https://evil.com`) without listing the tricks one by one. Only the
 * normalized path, query and hash are returned, never the raw input.
 */
export function safeRedirectPath(
  input: unknown,
  fallback = "/dashboard",
): string {
  if (typeof input !== "string" || !input.startsWith("/")) return fallback;
  // A real path never holds whitespace or commas. Duplicate `next` params get
  // joined into "/a, /a", which would only 404.
  if (/[\s,]/.test(input)) return fallback;

  let url: URL;
  try {
    url = new URL(input, PROBE_ORIGIN);
  } catch {
    return fallback;
  }
  if (url.origin !== PROBE_ORIGIN) return fallback;
  // Dot segments can collapse into a protocol-relative path
  // ("/..//evil.com" becomes "//evil.com"), which a browser would resolve
  // to another host. Check the normalized result, not just the input.
  if (url.pathname.startsWith("//")) return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}
