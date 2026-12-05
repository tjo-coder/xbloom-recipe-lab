import { buildRecipeMessages, extractJson, messageText, unwrapRecipe } from "@/lib/ai";
import { callUpstream } from "@/lib/server/upstream-call";
import { validateRecipe, type Recipe } from "@/lib/schema";
import { isLoopback } from "@/lib/upstream";
import { z } from "zod";

const bodySchema = z.object({
  baseUrl: z.string().trim().min(1).max(300),
  apiKey: z.string().max(500).optional().default(""),
  model: z.string().trim().min(1).max(120),
  mode: z.enum(["adjust", "create"]),
  request: z.string().trim().min(1).max(2000),
  recipe: z.unknown().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        request: z.string().trim().min(1).max(2000),
        recipe: z.unknown().optional(),
      }),
    )
    .max(8)
    .optional()
    .default([]),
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
  const { baseUrl, apiKey, model, mode, request: ask, history } = parsed.data;
  if (!apiKey && !isLoopback(baseUrl)) {
    return Response.json({ ok: false, error: "missing_key" }, { status: 400 });
  }

  let current: Recipe | undefined;
  if (mode === "adjust") {
    const currentParsed = validateRecipe(parsed.data.recipe);
    if (!currentParsed.ok) {
      return Response.json({ ok: false, error: "invalid_recipe", issues: currentParsed.issues }, { status: 400 });
    }
    current = currentParsed.recipe;
  }

  const messages = buildRecipeMessages({ mode, request: ask, recipe: current, history });
  const chatBody = { model, temperature: 0.4, max_tokens: 2500, messages };
  let result = await callUpstream({
    event: "ai.recipe",
    baseUrl,
    apiKey,
    leaf: "chat/completions",
    jsonBody: { ...chatBody, response_format: { type: "json_object" } },
    timeoutMs: 45_000,
  });
  if (!result.ok && result.status === 400 && result.detail && /response_format|json_object/i.test(result.detail)) {
    result = await callUpstream({
      event: "ai.recipe",
      baseUrl,
      apiKey,
      leaf: "chat/completions",
      jsonBody: chatBody,
      timeoutMs: 45_000,
    });
  }
  if (!result.ok) return Response.json(result, { status: result.error === "upstream" ? 502 : 400 });

  let content = "";
  try {
    const payload = JSON.parse(result.text) as { choices?: Array<{ message?: { content?: unknown } }> };
    content = messageText(payload.choices?.[0]?.message?.content);
    const recipe = validateRecipe(unwrapRecipe(extractJson(content)));
    if (!recipe.ok) {
      return Response.json({ ok: false, error: "invalid_model_recipe", issues: recipe.issues }, { status: 422 });
    }
    return Response.json({ ok: true, recipe: recipe.recipe });
  } catch {
    console.log(JSON.stringify({ event: "ai.recipe.parse", ok: false }));
    return Response.json({ ok: false, error: "unreadable_model_recipe" }, { status: 422 });
  }
}
