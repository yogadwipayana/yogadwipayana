"use client";

import { useState } from "react";
import { Check, Copy, Search, Terminal } from "lucide-react";

import { DiscountBadge, RegularPrice } from "@/components/ui/PriceCut";
import { ProviderIcon } from "@/components/ui/ProviderIcons";
import { copyToClipboard } from "@/lib/utils";

import { AI_MODELS } from "../../data";

/* -------------------------------------------------------------------------- */
/*  Provider badge colors                                                      */
/* -------------------------------------------------------------------------- */

const PROVIDER_COLORS: Record<string, string> = {
  Anthropic: "bg-[#d4a574]/10 text-[#d4a574]",
  OpenAI:    "bg-[#3ecf8e]/10 text-[#3ecf8e]",
  "Moonshot AI": "bg-[#1783FF]/10 text-[#5da8ff]",
  "Z.ai":    "bg-sky-500/10 text-sky-300",
  DeepSeek:  "bg-[#4D6BFE]/10 text-[#8399ff]",
  MiniMax:   "bg-[#FE603C]/10 text-[#ff8b70]",
  Qwen:      "bg-[#6F69F7]/10 text-[#9d99ff]",
  Xiaomi:    "bg-[#FF6900]/10 text-[#ff9a52]",
  Meta:     "bg-blue-500/10 text-blue-300",
  Mistral:   "bg-orange-500/10 text-orange-300",
  Google:    "bg-yellow-500/10 text-yellow-300",
  Voyage:    "bg-purple-500/10 text-purple-300",
};

function providerColor(provider: string) {
  return PROVIDER_COLORS[provider] ?? "bg-white/[0.06] text-white/50";
}

// Logo tiles matching the chat model picker so both surfaces read the same.
const PROVIDER_TILES: Record<string, string> = {
  OpenAI: "border-white/[0.1] bg-white/[0.05] text-white/90",
  Anthropic: "border-[#d97757]/25 bg-[#d97757]/[0.08] text-[#d97757]",
  "Moonshot AI": "border-[#1783FF]/25 bg-[#1783FF]/[0.08] text-[#5da8ff]",
  "Z.ai": "border-sky-400/25 bg-sky-400/[0.08] text-sky-300",
  DeepSeek: "border-[#4D6BFE]/25 bg-[#4D6BFE]/[0.08] text-[#8399ff]",
  MiniMax: "border-[#FE603C]/25 bg-[#FE603C]/[0.08] text-[#ff8b70]",
  Qwen: "border-[#6F69F7]/25 bg-[#6F69F7]/[0.08] text-[#9d99ff]",
  Xiaomi: "border-[#FF6900]/25 bg-[#FF6900]/[0.08] text-[#ff9a52]",
};

function providerTile(provider: string) {
  return PROVIDER_TILES[provider] ?? "border-white/[0.08] bg-white/[0.03] text-white/40";
}

/* -------------------------------------------------------------------------- */
/*  cURL example                                                               */
/* -------------------------------------------------------------------------- */

const BASE_URL = "https://ai.yogathedev.com/v1";

type CodeToken = { text: string; className?: string };

// Tokenized so the highlighted render and the copied text never drift apart.
const CURL_LINES: CodeToken[][] = [
  [
    { text: "curl", className: "text-[#3ecf8e]" },
    { text: ` ${BASE_URL}/chat/completions `, className: "text-white/85" },
    { text: "\\", className: "text-white/25" },
  ],
  [
    { text: "  -H ", className: "text-white/45" },
    { text: '"Authorization: Bearer ', className: "text-[#d4a574]" },
    { text: "YOUR_KEY", className: "font-medium text-white" },
    { text: '" ', className: "text-[#d4a574]" },
    { text: "\\", className: "text-white/25" },
  ],
  [
    { text: "  -H ", className: "text-white/45" },
    { text: '"Content-Type: application/json" ', className: "text-[#d4a574]" },
    { text: "\\", className: "text-white/25" },
  ],
  [
    { text: "  -d ", className: "text-white/45" },
    { text: "'{", className: "text-white/60" },
  ],
  [
    { text: '    "model"', className: "text-white/60" },
    { text: ": ", className: "text-white/40" },
    { text: '"claude-sonnet-5"', className: "text-[#d4a574]" },
    { text: ",", className: "text-white/40" },
  ],
  [
    { text: '    "messages"', className: "text-white/60" },
    { text: ": [{ ", className: "text-white/40" },
    { text: '"role"', className: "text-white/60" },
    { text: ": ", className: "text-white/40" },
    { text: '"user"', className: "text-[#d4a574]" },
    { text: ", ", className: "text-white/40" },
    { text: '"content"', className: "text-white/60" },
    { text: ": ", className: "text-white/40" },
    { text: '"Hi"', className: "text-[#d4a574]" },
    { text: " }]", className: "text-white/40" },
  ],
  [{ text: "  }'", className: "text-white/60" }],
];

