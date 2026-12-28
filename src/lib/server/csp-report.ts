/**
 * Normalizes browser violation reports into one small, log-safe shape.
 *
 * Two wire formats arrive at /api/csp-report:
 * - `application/reports+json` (Reporting API, `report-to`): an array of
 *   `{ type, url, body }`, also carrying deprecation/intervention reports.
 * - `application/csp-report` (legacy `report-uri`): `{ "csp-report": {...} }`.
 *
 * URLs keep only origin + path: query strings and fragments can hold tokens
 * or personal data and are never logged.
 */

export type ViolationReport = {
  type: string;
  directive?: string;
  blocked?: string;
  document?: string;
  sample?: string;
  disposition?: string;
};

const MAX_REPORTS = 20;
const MAX_FIELD = 200;

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0
    ? value.slice(0, MAX_FIELD)
    : undefined;
}

/** Origin + path of a URL; keywords such as `inline` or `eval` pass through. */
function scrubUrl(value: unknown): string | undefined {
  const raw = text(value);
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    return url.origin === "null" ? url.protocol : `${url.origin}${url.pathname}`;
  } catch {
    return raw.split(/[?#]/, 1)[0];
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fromReportingApi(entry: unknown): ViolationReport | null {
  if (!isRecord(entry) || !isRecord(entry.body)) return null;
  const body = entry.body;
  return {
    type: text(entry.type) ?? "unknown",
    directive: text(body.effectiveDirective),
    blocked: scrubUrl(body.blockedURL),
    document: scrubUrl(body.documentURL ?? entry.url),
    sample: text(body.sample) ?? text(body.message),
    disposition: text(body.disposition),
  };
}

function fromLegacy(entry: unknown): ViolationReport | null {
  if (!isRecord(entry)) return null;
  return {
    type: "csp-violation",
    directive: text(entry["effective-directive"] ?? entry["violated-directive"]),
    blocked: scrubUrl(entry["blocked-uri"]),
    document: scrubUrl(entry["document-uri"]),
    sample: text(entry["script-sample"]),
    disposition: text(entry.disposition),
  };
}

/** Parsed reports, or `[]` for anything malformed. Never throws. */
export function parseViolationReports(contentType: string, rawBody: string): ViolationReport[] {
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return [];
  }

  const reports = contentType.includes("application/csp-report") && isRecord(payload)
    ? [fromLegacy(payload["csp-report"])]
    : Array.isArray(payload)
      ? payload.slice(0, MAX_REPORTS).map(fromReportingApi)
      : [];

  return reports.filter((r): r is ViolationReport => r !== null);
}
