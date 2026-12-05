"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clearAiChat, readAiChat, writeAiChat, type AiChatTurn } from "@/lib/browser-store";
import { isApiConfigured } from "@/lib/upstream";
import { validateRecipe, type Recipe, type RecipeIssue } from "@/lib/schema";
import { useLab } from "./lab-context";

type Mode = "adjust" | "create";

function turnId() {
  return `turn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function recipeNote(recipe: Recipe) {
  const metrics = `${recipe.brew.doseG} g · 1:${recipe.brew.ratio} · Grind ${recipe.brew.grindSetting}`;
  return {
    zh: `已生成一版 · ${metrics} · ${recipe.pours.length} 段`,
    en: `One version ready · ${metrics} · ${recipe.pours.length} stages`,
  };
}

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
  const [turns, setTurns] = useState<AiChatTurn[]>([]);
  const configured = isApiConfigured(settings);
  const chatKey = `${mode}:${mode === "adjust" ? recipe.id : "new"}`;

  useEffect(() => {
    setTurns(readAiChat(chatKey));
  }, [chatKey]);

  function clearThread() {
    setTurns([]);
    clearAiChat(chatKey);
  }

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
    const history = turns
      .map((turn) => ({
        role: turn.role,
        request: turn.role === "user" ? turn.request : turn.noteEn ?? turn.noteZh ?? "",
      }))
      .filter((turn) => turn.request.trim().length > 0)
      .slice(-8);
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
          history: history.length > 0 ? history : undefined,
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
        setMessage(t.ai.appliedFollowup);
      } else {
        onCreate(payload.recipe);
        setMessage(t.ai.created);
      }
      const note = recipeNote(payload.recipe);
      const at = new Date().toISOString();
      const next: AiChatTurn[] = [
        ...turns,
        { id: turnId(), role: "user", mode, request: prompt.trim(), at },
        {
          id: turnId(),
          role: "assistant",
          mode,
          request: note.en,
          at,
          noteZh: note.zh,
          noteEn: note.en,
          appliedRecipeId: mode === "adjust" ? payload.recipe.id : undefined,
        },
      ];
      setTurns(next);
      writeAiChat(chatKey, next);
      setPrompt("");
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
          <div className="ai-thread">
            <div className="ai-thread-head">
              <h3>{t.ai.transcript}</h3>
              {turns.length > 0 ? (
                <button type="button" className="btn-text" onClick={clearThread}>
                  {t.ai.clearChat}
                </button>
              ) : null}
            </div>
            {turns.length === 0 ? (
              <p className="ai-thread-empty">{t.ai.transcriptEmpty}</p>
            ) : (
              <ol className="ai-thread-list">
                {turns.map((turn) => (
                  <li key={turn.id} className={turn.role === "user" ? "ai-turn user" : "ai-turn assistant"}>
                    <span>{turn.role === "user" ? t.ai.turnYou : t.ai.turnAi}</span>
                    <p>
                      {turn.role === "user"
                        ? turn.request
                        : locale === "zh"
                          ? turn.noteZh ?? turn.noteEn ?? ""
                          : turn.noteEn ?? turn.noteZh ?? ""}
                    </p>
                  </li>
                ))}
              </ol>
            )}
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