const CURL_TEXT = CURL_LINES.map((line) => line.map((t) => t.text).join("")).join("\n");

/* -------------------------------------------------------------------------- */
/*  Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AiModelsPage() {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(text: string, key: string) {
    if (!(await copyToClipboard(text))) return;
    setCopied(key);
    setTimeout(() => setCopied((prev) => (prev === key ? null : prev)), 1500);
  }

  const filtered = AI_MODELS.filter(
    (m) =>
      query === "" ||
      m.name.toLowerCase().includes(query.toLowerCase()) ||
      m.provider.toLowerCase().includes(query.toLowerCase()) ||
      m.modelId.toLowerCase().includes(query.toLowerCase()),
  );

  /* Group by provider. groupBy only creates keys that have models, so no
     bucket is ever undefined. */
  const grouped = Object.groupBy(filtered, (m) => m.provider) as Record<
    string,
    typeof AI_MODELS
  >;

  return (
    <div className="pb-12 text-white">
      <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {/* Title + search */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-medium text-white">Available Models</h2>
            <p className="mt-1 text-[13px] text-white/40">
              All models accessible through the AI router — pricing per 1M tokens.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-md border border-white/[0.08] bg-[#171717] px-3 py-2 focus-within:border-[#3ecf8e]/40">
            <Search className="h-3.5 w-3.5 shrink-0 text-white/30" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter models…"
              className="w-40 bg-transparent text-[16px] sm:text-[13px] text-white placeholder:text-white/25 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Stats bar */}
        <div className="flex flex-wrap gap-4 rounded-lg border border-white/[0.06] bg-[#171717] px-5 py-3 text-[12px]">
          <span className="text-white/50"><span className="font-medium text-white">{AI_MODELS.length}</span> models</span>
          <span className="text-white/20">·</span>
          <span className="text-white/50"><span className="font-medium text-white">{Object.keys(grouped).length}</span> providers</span>
          <span className="text-white/20">·</span>
          <span className="text-white/50">OpenAI-compatible API</span>
        </div>

        {/* Desktop table */}
        <div className="hidden overflow-hidden rounded-lg border border-white/[0.08] md:block">
          <table className="w-full text-[12px]">
            <caption className="sr-only">Available models and prices, USD per million tokens</caption>
            <thead>
              <tr className="border-b border-white/[0.06] bg-[#171717]">
                {["Model", "Provider", "Context", "Input / 1M", "Output / 1M", "Model ID"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-medium uppercase tracking-[0.1em] text-white/25">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((model) => (
                <tr key={model.slug} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${providerTile(model.provider)}`}
                      >
                        <ProviderIcon provider={model.provider} className="h-3.5 w-3.5" />
                      </span>
                      <span className="font-medium text-white">{model.name}</span>
                      {model.promo && <DiscountBadge percent={model.promo.percent} />}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] ${providerColor(model.provider)}`}>
                      {model.provider}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-white/60">{model.contextWindow}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[#3ecf8e]">
                    {model.promo && <><RegularPrice>{model.promo.regularInput}</RegularPrice>{" "}</>}
                    {model.inputPrice}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[#3ecf8e]">
                    {model.promo && <><RegularPrice>{model.promo.regularOutput}</RegularPrice>{" "}</>}
                    {model.outputPrice}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => copy(model.modelId, `model:${model.slug}`)}
                      className="inline-flex items-center gap-1.5 font-mono text-[11px] text-white/35 transition-colors hover:text-white/70"
                      aria-label={`Copy model ID ${model.modelId}`}
                    >
                      {model.modelId}
                      {copied === `model:${model.slug}` ? (
                        <Check className="h-3 w-3 text-[#3ecf8e]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile cards grouped by provider */}
        <div className="space-y-5 md:hidden">
          {Object.entries(grouped).map(([provider, models]) => (
            <div key={provider}>
              <div className="mb-2 flex items-center gap-2">
                <ProviderIcon provider={provider} className="h-3.5 w-3.5 text-white/70" />
                <span className={`rounded-full px-2 py-0.5 text-[10px] ${providerColor(provider)}`}>{provider}</span>
              </div>
              <div className="space-y-2">
                {models.map((model) => (
                  <div key={model.slug} className="rounded-lg border border-white/[0.08] bg-[#171717] p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${providerTile(model.provider)}`}
                        >
                          <ProviderIcon provider={model.provider} className="h-3.5 w-3.5" />
                        </span>
                        <p className="truncate font-medium text-white">{model.name}</p>
                        {model.promo && <DiscountBadge percent={model.promo.percent} />}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-[12px] text-[#3ecf8e]">
                          {model.promo && <><RegularPrice>{model.promo.regularInput}</RegularPrice>{" "}</>}
                          {model.inputPrice}
                        </p>
                        <p className="font-mono text-[11px] text-white/40">in / 1M</p>
                      </div>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                      <div><dt className="text-white/30">Context</dt><dd className="mt-0.5 font-mono text-white/70">{model.contextWindow}</dd></div>
                      <div><dt className="text-white/30">Output / 1M</dt><dd className="mt-0.5 font-mono text-[#3ecf8e]">{model.promo && <><RegularPrice>{model.promo.regularOutput}</RegularPrice>{" "}</>}{model.outputPrice}</dd></div>
                      <div className="col-span-2">
                        <dt className="text-white/30">Model ID</dt>
                        <dd className="mt-0.5">
                          <button
                            type="button"
                            onClick={() => copy(model.modelId, `model:${model.slug}`)}
                            className="inline-flex max-w-full items-center gap-1.5 font-mono text-[11px] text-white/35 transition-colors hover:text-white/70"
                            aria-label={`Copy model ID ${model.modelId}`}
                          >
                            <span className="truncate">{model.modelId}</span>
                            {copied === `model:${model.slug}` ? (
                              <Check className="h-3 w-3 shrink-0 text-[#3ecf8e]" />
                            ) : (
                              <Copy className="h-3 w-3 shrink-0" />
                            )}
                          </button>
                        </dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="rounded-lg border border-white/[0.06] py-14 text-center text-[13px] text-white/30">
            No models match &ldquo;{query}&rdquo;
          </div>
        )}

        {/* API connection info */}
        <div className="rounded-lg border border-white/[0.08] bg-[#171717]">
          <div className="border-b border-white/[0.05] px-5 py-3.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-white/30">API Connection</p>
          </div>
          <div className="space-y-4 px-5 py-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.1em] text-white/35">Base URL</p>
              <div className="mt-1.5 flex items-center gap-2">
                <code className="flex-1 truncate rounded-md border border-white/[0.08] bg-[#1c1c1c] px-3 py-2 font-mono text-[12px] text-[#3ecf8e]">
                  {BASE_URL}
                </code>
                <button
                  type="button"
                  onClick={() => copy(BASE_URL, "url")}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/[0.08] text-white/50 transition-colors hover:bg-white/[0.04] hover:text-white"
                  aria-label="Copy base URL"
                >
                  {copied === "url" ? <Check className="h-3.5 w-3.5 text-[#3ecf8e]" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-white/40">
                OpenAI-compatible endpoint. Point any OpenAI SDK at this URL using your API key from the Keys page.
              </p>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-[0.1em] text-white/35">Quick example</p>
              <div className="mt-1.5 overflow-hidden rounded-md border border-white/[0.08] bg-[#1c1c1c]">
                <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.02] py-1.5 pl-3.5 pr-1.5">
                  <div className="flex items-center gap-2">
                    <Terminal className="h-3.5 w-3.5 text-white/30" aria-hidden />
                    <span className="text-[11px] font-medium text-white/50">Chat completions</span>
                    <span className="rounded border border-white/[0.08] px-1.5 py-px font-mono text-[9px] uppercase tracking-[0.08em] text-white/30">
                      bash
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copy(CURL_TEXT, "example")}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-white/40 transition-colors hover:bg-white/[0.06] hover:text-white"
                    aria-label="Copy example"
                  >
                    {copied === "example" ? (
                      <>
                        <Check className="h-3 w-3 text-[#3ecf8e]" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[11.5px] leading-[1.75]">
                  {CURL_LINES.map((line, i) => (
                    <span key={i}>
                      {line.map((token, j) => (
                        <span key={j} className={token.className}>
                          {token.text}
                        </span>
                      ))}
                      {i < CURL_LINES.length - 1 ? "\n" : null}
                    </span>
                  ))}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
