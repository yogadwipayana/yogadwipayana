// Response contract of POST /api/console, shared by the route and the /console
// client. Two key kinds live in the AI Router database:
//   - "temp":  limited by a dollar budget (tempApiKeys)
//   - "model": locked to an allow list of models and limited by total tokens
//              (modelApiKeys) — every input token, cache included, plus output.

export type ConsoleKeyStatus =
  | "active"
  | "unused"
  | "expired"
  | "depleted"
  | "disabled";

type ConsoleKeyBase = {
  name: string | null;
  maskedKey: string;
  note: string | null;
  status: ConsoleKeyStatus;
  requestCount: number;
  durationSeconds: number;
  createdAt: string;
  firstUsedAt: string | null;
  expiresAt: string | null;
};

export type ConsoleTempKey = ConsoleKeyBase & {
  kind: "temp";
  budgetUsd: number;
  spentUsd: number;
  remainingUsd: number;
};

export type ConsoleModelKey = ConsoleKeyBase & {
  kind: "model";
  tokenLimit: number;
  tokensUsed: number;
  remainingTokens: number;
  allowModels: string[];
};

export type ConsoleKey = ConsoleTempKey | ConsoleModelKey;

export type ConsoleData = {
  key: ConsoleKey;
  totals: {
    requests: number;
    promptTokens: number;
    completionTokens: number;
    /** Tokens charged against the limit (model keys); input + output otherwise. */
    totalTokens: number;
    cost: number;
  };
  /** Top models — by spend for temp keys, by tokens for model keys. */
  models: {
    model: string;
    requests: number;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    cost: number;
  }[];
  logs: {
    id: number;
    timestamp: string;
    provider: string | null;
    model: string | null;
    endpoint: string | null;
    promptTokens: number;
    completionTokens: number;
    cachedTokens: number;
    totalTokens: number;
    cost: number;
    status: string | null;
  }[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};
