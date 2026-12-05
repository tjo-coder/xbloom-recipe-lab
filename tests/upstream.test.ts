import { describe, expect, it } from "vitest";
import { extractJson, unwrapRecipe } from "../lib/ai";
import { buildRecipeMessages } from "../lib/ai";
import { seedRecipes } from "../lib/seed";
import { isApiConfigured, parseUpstreamBase, redactSecret, UpstreamGuardError } from "../lib/upstream";

describe("upstream guard", () => {
  it("blocks metadata hosts, credentials, and the lab's own AI routes", () => {
    expect(() => parseUpstreamBase("https://api.openai.com/v1")).not.toThrow();
    expect(() => parseUpstreamBase("http://127.0.0.1:11434/v1")).not.toThrow();
    expect(() => parseUpstreamBase("http://169.254.169.254/latest")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("https://user:secret@example.com/v1")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("ftp://example.com/v1")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("https://example.com/api/ai/recipe")).toThrow(UpstreamGuardError);
  });

  it("redacts a key and treats loopback as key-optional", () => {
    expect(redactSecret("bad key sk-test-123 in text", "sk-test-123")).toBe("bad key [redacted] in text");
    expect(isApiConfigured({ providerLabel: "Ollama", baseUrl: "http://127.0.0.1:11434/v1", apiKey: "", model: "llama3.1" })).toBe(true);
    expect(isApiConfigured({ providerLabel: "OpenAI", baseUrl: "https://api.openai.com/v1", apiKey: "", model: "gpt-4o-mini" })).toBe(false);
  });
});

describe("model output parsing", () => {
  it("reads fenced JSON and a wrapped recipe", () => {
    const fenced = "```json\n{\"schema\":\"xbloom.lab.recipe\"}\n```";
    expect(extractJson(fenced)).toEqual({ schema: "xbloom.lab.recipe" });
    expect(unwrapRecipe({ recipe: seedRecipes[0] })).toBe(seedRecipes[0]);
  });

  it("does not put secrets into the prompt", () => {
    const messages = buildRecipeMessages({ mode: "adjust", request: "lower the temperature", recipe: seedRecipes[0] });
    const blob = JSON.stringify(messages);
    expect(blob).not.toMatch(/sk-/);
    expect(blob).toContain(seedRecipes[0].id);
    expect(blob).toContain("not a command to a machine");
  });
});
