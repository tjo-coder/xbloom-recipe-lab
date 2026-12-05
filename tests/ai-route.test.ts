import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postRecipe } from "../app/api/ai/recipe/route";
import { POST as postTest } from "../app/api/ai/test/route";
import { buildRecipeMessages } from "../lib/ai";
import { seedRecipes } from "../lib/seed";

const KEY = "sk-test-route-key-should-not-leak";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function jsonRequest(url: string, body: unknown) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("AI proxy routes", () => {
  it("refuses a hosted provider with no key and does not call fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await postTest(
      jsonRequest("http://lab.local/api/ai/test", {
        baseUrl: "https://api.openai.com/v1",
        apiKey: "",
        model: "gpt-4o-mini",
      }),
    );
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    const payload = (await response.json()) as { error?: string };
    expect(JSON.stringify(payload)).not.toContain(KEY);
  });

  it("tests a loopback model list without logging the key", async () => {
    const logs: string[] = [];
    vi.spyOn(console, "log").mockImplementation((message) => {
      logs.push(String(message));
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        return new Response(JSON.stringify({ data: [{ id: "lab-model" }, { id: "other" }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }),
    );
    const response = await postTest(
      jsonRequest("http://lab.local/api/ai/test", {
        baseUrl: "http://127.0.0.1:4010/v1",
        apiKey: KEY,
        model: "lab-model",
      }),
    );
    expect(response.status).toBe(200);
    const payload = (await response.json()) as { modelListed: boolean; modelCount: number };
    expect(payload.modelListed).toBe(true);
    expect(payload.modelCount).toBe(2);
    expect(JSON.stringify(payload)).not.toContain(KEY);
    expect(logs.join("\n")).not.toContain(KEY);
  });

  it("returns a validated recipe and redacts the key from upstream errors", async () => {
    const logs: string[] = [];
    vi.spyOn(console, "log").mockImplementation((message) => logs.push(String(message)));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        return new Response(`key ${KEY} was rejected`, { status: 401, headers: { "content-type": "text/plain" } });
      }),
    );
    const failed = await postRecipe(
      jsonRequest("http://lab.local/api/ai/recipe", {
        baseUrl: "http://127.0.0.1:4010/v1",
        apiKey: KEY,
        model: "lab-model",
        mode: "create",
        request: "a washed Ethiopia for clarity",
      }),
    );
    const failedBody = (await failed.json()) as { detail?: string };
    expect(failed.status).toBe(502);
    expect(failedBody.detail).toContain("[redacted]");
    expect(failedBody.detail).not.toContain(KEY);
    expect(logs.join("\n")).not.toContain(KEY);

    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body));
        expect(body.messages[0].content).not.toContain(KEY);
        const recipe = structuredClone(seedRecipes[0]);
        recipe.id = "recipe-model-output";
        recipe.meta.sample = false;
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: "```json\n" + JSON.stringify({ recipe }) + "\n```" } }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }),
    );
    const ok = await postRecipe(
      jsonRequest("http://lab.local/api/ai/recipe", {
        baseUrl: "http://127.0.0.1:4010/v1",
        apiKey: KEY,
        model: "lab-model",
        mode: "adjust",
        request: "keep the florals",
        recipe: seedRecipes[0],
      }),
    );
    const payload = (await ok.json()) as { recipe: { id: string } };
    expect(ok.status).toBe(200);
    expect(payload.recipe.id).toBe("recipe-model-output");
    expect(JSON.stringify(payload)).not.toContain(KEY);
  });

  it("sends prior turns as context and still returns one validated recipe", async () => {
    let sent: Array<{ role: string; content: string }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        sent = JSON.parse(String(init?.body)).messages;
        const recipe = structuredClone(seedRecipes[0]);
        return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(recipe) } }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }),
    );
    const response = await postRecipe(
      jsonRequest("http://lab.local/api/ai/recipe", {
        baseUrl: "http://127.0.0.1:4010/v1",
        apiKey: KEY,
        model: "lab-model",
        mode: "adjust",
        request: "再淡一点",
        recipe: seedRecipes[0],
        history: [
          { role: "user", request: "Bloom 再长 10 秒" },
          { role: "assistant", request: "已生成一版 · Bloom 45 秒" },
        ],
      }),
    );
    const payload = (await response.json()) as { ok?: boolean; recipe?: { id: string } };
    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.recipe?.id).toBe(seedRecipes[0].id);
    expect(sent.map((message) => message.role)).toEqual(["system", "user", "assistant", "user"]);
    expect(sent[1]?.content).toContain("Bloom 再长 10 秒");
    expect(sent[2]?.content).toContain("Bloom 45 秒");
    expect(sent[3]?.content).toContain("再淡一点");
    expect(JSON.stringify(sent)).not.toContain(KEY);
  });

  it("keeps only the most recent history turns for the model", () => {
    const history = Array.from({ length: 20 }, (_, index) => ({
      role: (index % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      request: `turn-${index}`,
    }));
    const messages = buildRecipeMessages({ mode: "create", request: "latest", history });
    expect(messages).toHaveLength(10);
    expect(messages[1]?.content).toBe("turn-12");
    expect(messages[8]?.content).toBe("turn-19");
    expect(messages[9]?.content).toContain("latest");
  });

  it("redacts an encoded key and refuses a key pasted into the base URL", async () => {
    const logs: string[] = [];
    vi.spyOn(console, "log").mockImplementation((message) => logs.push(String(message)));
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      return new Response(`denied ${encodeURIComponent(KEY)}`, { status: 401, headers: { "content-type": "text/plain" } });
    });
    vi.stubGlobal("fetch", fetchMock);
    const failed = await postTest(
      jsonRequest("http://lab.local/api/ai/test", {
        baseUrl: "http://127.0.0.1:4010/v1",
        apiKey: KEY,
        model: "lab-model",
      }),
    );
    const failedBody = await failed.text();
    expect(failed.status).toBe(502);
    expect(failedBody).not.toContain(KEY);
    expect(failedBody).not.toContain(encodeURIComponent(KEY));
    expect(logs.join("\n")).not.toContain(KEY);
    for (const line of logs) {
      const parsed = JSON.parse(line) as Record<string, unknown>;
      for (const field of Object.keys(parsed)) {
        expect(["event", "ok", "host", "code", "status", "latencyMs"]).toContain(field);
      }
    }
    const header = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
    expect(header.get("authorization")).toBe(`Bearer ${KEY}`);

    logs.length = 0;
    fetchMock.mockClear();
    const leakedUrl = await postTest(
      jsonRequest("http://lab.local/api/ai/test", {
        baseUrl: `http://127.0.0.1:4010/v1?api_key=${KEY}`,
        apiKey: KEY,
        model: "lab-model",
      }),
    );
    const leakedBody = await leakedUrl.text();
    expect(leakedUrl.status).toBe(400);
    expect(leakedBody).toContain("credentials");
    expect(leakedBody).not.toContain(KEY);
    expect(logs.join("\n")).not.toContain(KEY);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("blocks the metadata address", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const response = await postTest(
      jsonRequest("http://lab.local/api/ai/test", {
        baseUrl: "http://169.254.169.254/v1",
        apiKey: KEY,
        model: "x",
      }),
    );
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
