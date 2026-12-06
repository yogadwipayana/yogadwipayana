import { ApiError, fail, ok } from "@/lib/server/api-response";
import { loadModelKeyUsage, loadTempKeyUsage } from "@/lib/server/console-keys";
import {
  checkRateLimit,
  getClientIp,
  ratelimits,
} from "@/lib/server/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await checkRateLimit(
      ratelimits.console,
      getClientIp(request.headers) ?? "unknown",
      "console",
    );

    const body: unknown = await request.json().catch(() => null);
    const key =
      body && typeof body === "object" && "key" in body && typeof body.key === "string"
        ? body.key.trim()
        : "";
    const rawPage =
      body && typeof body === "object" && "page" in body ? body.page : 1;
    const page =
      typeof rawPage === "number" && Number.isInteger(rawPage) && rawPage > 0
        ? rawPage
        : 1;

    if (!key) {
      throw new ApiError(400, "MISSING_KEY", "API key is required");
    }

    // Temp keys (dollar budget) first, then model keys (model allow list +
    // total-token limit). Same answer for "unknown" either way, so the
    // response never reveals which table was consulted.
    const data =
      (await loadTempKeyUsage(key, page)) ?? (await loadModelKeyUsage(key, page));
    if (!data) {
      throw new ApiError(401, "INVALID_KEY", "Invalid API key");
    }

    return ok(data);
  } catch (err) {
    return fail(err);
  }
}
