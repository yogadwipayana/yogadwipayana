/**
 * Content Security Policy, built per request by `src/proxy.ts`.
 *
 * It ships as `Content-Security-Policy-Report-Only` first: violations are
 * POSTed to `CSP_REPORT_PATH` and nothing is blocked. Once the reports are
 * clean, switch `CSP_HEADER` to `Content-Security-Policy` to enforce it,
 * then add `require-trusted-types-for 'script'` in report-only the same way.
 * `frame-ancestors` only takes effect once enforced; until then
 * `X-Frame-Options: DENY` (next.config.ts) covers clickjacking.
 */

export const CSP_HEADER = "Content-Security-Policy-Report-Only";
export const CSP_REPORT_PATH = "/api/csp-report";
/** Endpoint name in `Reporting-Endpoints`; `default` also gets deprecation reports. */
export const CSP_REPORT_GROUP = "default";

/** 128 random bits, base64: fresh for every response that carries the policy. */
export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export function buildCsp(nonce: string, { dev = false } = {}): string {
  const scriptSrc = [
    `'nonce-${nonce}'`,
    // Scripts loaded by a nonced script (chunks, GA, PostHog extensions) are
    // trusted too, so no third-party origin allowlist is needed.
    "'strict-dynamic'",
    "'report-sample'",
    // Graphviz renders through WebAssembly.
    "'wasm-unsafe-eval'",
    // React reconstructs server error stacks with eval in development only.
    ...(dev ? ["'unsafe-eval'"] : []),
    // Fallbacks for browsers without 'strict-dynamic' / nonces; ignored by
    // every browser that supports the tokens above.
    "https:",
    "'unsafe-inline'",
  ];

  return [
    `script-src ${scriptSrc.join(" ")}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    `report-uri ${CSP_REPORT_PATH}`,
    `report-to ${CSP_REPORT_GROUP}`,
  ].join("; ");
}
