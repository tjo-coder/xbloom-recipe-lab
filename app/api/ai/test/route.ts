import { callUpstream } from "@/lib/server/upstream-call";
import { isLoopback } from "@/lib/upstream";
import { z } from "zod";

const bodySchema = z.object({
  baseUrl: z.string().trim().min(1).max(300),
  apiKey: z.string().max(500).optional().default(""),
  model: z.string().trim().max(120).optional().default(""),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_body" }, { status: 400 });
  const { baseUrl, apiKey, model } = parsed.data;
  if (!apiKey && !isLoopback(baseUrl)) {
    return Response.json({ ok: false, error: "missing_key" }, { status: 400 });
  }

  const result = await callUpstream({
    event: "ai.test",
    baseUrl,
    apiKey,
    leaf: "models",
    method: "GET",
    timeoutMs: 20_000,
    maxBytes: 300_000,
  });
  if (!result.ok) return Response.json(result, { status: result.error === "upstream" ? 502 : 400 });

  let modelIds: string[] = [];
  try {
    const payload = JSON.parse(result.text) as { data?: Array<{ id?: string }> };
    modelIds = (payload.data ?? []).map((item) => item.id).filter((id): id is string => Boolean(id));
  } catch {
    modelIds = [];
  }
  return Response.json({
    ok: true,
    latencyMs: result.latencyMs,
    modelCount: modelIds.length,
    modelListed: model ? modelIds.includes(model) : false,
    sampleModels: modelIds.slice(0, 12),
  });
}
