import { describe, expect, it } from "vitest";
import { extractJson, unwrapRecipe } from "../lib/ai";
import { buildRecipeMessages } from "../lib/ai";
import { seedRecipes } from "../lib/seed";
import { isApiConfigured, parseUpstreamBase, redactSecret, UpstreamGuardError, urlEmbedsSecret } from "../lib/upstream";

describe("upstream guard", () => {
  it("blocks metadata hosts, credentials, and the lab's own AI routes", () => {
    expect(() => parseUpstreamBase("https://api.openai.com/v1")).not.toThrow();
    expect(() => parseUpstreamBase("http://127.0.0.1:11434/v1")).not.toThrow();
    expect(() => parseUpstreamBase("http://169.254.169.254/latest")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("https://user:secret@example.com/v1")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("ftp://example.com/v1")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("https://example.com/api/ai/recipe")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("http://[::ffff:169.254.169.254]/latest")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("http://[::ffff:169.254.1.1]/")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("http://2852039166/latest")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("http://0xa9fea9fe/latest")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("http://[fd00:ec2::254]/latest")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("http://[fe80::1]/v1")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("http://169.254.169.254.nip.io/v1")).toThrow(UpstreamGuardError);
    expect(() => parseUpstreamBase("http://[::1]:11434/v1")).not.toThrow();
  });

  it("redacts a key and treats loopback as key-optional", () => {
    expect(redactSecret("bad key sk-test-123 in text", "sk-test-123")).toBe("bad key [redacted] in text");
    expect(redactSecret("rejected abc now", "abc")).toBe("rejected [redacted] now");
    expect(redactSecret("saw sk-test%2Fplus%2Bkey", "sk-test/plus+key")).toBe("saw [redacted]");
    const quoted = 'sk-"quoted-key';
    const escaped = JSON.stringify(quoted).slice(1, -1);
    expect(redactSecret(`echo ${JSON.stringify(quoted)}`, quoted)).not.toContain(escaped);
    expect(urlEmbedsSecret("http://127.0.0.1:11434/v1?api_key=sk-test-123", "sk-test-123")).toBe(true);
    expect(urlEmbedsSecret("http://127.0.0.1:11434/v1", "1143")).toBe(false);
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
