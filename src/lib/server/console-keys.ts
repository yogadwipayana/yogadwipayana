// Read-only usage lookups behind POST /api/console. A key is looked up as a
// temp key (dollar budget) first, then as a model key (model allow list +
// total-token limit). Both tables are owned by 9router; aiDb refuses writes.

import { aiDb } from "@/lib/db/ai";
import type { ConsoleData, ConsoleKeyStatus } from "@/lib/console-types";

export const CONSOLE_PAGE_SIZE = 10;

type Lifecycle = {
  isActive: number | null;
  firstUsedAt: string | null;
  expiresAt: string | null;
};

// Same precedence as 9router's own gate: disabled, expired, exhausted.
function resolveStatus(row: Lifecycle, depleted: boolean): ConsoleKeyStatus {
  if (row.isActive !== 1) return "disabled";
  if (row.expiresAt && Date.now() >= new Date(row.expiresAt).getTime()) {
    return "expired";
  }
  if (depleted) return "depleted";
  if (!row.firstUsedAt) return "unused";
  return "active";
}

function maskKey(raw: string): string {
  return `${raw.slice(0, 5)}...${raw.slice(-4)}`;
}

/** BIGINT columns arrive as bigint; 9router caps them far below 2^53. */
function toNumber(value: bigint | number | null | undefined): number {
  return value == null ? 0 : Number(value);
}

/** Extract cached-token count from the raw `tokens` JSON column, if present. */
function parseCachedTokens(raw: string | null): number {
  if (!raw) return 0;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && "cached_tokens" in parsed) {
      const n = (parsed as { cached_tokens?: unknown }).cached_tokens;
      return typeof n === "number" ? n : 0;
    }
  } catch {
    // Malformed JSON — treat as no cache info.
  }
  return 0;
}

/** The allow list is a JSON array column; anything malformed shows as empty. */
function parseAllowModels(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m): m is string => typeof m === "string" && m.trim().length > 0,
    );
  } catch {
    return [];
  }
}

function paginate(page: number, total: number): ConsoleData["pagination"] {
  return {
    page,
    pageSize: CONSOLE_PAGE_SIZE,
    total,
    totalPages: Math.max(1, Math.ceil(total / CONSOLE_PAGE_SIZE)),
  };
}

export async function loadTempKeyUsage(
  key: string,
  page: number,
): Promise<ConsoleData | null> {
  const keyRow = await aiDb.tempApiKeys.findUnique({ where: { key } });
  if (!keyRow) return null;

  const where = { tempKeyId: keyRow.id };
  const [totals, total, models, logs] = await Promise.all([
    aiDb.tempUsageHistory.aggregate({
      _sum: { promptTokens: true, completionTokens: true, cost: true },
      where,
    }),
    aiDb.tempUsageHistory.count({ where }),
    aiDb.tempUsageHistory.groupBy({
      by: ["model"],
      where,
      _count: { _all: true },
      _sum: { promptTokens: true, completionTokens: true, cost: true },
      orderBy: { _sum: { cost: "desc" } },
      take: 5,
    }),
    aiDb.tempUsageHistory.findMany({
      where,
      orderBy: { id: "desc" },
      take: CONSOLE_PAGE_SIZE,
      skip: (page - 1) * CONSOLE_PAGE_SIZE,
    }),
  ]);

  const promptTokens = totals._sum.promptTokens ?? 0;
  const completionTokens = totals._sum.completionTokens ?? 0;

  return {
    key: {
      kind: "temp",
      name: keyRow.name,
      maskedKey: maskKey(keyRow.key),
      note: keyRow.note,
      status: resolveStatus(keyRow, keyRow.spentUsd >= keyRow.budgetUsd),
      budgetUsd: keyRow.budgetUsd,
      spentUsd: keyRow.spentUsd,
      remainingUsd: Math.max(0, keyRow.budgetUsd - keyRow.spentUsd),
      requestCount: keyRow.requestCount,
      durationSeconds: keyRow.durationSeconds,
      createdAt: keyRow.createdAt,
      firstUsedAt: keyRow.firstUsedAt,
      expiresAt: keyRow.expiresAt,
    },
    totals: {
      requests: total,
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
      cost: totals._sum.cost ?? 0,
    },
    models: models.map((m) => {
      const inTok = m._sum.promptTokens ?? 0;
      const outTok = m._sum.completionTokens ?? 0;
      return {
        model: m.model ?? "unknown",
        requests: m._count._all,
        promptTokens: inTok,
        completionTokens: outTok,
        totalTokens: inTok + outTok,
        cost: m._sum.cost ?? 0,
      };
    }),
    logs: logs.map((log) => ({
      id: log.id,
      timestamp: log.timestamp,
      provider: log.provider,
      model: log.model,
      endpoint: log.endpoint,
      promptTokens: log.promptTokens ?? 0,
      completionTokens: log.completionTokens ?? 0,
      cachedTokens: parseCachedTokens(log.tokens),
      totalTokens: (log.promptTokens ?? 0) + (log.completionTokens ?? 0),
      cost: log.cost ?? 0,
      status: log.status,
    })),
    pagination: paginate(page, total),
  };
}

