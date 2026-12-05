"use client";

import { useState } from "react";
import { isLoopback, providerPresets, type ApiSettings } from "@/lib/upstream";
import { useLab } from "./lab-context";

type TestResult = {
  ok?: boolean;
  error?: string;
  detail?: string;
  latencyMs?: number;
  modelCount?: number;
  modelListed?: boolean;
  sampleModels?: string[];
};

export function SettingsView() {
  const { ready } = useLab();
  if (!ready) return <main className="page"><p className="muted">…</p></main>;
  return <SettingsForm />;
}

function SettingsForm() {
  const { settings, saveSettings, clearApiSettings, t } = useLab();
  const [form, setForm] = useState<ApiSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<TestResult | null>(null);

  function update<K extends keyof ApiSettings>(key: K, value: ApiSettings[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function testConnection() {
    setPending(true);
    setNotice("");
    setResult(null);
    try {
      const response = await fetch("/api/ai/test", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ baseUrl: form.baseUrl, apiKey: form.apiKey, model: form.model }),
      });
      const payload = (await response.json()) as TestResult;
      setResult(payload);
      if (payload.ok) {
        saveSettings(form);
        setNotice(t.settings.saved);
      } else {
        const code = payload.error ?? "generic";
        const known = t.errors[code as keyof typeof t.errors] ?? t.errors.generic;
        setNotice(payload.detail ? `${known} ${payload.detail}` : known);
      }
    } catch {
      setNotice(t.errors.network);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="page">
      <p className="kicker">{t.settings.kicker}</p>
      <h1 className="display">{t.settings.title}</h1>
      <p className="lede">{t.settings.lede}</p>
      <form className="panel" style={{ marginTop: "1.2rem", maxWidth: 720 }} onSubmit={(event) => { event.preventDefault(); void testConnection(); }}>
        <div className="chips" style={{ marginBottom: "0.9rem" }}>
          {providerPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="chip"
              aria-pressed={form.providerLabel === preset.label}
              onClick={() => setForm((current) => ({ ...current, providerLabel: preset.label, baseUrl: preset.baseUrl, model: current.model && current.providerLabel === preset.label ? current.model : preset.model }))}
            >
              {preset.label}
            </button>
          ))}
          <button type="button" className="chip" aria-pressed={form.providerLabel === "Custom" || (form.providerLabel !== "" && !providerPresets.some((preset) => preset.label === form.providerLabel))} onClick={() => update("providerLabel", "Custom")}>
            Custom
          </button>
        </div>
        <div className="stack">
          <label className="field">
            <span>{t.settings.label}</span>
            <input value={form.providerLabel} onChange={(event) => update("providerLabel", event.target.value)} />
          </label>
          <label className="field">
            <span>{t.settings.baseUrl}</span>
            <input id="base-url" className="num" aria-describedby="base-hint" value={form.baseUrl} onChange={(event) => update("baseUrl", event.target.value)} placeholder="https://api.openai.com/v1" spellCheck={false} />
            <span id="base-hint" className="muted">{t.settings.baseHint}</span>
          </label>
          <label className="field">
            <span>{t.settings.apiKey}</span>
            <span className="key-row">
              <input
                id="api-key"
                aria-describedby="key-hint"
                type={showKey ? "text" : "password"}
                value={form.apiKey}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => update("apiKey", event.target.value)}
              />
              <button type="button" className="btn-quiet" onClick={() => setShowKey((value) => !value)}>
                {showKey ? t.settings.hide : t.settings.show}
              </button>
            </span>
            <span id="key-hint" className="muted">{isLoopback(form.baseUrl) ? t.settings.loopback : null}</span>
          </label>
          <label className="field">
            <span>{t.settings.model}</span>
            <input id="model-name" value={form.model} onChange={(event) => update("model", event.target.value)} spellCheck={false} />
            <span className="muted">{t.settings.modelHint}</span>
          </label>
        </div>
        <aside className="trust">
          <strong>{t.settings.trustTitle}</strong>
          <ul>
            <li>{t.settings.trustBrowser}</li>
            <li>{t.settings.trustServer}</li>
            <li>{t.settings.trustRepo}</li>
          </ul>
        </aside>
        <div className="inline-actions" style={{ marginTop: "0.9rem" }}>
          <button type="submit" className="btn" disabled={pending}>
            {pending ? t.settings.testing : t.settings.test}
          </button>
          <button type="button" className="btn-quiet" onClick={() => { saveSettings(form); setResult(null); setNotice(t.settings.saved); }}>
            {t.settings.save}
          </button>
          <button type="button" className="btn-text danger" onClick={() => {
            clearApiSettings();
            setForm({ providerLabel: "", baseUrl: "", apiKey: "", model: "" });
            setResult(null);
            setNotice(t.settings.cleared);
          }}>
            {t.settings.clear}
          </button>
        </div>
        {notice ? <p className={result?.ok ? "banner" : result ? "banner warn" : "banner"}>{notice}</p> : null}
        {result?.ok ? (
          <div className="stack">
            <p className="mono">
              {t.settings.ok} · {result.latencyMs} ms · {result.modelCount} models
              {form.model ? ` · ${result.modelListed ? t.settings.listed : t.settings.missing}` : ""}
            </p>
            {result.sampleModels && result.sampleModels.length > 0 ? (
              <div className="pattern-seg" aria-label={t.settings.pickModel}>
                {result.sampleModels.map((model) => (
                  <button key={model} type="button" className="chip" aria-pressed={form.model === model} onClick={() => update("model", model)}>
                    {model}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </form>
    </main>
  );
}
