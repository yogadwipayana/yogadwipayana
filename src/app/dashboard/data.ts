import type { LucideIcon } from "lucide-react";
import {
  ImagePlus,
  MessageSquare,
  Server,
  Settings,
  Smartphone,
  Wallet,
  Waypoints,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/*  Tools                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Includes "settings" so the DashboardShell can host /dashboard/settings using
 * the same primary-sidebar + sub-sidebar layout. Settings is intentionally
 * absent from `TOOLS` because the primary rail renders it separately at the
 * bottom (alongside the dedicated Settings rail button).
 */
export type ToolId =
  | "vps"
  | "ai"
  | "chat"
  | "image"
  | "sms"
  | "balance"
  | "settings";

export type Tool = {
  id: ToolId;
  name: string;
  tag: string;
  icon: LucideIcon;
  createLabel: string;
  searchLabel: string;
};

export const SETTINGS_TOOL: Tool = {
  id: "settings",
  name: "Settings",
  tag: "Account",
  icon: Settings,
  createLabel: "",
  searchLabel: "",
};

export const TOOLS: readonly Tool[] = [
  {
    id: "chat",
    name: "Chat AI",
    tag: "Assistants",
    icon: MessageSquare,
    createLabel: "New conversation",
    searchLabel: "Search conversations",
  },
  {
    id: "vps",
    name: "VPS Control",
    tag: "Infrastructure",
    icon: Server,
    createLabel: "New instance",
    searchLabel: "Search instances",
  },
  {
    id: "ai",
    name: "AI Router",
    tag: "Models",
    icon: Waypoints,
    createLabel: "New route",
    searchLabel: "Search routes",
  },
  {
    id: "image",
    name: "Image Studio",
    tag: "Media",
    icon: ImagePlus,
    createLabel: "New generation",
    searchLabel: "Search images",
  },
  {
    id: "sms",
    name: "SMS OTP",
    tag: "Verification",
    icon: Smartphone,
    createLabel: "Get a number",
    searchLabel: "Search numbers",
  },
  {
    id: "balance",
    name: "Balance",
    tag: "Wallet",
    icon: Wallet,
    createLabel: "",
    searchLabel: "Search transactions",
  },
] as const;

/* -------------------------------------------------------------------------- */
/*  VPS instances — UI shape (camelCase). The canonical wire shape lives in   */
/*  src/lib/client/vps-api.ts. Use toUiInstance() in vps-mappers.ts to bridge.*/
/* -------------------------------------------------------------------------- */

export type VpsStatus = "running" | "stopped" | "rebooting";

export type VpsInstance = {
  /** Internal UUID — used by /api/vps/instances/:id routes */
  id: string;
  /** Tencent's instance id — used by SSH key bind/unbind matching */
  externalInstanceId: string;
  name: string;
  region: string;
  zone?: string;
  ipv4: string;
  status: VpsStatus;
  /** Raw provider state, useful for transitional states (STARTING, STOPPING, …) */
  providerStatus: string;
  /** True for user-added SSH targets with no cloud provider behind them. */
  isCustom: boolean;
  vcpu: number;
  memoryGb: number;
  diskGb: number;
  bandwidthMbps?: number;
  osName?: string;
  expiresAt?: string;
};

/* -------------------------------------------------------------------------- */
/*  Firewall rules                                                            */
/* -------------------------------------------------------------------------- */

export type FirewallRule = {
  /** Synthetic local id — Tencent rules don't have stable IDs */
  id: string;
  protocol: "TCP" | "UDP" | "ICMP" | "ALL";
  port: string;
  cidrBlock: string;
  action: "ACCEPT" | "DROP";
  description: string;
};

/* -------------------------------------------------------------------------- */
/*  SSH keys                                                                  */
/* -------------------------------------------------------------------------- */

export type SshKey = {
  id: string;
  name: string;
  publicKey: string;
  createdAt: string;
  boundInstances: string[];
};

/* -------------------------------------------------------------------------- */
/*  AI — Model catalog                                                        */
/* -------------------------------------------------------------------------- */

export type AiModel = {
  slug: string;
  name: string;
  provider: string;
  providerCode: string;
  contextWindow: string;
  inputPrice: string;
  outputPrice: string;
  modelId: string;
  /** Running discount; `inputPrice`/`outputPrice` already carry the cut. */
  promo?: { percent: number; regularInput: string; regularOutput: string };
};

export const AI_MODELS: AiModel[] = [
  { slug: "gpt-6-astra",      name: "GPT 6 Astra",      provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$10.00", outputPrice: "$50.00", modelId: "gpt-6-astra" },
  { slug: "gpt-6.2-astra",    name: "GPT 6.2 Astra",    provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$8.00",  outputPrice: "$40.00", modelId: "gpt-6.2-astra" },
  { slug: "gpt-6.3-astra",    name: "GPT 6.3 Astra",    provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$8.00",  outputPrice: "$40.00", modelId: "gpt-6.3-astra" },
  { slug: "gpt-5.6-sol",      name: "GPT 5.6 Sol",      provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$5.00",  outputPrice: "$30.00", modelId: "gpt-5.6-sol" },
  { slug: "gpt-5.6-terra",    name: "GPT 5.6 Terra",    provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$2.50",  outputPrice: "$15.00", modelId: "gpt-5.6-terra" },
  { slug: "gpt-6-sol",        name: "GPT 6 Sol",        provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$2.00",  outputPrice: "$10.00", modelId: "gpt-6-sol" },
  { slug: "gpt-6.1-sol",      name: "GPT 6.1 Sol",      provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$2.00",  outputPrice: "$10.00", modelId: "gpt-6.1-sol" },
  { slug: "gpt-6.2-sol",      name: "GPT 6.2 Sol",      provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$2.00",  outputPrice: "$10.00", modelId: "gpt-6.2-sol" },
  { slug: "gpt-5.6-luna",     name: "GPT 5.6 Luna",     provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$1.00",  outputPrice: "$6.00",  modelId: "gpt-5.6-luna" },
  { slug: "gpt-6.1-terra",    name: "GPT 6.1 Terra",    provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$1.00",  outputPrice: "$5.00",  modelId: "gpt-6.1-terra" },
  { slug: "gpt-6-luna",       name: "GPT 6 Luna",       provider: "OpenAI",    providerCode: "OA", contextWindow: "1,050,000", inputPrice: "$0.10",  outputPrice: "$0.50",  modelId: "gpt-6-luna" },
  { slug: "claude-fable-5",   name: "Claude Fable 5",   provider: "Anthropic", providerCode: "AN", contextWindow: "1,000,000", inputPrice: "$10.00", outputPrice: "$50.00", modelId: "claude-fable-5" },
  { slug: "claude-sonnet-5",  name: "Claude Sonnet 5",  provider: "Anthropic", providerCode: "AN", contextWindow: "1,000,000", inputPrice: "$2.00",  outputPrice: "$10.00", modelId: "claude-sonnet-5" },
  { slug: "claude-opus-5",    name: "Claude Opus 5",    provider: "Anthropic", providerCode: "AN", contextWindow: "1,000,000", inputPrice: "$2.50",  outputPrice: "$12.50", modelId: "claude-opus-5", promo: { percent: 50, regularInput: "$5.00", regularOutput: "$25.00" } },
  { slug: "kimi-k3",          name: "Kimi K3",          provider: "Moonshot AI", providerCode: "MS", contextWindow: "1,000,000", inputPrice: "$2.50",  outputPrice: "$14.00", modelId: "kimi-k3" },
  { slug: "kimi-k3.1-pro",    name: "Kimi K3.1 Pro",    provider: "Moonshot AI", providerCode: "MS", contextWindow: "1,000,000", inputPrice: "$2.00",  outputPrice: "$10.00", modelId: "kimi-k3.1-pro" },
  { slug: "kimi-k3.2-flash",  name: "Kimi K3.2 Flash",  provider: "Moonshot AI", providerCode: "MS", contextWindow: "1,000,000", inputPrice: "$0.30",  outputPrice: "$1.20",  modelId: "kimi-k3.2-flash" },
  { slug: "glm-5.3",          name: "GLM 5.3",          provider: "Z.ai",      providerCode: "ZA", contextWindow: "1,000,000", inputPrice: "$1.50",  outputPrice: "$4.00",  modelId: "glm-5.3" },
  { slug: "glm-5.4",          name: "GLM 5.4",          provider: "Z.ai",      providerCode: "ZA", contextWindow: "1,000,000", inputPrice: "$1.20",  outputPrice: "$4.00",  modelId: "glm-5.4" },
  { slug: "deepseek-v4-pro",  name: "DeepSeek V4 Pro",  provider: "DeepSeek",  providerCode: "DS", contextWindow: "1,000,000", inputPrice: "$0.435", outputPrice: "$0.87",  modelId: "deepseek-v4-pro" },
  { slug: "deepseek-v4.1-flash-1214", name: "DeepSeek V4.1 Flash 1214", provider: "DeepSeek", providerCode: "DS", contextWindow: "1,000,000", inputPrice: "$0.15", outputPrice: "$0.60",  modelId: "deepseek-v4.1-flash-1214" },
  { slug: "minimax-m3",       name: "MiniMax M3",       provider: "MiniMax",   providerCode: "MM", contextWindow: "1,000,000", inputPrice: "$0.30",  outputPrice: "$1.20",  modelId: "minimax-m3" },
  { slug: "minimax-m3.1-flash", name: "MiniMax M3.1 Flash", provider: "MiniMax", providerCode: "MM", contextWindow: "1,000,000", inputPrice: "$0.09", outputPrice: "$0.50", modelId: "minimax-m3.1-flash" },
  { slug: "mimo-v2.6-pro",    name: "MiMo V2.6 Pro",    provider: "Xiaomi",    providerCode: "XM", contextWindow: "1,048,576", inputPrice: "$0.435", outputPrice: "$0.87",  modelId: "mimo-v2.6-pro" },
  { slug: "qwen3.8-max",      name: "Qwen3.8 Max",      provider: "Qwen",      providerCode: "QW", contextWindow: "1,000,000", inputPrice: "$2.00",  outputPrice: "$6.00",  modelId: "qwen3.8-max" },
];

/* -------------------------------------------------------------------------- */
/*  Chat conversations                                                        */
/* -------------------------------------------------------------------------- */

export type ToolEvent = {
  call_id: string;
  name: string;
  status: "running" | "done";
  args?: unknown;
  result?: unknown;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  toolEvents?: ToolEvent[];
  followUps?: string[];
  /** Set when the turn stopped abnormally (e.g. "tool_budget") — drives Continue. */
  stoppedReason?: string;
  /** Parent in the message tree (branching). Null/undefined for the root. */
  parentId?: string | null;
  /** 1-based position among sibling branches; only present when branchCount > 1. */
  branchIndex?: number;
  /** Number of sibling branches at this point; only present when > 1. */
  branchCount?: number;
  /** Sibling message ids in display order, for the branch navigator. */
  siblingIds?: string[];
};

export type ChatMode = "chat" | "image";

export type ChatConversationSummary = {
  id: string;
  title: string;
  model: string;
  mode: ChatMode;
  updated_at: string;
  is_public?: boolean;
  share_token?: string | null;
  system_prompt_id?: string | null;
  pinned?: boolean;
  archived_at?: string | null;
};

export const CHAT_MODES: { slug: ChatMode; name: string; description: string }[] = [
  { slug: "chat", name: "Chat", description: "Regular text conversation" },
  { slug: "image", name: "Image", description: "Generate images from prompts" },
];
