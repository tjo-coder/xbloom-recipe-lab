export type GuardCode =
  | "invalid_url"
  | "protocol"
  | "credentials"
  | "blocked_host"
  | "loop"
  | "missing_model"
  | "missing_key"
  | "missing_request";

export class UpstreamGuardError extends Error {
  constructor(readonly code: GuardCode) {
    super(code);
    this.name = "UpstreamGuardError";
  }
}

const BLOCKED_HOSTS = new Set(["169.254.169.254", "metadata.google.internal", "metadata.internal"]);

export function parseUpstreamBase(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new UpstreamGuardError("invalid_url");
  }
  if (url.username || url.password) throw new UpstreamGuardError("credentials");
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new UpstreamGuardError("protocol");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    BLOCKED_HOSTS.has(host) ||
    host.endsWith(".metadata.google.internal") ||
    host.startsWith("169.254.") ||
    host === "0.0.0.0"
  ) {
    throw new UpstreamGuardError("blocked_host");
  }
  if (url.pathname.includes("/api/ai")) throw new UpstreamGuardError("loop");
  return url;
}

export function upstreamEndpoint(base: URL, leaf: "models" | "chat/completions"): string {
  const path = base.pathname.replace(/\/+$/, "");
  return `${base.origin}${path}/${leaf}`;
}

export function isLoopback(raw: string): boolean {
  try {
    const host = new URL(raw).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
  } catch {
    return false;
  }
}

export function redactSecret(text: string, secret: string): string {
  if (!secret || secret.length < 4) return text;
  return text.split(secret).join("[redacted]");
}

export type ApiSettings = {
  providerLabel: string;
  baseUrl: string;
  apiKey: string;
  model: string;
};

export const emptySettings = (): ApiSettings => ({
  providerLabel: "",
  baseUrl: "",
  apiKey: "",
  model: "",
});

export function isApiConfigured(settings: ApiSettings): boolean {
  if (!settings.baseUrl.trim() || !settings.model.trim()) return false;
  if (!settings.apiKey.trim() && !isLoopback(settings.baseUrl)) return false;
  return true;
}

export const providerPresets = [
  {
    id: "openai",
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "openai/gpt-4o-mini",
  },
  {
    id: "groq",
    label: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
  },
  {
    id: "ollama",
    label: "Ollama",
    baseUrl: "http://127.0.0.1:11434/v1",
    model: "llama3.1",
  },
] as const;
