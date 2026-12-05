"use client";

import Link from "next/link";
import { useState } from "react";
import { isApiConfigured } from "@/lib/upstream";
import { validateRecipe, type Recipe, type RecipeIssue } from "@/lib/schema";
import { useLab } from "./lab-context";

type Mode = "adjust" | "create";

export function AiPanel({
  recipe,
  onAdjust,
  onCreate,
}: {
  recipe: Recipe;
  onAdjust: (recipe: Recipe) => void;
  onCreate: (recipe: Recipe) => void;
}) {
  const { locale, ready, settings, t } = useLab();
  const [mode, setMode] = useState<Mode>("adjust");
  const [prompt, setPrompt] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [issues, setIssues] = useState<RecipeIssue[]>([]);
  const configured = isApiConfigured(settings);

  async function submit() {
    setMessage("");
    setIssues([]);
    if (!prompt.trim()) {
      setMessage(t.errors.missing_request);
      return;
    }
    if (mode === "adjust" && !validateRecipe(recipe).ok) {
      setMessage(t.ai.needEdit);
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/ai/recipe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          baseUrl: settings.baseUrl,
          apiKey: settings.apiKey,
          model: settings.model,
          mode,
          request: prompt.trim(),
          recipe: mode === "adjust" ? recipe : undefined,
        }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        detail?: string;
        recipe?: Recipe;
        issues?: RecipeIssue[];
      };
      if (!response.ok || !payload.recipe) {
        const code = payload.error ?? "generic";
        const known = t.errors[code as keyof typeof t.errors] ?? t.errors.generic;
        setMessage(payload.detail ? `${known} ${payload.detail}` : known);
        setIssues(payload.issues ?? []);
        return;
      }
      if (mode === "adjust") {
        onAdjust(payload.recipe);
        setMessage(t.ai.applied);
      } else {
        onCreate(payload.recipe);
        setMessage(t.ai.created);
      }
    } catch {
      setMessage(t.errors.network);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="ai-title">
      <h2 id="ai-title">{t.ai.kicker}</h2>
      {ready && configured ? <p className="story">{t.ai.title}</p> : null}
      {!ready ? <p className="muted">…</p> : configured ? (
        <div className="stack" style={{ marginTop: "0.8rem" }}>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={mode === "adjust"} onClick={() => setMode("adjust")}>
              {t.ai.adjust}
            </button>
            <button type="button" className="chip" aria-pressed={mode === "create"} onClick={() => setMode("create")}>
              {t.ai.create}
            </button>
          </div>
          <textarea className="area" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder={t.ai.placeholder} />
          <div className="inline-actions">
            <button type="button" className="btn" disabled={pending} onClick={() => void submit()}>
              {pending ? t.ai.working : t.ai.submit}
            </button>
          </div>
          {message ? <p className={issues.length ? "field-error" : "banner"}>{message}</p> : null}
          {issues.length > 0 ? (
            <ul className="issues">
              {issues.slice(0, 6).map((issue) => (
                <li key={`${issue.path}-${issue.en}`}>{locale === "zh" ? issue.zh : issue.en}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <div className="stack" style={{ marginTop: "0.8rem" }}>
          <p className="story">{t.ai.emptyTitle}</p>
          <p className="muted">{t.ai.emptyBody}</p>
          <Link className="btn" href="/settings" style={{ alignSelf: "flex-start" }}>
            {t.ai.openSettings}
          </Link>
        </div>
      )}
    </section>
  );
}
