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
      <section className="panel" style={{ marginTop: "1.2rem", maxWidth: 760 }}>
        <h2>{t.settings.provider}</h2>
        <div className="chips" style={{ marginBottom: "0.9rem" }}>
          {providerPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="chip"
              aria-pressed={form.providerLabel === preset.label}
              onClick={() => setForm((current) => ({ ...current, providerLabel: preset.label, baseUrl: preset.baseUrl, model: preset.model }))}
            >
              {preset.label}
            </button>
          ))}
          <button type="button" className="chip" aria-pressed={form.providerLabel === "Custom"} onClick={() => update("providerLabel", "Custom")}>
            Custom
          </button>
        </div>
        <div className="form-grid">
          <label className="field">
            <span>{t.settings.provider}</span>
            <input value={form.providerLabel} onChange={(event) => update("providerLabel", event.target.value)} />
          </label>
          <label className="field">
            <span>{t.settings.model}</span>
            <input id="model-name" list="lab-models" aria-describedby="model-hint" value={form.model} onChange={(event) => update("model", event.target.value)} />
          </label>
          <p id="model-hint" className="muted" style={{ gridColumn: "1 / -1", margin: 0 }}>{t.settings.modelHint}</p>
          <label className="field wide">
            <span>{t.settings.baseUrl}</span>
            <input id="base-url" className="num" aria-describedby="base-hint" value={form.baseUrl} onChange={(event) => update("baseUrl", event.target.value)} placeholder="https://api.openai.com/v1" spellCheck={false} />
          </label>
          <p id="base-hint" className="muted" style={{ gridColumn: "1 / -1", margin: 0 }}>{t.settings.baseHint}</p>
          <label className="field wide">
            <span>{t.settings.apiKey}</span>
            <input
              id="api-key"
              aria-describedby="key-hint"
              type={showKey ? "text" : "password"}
              value={form.apiKey}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => update("apiKey", event.target.value)}
            />
          </label>
          <p id="key-hint" className="muted" style={{ gridColumn: "1 / -1", margin: 0 }}>{isLoopback(form.baseUrl) ? t.settings.loopback : t.settings.localOnly}</p>
        </div>
        <datalist id="lab-models">
          {(result?.sampleModels ?? []).map((model) => (
            <option key={model} value={model} />
          ))}
        </datalist>
        <div className="inline-actions" style={{ marginTop: "0.9rem" }}>
          <button type="button" className="btn" disabled={pending} onClick={() => void testConnection()}>
            {pending ? t.settings.testing : t.settings.test}
          </button>
          <button type="button" className="btn-quiet" onClick={() => { saveSettings(form); setNotice(t.settings.saved); }}>
            {t.settings.save}
          </button>
          <button type="button" className="btn-quiet" onClick={() => setShowKey((value) => !value)}>
            {showKey ? t.settings.hide : t.settings.show}
          </button>
          <button type="button" className="btn-danger" onClick={() => {
            clearApiSettings();
            setForm({ providerLabel: "", baseUrl: "", apiKey: "", model: "" });
            setResult(null);
            setNotice(t.settings.cleared);
          }}>
            {t.settings.clear}
          </button>
        </div>
        {notice ? <p className={result?.ok ? "banner" : "banner warn"}>{notice}</p> : null}
        {result?.ok ? (
          <div className="stack">
            <p className="mono">
              {t.settings.ok} · {result.latencyMs} ms · {result.modelCount} models
              {form.model ? ` · ${result.modelListed ? t.settings.listed : t.settings.missing}` : ""}
            </p>
            {result.sampleModels && result.sampleModels.length > 0 ? (
              <p className="muted">{t.settings.models}: {result.sampleModels.join(", ")}</p>
            ) : null}
          </div>
        ) : null}
      </section>
    </main>
  );
}
