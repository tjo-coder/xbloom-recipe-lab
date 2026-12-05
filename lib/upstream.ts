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

const BLOCKED_HOSTS = new Set([
  "169.254.169.254",
  "metadata.google.internal",
  "metadata.internal",
  // AWS instance metadata, IPv6 form.
  "fd00:ec2::254",
]);

function bareHost(hostname: string): string {
  return hostname.toLowerCase().replace(/^\[|\]$/g, "");
}

function ipv4FromMapped(host: string): string | null {
  const match = /^::ffff:(?:(\d{1,3}(?:\.\d{1,3}){3})|([0-9a-f]{1,4}):([0-9a-f]{1,4}))$/i.exec(host);
  if (!match) return null;
  if (match[1]) return match[1];
  const hi = Number.parseInt(match[2], 16);
  const lo = Number.parseInt(match[3], 16);
  const value = ((hi << 16) | lo) >>> 0;
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255].join(".");
}

function isBlockedAddress(host: string): boolean {
  return host.startsWith("169.254.") || host === "0.0.0.0";
}

export function isBlockedHost(hostname: string): boolean {
  const host = bareHost(hostname);
  if (
    BLOCKED_HOSTS.has(host) ||
    host.endsWith(".metadata.google.internal") ||
    host.startsWith("fe80:") ||
    host.includes("169.254.169.254") ||
    isBlockedAddress(host)
  ) {
    return true;
  }
  const mapped = ipv4FromMapped(host);
  return mapped !== null && isBlockedAddress(mapped);
}

export function parseUpstreamBase(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new UpstreamGuardError("invalid_url");
  }
  if (url.username || url.password) throw new UpstreamGuardError("credentials");
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new UpstreamGuardError("protocol");
  if (isBlockedHost(url.hostname)) throw new UpstreamGuardError("blocked_host");
  if (url.pathname.includes("/api/ai")) throw new UpstreamGuardError("loop");
  return url;
}

export function urlEmbedsSecret(raw: string, secret: string): boolean {
  if (!secret || secret.length < 8) return false;
  const encoded = encodeURIComponent(secret);
  return raw.includes(secret) || (encoded !== secret && raw.includes(encoded));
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
  if (!text || !secret) return text;
  const variants = new Set<string>([secret]);
  try {
    variants.add(encodeURIComponent(secret));
  } catch {
    // The key is not a valid URI component. The raw value is still removed.
  }
  variants.add(JSON.stringify(secret).slice(1, -1));
  let out = text;
  for (const variant of [...variants].filter((variant) => variant.length > 0).sort((a, b) => b.length - a.length)) {
    if (!out.includes(variant)) continue;
    out = out.split(variant).join("[redacted]");
  }
  return out;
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
