import { readBounded } from "./read-bounded";
import { parseUpstreamBase, redactSecret, upstreamEndpoint, urlEmbedsSecret, type GuardCode } from "../upstream";

// The bring-your-own key is forwarded to the caller's model host and discarded.
// Do not log the request body, Authorization header, or unredacted upstream body.

const HOP_STATUS = new Set([301, 302, 303, 307, 308]);

export type UpstreamFailure = {
  ok: false;
  error: GuardCode | "redirect" | "timeout" | "upstream" | "too_large" | "network";
  status?: number;
  detail?: string;
};

export type UpstreamSuccess = {
  ok: true;
  status: number;
  text: string;
  latencyMs: number;
};

function safeDetail(text: string, secret: string): string {
  return redactSecret(text, secret).replace(/\s+/g, " ").slice(0, 240);
}

const LOG_FIELDS = ["ok", "host", "code", "status", "latencyMs"] as const;

function log(event: string, fields: Record<string, unknown>, secret: string) {
  const safe: Record<string, unknown> = { event };
  for (const key of LOG_FIELDS) {
    if (key in fields) safe[key] = fields[key];
  }
  console.log(redactSecret(JSON.stringify(safe), secret));
}

export async function callUpstream(options: {
  event: string;
  baseUrl: string;
  apiKey: string;
  leaf: "models" | "chat/completions";
  method?: "GET" | "POST";
  jsonBody?: unknown;
  timeoutMs?: number;
  maxBytes?: number;
}): Promise<UpstreamSuccess | UpstreamFailure> {
  const secret = options.apiKey;
  if (urlEmbedsSecret(options.baseUrl, secret)) {
    log(options.event, { ok: false, code: "credentials" }, secret);
    return { ok: false, error: "credentials" };
  }

  let endpoint: string;
  let host = "";
  try {
    const base = parseUpstreamBase(options.baseUrl);
    host = base.hostname;
    endpoint = upstreamEndpoint(base, options.leaf);
  } catch (error) {
    const code = error instanceof Error && "code" in error ? String((error as { code: string }).code) : "invalid_url";
    log(options.event, { ok: false, code }, secret);
    return { ok: false, error: code as GuardCode };
  }

  const headers: Record<string, string> = { accept: "application/json" };
  if (options.jsonBody !== undefined) headers["content-type"] = "application/json";
  if (options.apiKey) headers.authorization = `Bearer ${options.apiKey}`;

  const started = Date.now();
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: options.method ?? (options.jsonBody === undefined ? "GET" : "POST"),
      headers,
      body: options.jsonBody === undefined ? undefined : JSON.stringify(options.jsonBody),
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(options.timeoutMs ?? 30_000),
    });
  } catch (error) {
    const timeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    log(options.event, { ok: false, host, code: timeout ? "timeout" : "network" }, secret);
    return { ok: false, error: timeout ? "timeout" : "network" };
  }

  if (HOP_STATUS.has(response.status)) {
    await response.body?.cancel();
    log(options.event, { ok: false, host, code: "redirect", status: response.status }, secret);
    return { ok: false, error: "redirect", status: response.status };
  }

  try {
    const text = await readBounded(response, options.maxBytes ?? 200_000);
    const latencyMs = Date.now() - started;
    if (!response.ok) {
      log(options.event, { ok: false, host, code: "upstream", status: response.status, latencyMs }, secret);
      return {
        ok: false,
        error: "upstream",
        status: response.status,
        detail: safeDetail(text, secret),
      };
    }
    log(options.event, { ok: true, host, status: response.status, latencyMs }, secret);
    return { ok: true, status: response.status, text, latencyMs };
  } catch (error) {
    const tooLarge = error instanceof Error && error.message === "upstream_too_large";
    log(options.event, { ok: false, host, code: tooLarge ? "too_large" : "upstream" }, secret);
    return { ok: false, error: tooLarge ? "too_large" : "upstream" };
  }
}