export async function loadModelKeyUsage(
  key: string,
  page: number,
): Promise<ConsoleData | null> {
  const keyRow = await aiDb.modelApiKeys.findUnique({ where: { key } });
  if (!keyRow) return null;

  const tokenLimit = toNumber(keyRow.tokenLimit);
  const tokensUsed = toNumber(keyRow.tokensUsed);

  const where = { modelKeyId: keyRow.id };
  const [totals, total, models, logs] = await Promise.all([
    aiDb.modelKeyUsageHistory.aggregate({
      _sum: { promptTokens: true, completionTokens: true, totalTokens: true, cost: true },
      where,
    }),
    aiDb.modelKeyUsageHistory.count({ where }),
    aiDb.modelKeyUsageHistory.groupBy({
      by: ["model"],
      where,
      _count: { _all: true },
      _sum: { promptTokens: true, completionTokens: true, totalTokens: true, cost: true },
      orderBy: { _sum: { totalTokens: "desc" } },
      take: 5,
    }),
    aiDb.modelKeyUsageHistory.findMany({
      where,
      orderBy: { id: "desc" },
      take: CONSOLE_PAGE_SIZE,
      skip: (page - 1) * CONSOLE_PAGE_SIZE,
    }),
  ]);

  return {
    key: {
      kind: "model",
      name: keyRow.name,
      maskedKey: maskKey(keyRow.key),
      note: keyRow.note,
      status: resolveStatus(keyRow, tokensUsed >= tokenLimit),
      tokenLimit,
      tokensUsed,
      remainingTokens: Math.max(0, tokenLimit - tokensUsed),
      allowModels: parseAllowModels(keyRow.allowModels),
      requestCount: keyRow.requestCount,
      durationSeconds: keyRow.durationSeconds,
      createdAt: keyRow.createdAt,
      firstUsedAt: keyRow.firstUsedAt,
      expiresAt: keyRow.expiresAt,
    },
    totals: {
      requests: total,
      promptTokens: totals._sum.promptTokens ?? 0,
      completionTokens: totals._sum.completionTokens ?? 0,
      totalTokens: toNumber(totals._sum.totalTokens),
      cost: totals._sum.cost ?? 0,
    },
    models: models.map((m) => ({
      model: m.model ?? "unknown",
      requests: m._count._all,
      promptTokens: m._sum.promptTokens ?? 0,
      completionTokens: m._sum.completionTokens ?? 0,
      totalTokens: toNumber(m._sum.totalTokens),
      cost: m._sum.cost ?? 0,
    })),
    logs: logs.map((log) => ({
      id: log.id,
      timestamp: log.timestamp,
      provider: log.provider,
      model: log.model,
      endpoint: log.endpoint,
      promptTokens: log.promptTokens ?? 0,
      completionTokens: log.completionTokens ?? 0,
      cachedTokens: parseCachedTokens(log.tokens),
      totalTokens: toNumber(log.totalTokens),
      cost: log.cost ?? 0,
      status: log.status,
    })),
    pagination: paginate(page, total),
  };
}
