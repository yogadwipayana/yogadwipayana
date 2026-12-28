import { NextResponse, type NextRequest } from "next/server";

import { parseViolationReports } from "@/lib/server/csp-report";
import { getClientIp, rateLimit } from "@/lib/server/rate-limit";

// Browsers send violation reports here (see src/lib/csp.ts). It is public and
// unauthenticated by nature, so it only logs a scrubbed summary, caps body
// size, and throttles per IP.
const MAX_BODY_BYTES = 64 * 1024;

export async function POST(request: NextRequest) {
  const limit = rateLimit({
    key: "csp-report",
    identifier: getClientIp(request.headers) ?? "unknown",
    limit: 60,
    windowSeconds: 60,
  });
  if (!limit.ok) {
    return new NextResponse(null, {
      status: 429,
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return new NextResponse(null, { status: 413 });

  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return new NextResponse(null, { status: 413 });

  const contentType = request.headers.get("content-type") ?? "";
  for (const report of parseViolationReports(contentType, body)) {
    console.warn("[csp-report]", JSON.stringify(report));
  }

  return new NextResponse(null, { status: 204 });
}
