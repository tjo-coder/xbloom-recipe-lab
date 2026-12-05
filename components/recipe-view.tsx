"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { duplicateRecipe } from "@/lib/blank";
import { createBlankRecipe } from "@/lib/blank";
import { createId, estimateSeconds, formatClock, formatGrams, round1 } from "@/lib/format";
import { text, type Locale } from "@/lib/i18n";
import { addPour, distributeWater, pushDeltaToLast, removePour } from "@/lib/pours";
import { seedById } from "@/lib/seed";
import {
  intents,
  patterns,
  processes,
  roasts,
  validateRecipe,
  vessels,
  waterBalance,
  type Pour,
  type Recipe,
  type RecipeIssue,
} from "@/lib/schema";
import { AiPanel } from "./ai-panel";
import { ExportPanel } from "./export-panel";
import { useLab } from "./lab-context";
import { MiniTimeline, PourTimeline, temperatureColor } from "./pour-timeline";

function num(value: number) {
  return Number.isFinite(value) ? String(value) : "";
}

function parseNum(value: string) {
  return value.trim() === "" ? Number.NaN : Number(value);
}

function issueText(issues: RecipeIssue[], path: string, locale: Locale) {
  const found = issues.find((issue) => issue.path === path);
  if (!found) return undefined;
  return locale === "zh" ? found.zh : found.en;
}

export function RecipeView({ id }: { id: string }) {
  const router = useRouter();
  const lab = useLab();
  const { locale, t, ready, recipes, saveRecipe, removeRecipe, resetSampleRecipe, setDirty } = lab;
  const [draft, setDraft] = useState<Recipe | null>(() => {
    const seed = seedById(id);
    return seed ? structuredClone(seed) : null;
  });
  const [editing, setEditing] = useState(id === "new");
  const [issues, setIssues] = useState<RecipeIssue[]>([]);
  const [dirty, setLocalDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const bootedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!ready && id !== "new") return;
    if (bootedFor.current === id) return;
    bootedFor.current = id;
    if (id === "new") {
      setDraft(createBlankRecipe());
      setEditing(true);
      setLocalDirty(false);
      setIssues([]);
      return;
    }
    const found = recipes.find((recipe) => recipe.id === id);
    setDraft(found ? structuredClone(found) : null);
    setEditing(new URLSearchParams(window.location.search).get("edit") === "1");
    setLocalDirty(false);
    setIssues([]);
  }, [id, ready, recipes]);

  useEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);

  useEffect(() => {
    if (!dirty) return;
    const onLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [dirty]);

  if (!draft) {
    if (id === "new" || !ready) return <main className="page"><p className="muted">…</p></main>;
    return (
      <main className="page">
        <p className="kicker">404</p>
        <h1 className="display">{t.recipe.notFound}</h1>
        <Link className="btn" href="/">{t.recipe.back}</Link>
      </main>
    );
  }

  const balance = waterBalance(draft);
  const peak = Math.max(...draft.pours.map((pour) => pour.temperatureC));
  const index = recipes.findIndex((recipe) => recipe.id === draft.id);

  function commit(next: Recipe) {
    setDraft(next);
    setLocalDirty(true);
    setSaved(false);
  }

  function save() {
    const stamped: Recipe = { ...draft!, meta: { ...draft!.meta, updatedAt: new Date().toISOString() } };
    const result = saveRecipe(stamped);
    if (!result.ok) {
      setIssues(result.issues);
      return;
    }
    setDraft(result.recipe);
    setIssues([]);
    setLocalDirty(false);
    setSaved(true);
    if (id === "new") {
      bootedFor.current = result.recipe.id;
      router.replace(`/recipe/${result.recipe.id}?edit=1`);
    }
  }

  function onAdjust(modelRecipe: Recipe) {
    const next: Recipe = {
      ...modelRecipe,
      id: draft!.id,
      schema: "xbloom.lab.recipe",
      schemaVersion: "1.0.0",
      meta: {
        ...modelRecipe.meta,
        sample: draft!.meta.sample,
        createdAt: draft!.meta.createdAt,
        author: modelRecipe.meta.author || draft!.meta.author,
      },
    };
    const parsed = validateRecipe(next);
    if (!parsed.ok) {
      setIssues(parsed.issues);
      return;
    }
    setDraft(parsed.recipe);
    setEditing(true);
    setLocalDirty(true);
    setSaved(false);
    setIssues([]);
  }

  return (
    <main className="page sheet">
      <p className="kicker">
        LAB {index >= 0 ? String(index + 1).padStart(2, "0") : "NEW"} · {draft.meta.sample ? t.recipe.sample : t.recipe.bench}
        {dirty ? ` · ${t.recipe.unsaved}` : ""}
        {saved ? ` · ${t.recipe.saved}` : ""}
      </p>
      <div className="sheet-head">
        <h1>{text(locale, draft.meta.name)}</h1>
        <div className="actions">
          {editing ? (
            <button type="button" className="btn" onClick={save}>{t.recipe.save}</button>
          ) : null}
          <button type="button" className={editing ? "btn-quiet" : "btn"} onClick={() => setEditing((value) => !value)}>
            {editing ? t.recipe.done : t.recipe.edit}
          </button>
          <button type="button" className="btn-quiet" onClick={() => {
            const copy = duplicateRecipe(draft);
            const result = saveRecipe(copy);
            if (!result.ok) {
              setIssues(result.issues);
              return;
            }
            router.push(`/recipe/${copy.id}?edit=1`);
          }}>
            {t.recipe.duplicate}
          </button>
          <Link className="btn-quiet" href={`/compare?a=${draft.id}`}>{t.nav.compare}</Link>
          {draft.meta.sample ? (
            <button type="button" className="btn-text" onClick={() => {
              resetSampleRecipe(draft.id);
              const seed = seedById(draft.id);
              if (seed) {
                setDraft(structuredClone(seed));
                setLocalDirty(false);
                setIssues([]);
              }
            }}>
              {t.recipe.reset}
            </button>
          ) : null}
          <button type="button" className="btn-text danger" onClick={() => {
            if (!window.confirm(t.recipe.confirmDelete)) return;
            setLocalDirty(false);
            removeRecipe(draft.id);
            router.push("/");
          }}>
            {t.recipe.remove}
          </button>
        </div>
      </div>

      <section className="readout">
        <article><span>Dose</span><strong>{formatGrams(draft.brew.doseG)}</strong><em>g</em></article>
        <article><span>Ratio</span><strong>1:{draft.brew.ratio}</strong><em>{formatGrams(balance.target)} g</em></article>
        <article><span>Grind</span><strong>{draft.brew.grindSetting}</strong><em>{draft.brew.grinderRpm} RPM</em></article>
        <article><span>°C</span><strong>{Number.isFinite(peak) ? peak : "—"}</strong><em>{formatClock(estimateSeconds(draft.pours))}</em></article>
      </section>
      {editing ? <div className="edit-ribbon"><MiniTimeline pours={draft.pours} /></div> : <PourTimeline pours={draft.pours} />}

      {editing ? (
        <Editor draft={draft} issues={issues} locale={locale} onChange={commit} />
      ) : (
        <Reader draft={draft} />
      )}

      {issues.length > 0 ? (
        <ul className="issues">
          {issues.map((issue) => (
            <li key={`${issue.path}-${issue.en}`}>{locale === "zh" ? issue.zh : issue.en}</li>
          ))}
        </ul>
      ) : null}

      {editing ? (
        <div className="actionbar">
          <span className={issues.length ? "field-error" : "muted"}>
            {issues.length > 0
              ? `${issues.length} ${t.recipe.toFix}`
              : dirty
                ? t.recipe.unsaved
                : saved
                  ? t.recipe.saved
                  : t.recipe.edit}
          </span>
          <button type="button" className="btn" onClick={save}>{t.recipe.save}</button>
        </div>
      ) : null}

      <div className="bench" style={{ marginTop: "1rem" }}>
        <AiPanel recipe={draft} onAdjust={onAdjust} onCreate={(modelRecipe) => {
          const now = new Date().toISOString();
          const next: Recipe = {
            ...modelRecipe,
            id: createId("recipe"),
            schema: "xbloom.lab.recipe",
            schemaVersion: "1.0.0",
            meta: {
              ...modelRecipe.meta,
              sample: false,
              createdAt: now,
              updatedAt: now,
              author: modelRecipe.meta.author || "Recipe Lab · AI",
            },
          };
          const result = saveRecipe(next);
          if (!result.ok) {
            setIssues(result.issues);
            return;
          }
          setLocalDirty(false);
          router.push(`/recipe/${result.recipe.id}?edit=1`);
        }} />
        <ExportPanel recipe={draft} />
      </div>
    </main>
  );
}

function Reader({ draft }: { draft: Recipe }) {
  const { locale, t } = useLab();
  return (
    <div className="bench">
      <section className="panel dossier">
        <h2>{t.recipe.sections.bean}</h2>
        <p className="story">{text(locale, draft.bean.name)}</p>
        <p>{text(locale, draft.bean.country)} · {text(locale, draft.bean.region)}{draft.bean.station ? ` · ${draft.bean.station}` : ""}</p>
        <p className="mono">{draft.bean.variety} · {draft.bean.elevationM} m</p>
        <p>{t.processes[draft.bean.process]} · {t.roasts[draft.bean.roast]}</p>
        <div className="rule" />
        <p>{draft.bean.tastingNotes.map((note) => text(locale, note)).join(" · ")}</p>
        {draft.bean.producer ? <p className="muted">{draft.bean.producer}</p> : null}
      </section>
      <section className="panel">
        <h2>{t.recipe.sections.story}</h2>
        <p className="story">{text(locale, draft.meta.story)}</p>
        <div className="rule" />
        <p className="muted">{draft.meta.author} · {t.intents[draft.meta.intent]} · {t.vessels[draft.brew.vessel]}</p>
        <p className="mono">{draft.meta.tags.join(" · ")}</p>
      </section>
    </div>
  );
}

function Editor({
  draft,
  issues,
  locale,
  onChange,
}: {
  draft: Recipe;
  issues: RecipeIssue[];
  locale: Locale;
  onChange: (recipe: Recipe) => void;
}) {
  const { t } = useLab();
  const balance = waterBalance(draft);
  const aligned = Math.abs(balance.delta) <= 0.2;

  function setPour(index: number, patch: Partial<Pour>) {
    const pours = draft.pours.map((pour, item) => (item === index ? { ...pour, ...patch } : pour));
    onChange({ ...draft, pours });
  }

  return (
    <div className="stack editor-stack">
      <section className="panel panel-story">
        <h2>{t.recipe.sections.story}</h2>
        <div className="form-grid">
          <label className="field">
            <span>{t.fields.nameZh}</span>
            <input value={draft.meta.name.zh} onChange={(event) => onChange({ ...draft, meta: { ...draft.meta, name: { ...draft.meta.name, zh: event.target.value } } })} />
            <FieldError path="meta.name.zh" issues={issues} locale={locale} />
          </label>
          <label className="field">
            <span>{t.fields.nameEn}</span>
            <input value={draft.meta.name.en} onChange={(event) => onChange({ ...draft, meta: { ...draft.meta, name: { ...draft.meta.name, en: event.target.value } } })} />
            <FieldError path="meta.name.en" issues={issues} locale={locale} />
          </label>
          <label className="field">
            <span>{t.fields.author}</span>
            <input value={draft.meta.author} onChange={(event) => onChange({ ...draft, meta: { ...draft.meta, author: event.target.value } })} />
          </label>
          <label className="field">
            <span>{t.fields.intent}</span>
            <select value={draft.meta.intent} onChange={(event) => onChange({ ...draft, meta: { ...draft.meta, intent: event.target.value as Recipe["meta"]["intent"] } })}>
              {intents.map((intent) => <option key={intent} value={intent}>{t.intents[intent]}</option>)}
            </select>
          </label>
          <label className="field wide">
            <span>{t.fields.tags}</span>
            <input value={draft.meta.tags.join(", ")} onChange={(event) => onChange({ ...draft, meta: { ...draft.meta, tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 8) } })} />
          </label>
          <label className="field wide">
            <span>{t.fields.storyZh}</span>
            <textarea value={draft.meta.story.zh} onChange={(event) => onChange({ ...draft, meta: { ...draft.meta, story: { ...draft.meta.story, zh: event.target.value } } })} />
          </label>
          <label className="field wide">
            <span>{t.fields.storyEn}</span>
            <textarea value={draft.meta.story.en} onChange={(event) => onChange({ ...draft, meta: { ...draft.meta, story: { ...draft.meta.story, en: event.target.value } } })} />
          </label>
        </div>
      </section>

      <section className="panel panel-bean">
        <h2>{t.recipe.sections.bean}</h2>
        <div className="form-grid">
          <TextField label={t.fields.beanZh} value={draft.bean.name.zh} onChange={(zh) => onChange({ ...draft, bean: { ...draft.bean, name: { ...draft.bean.name, zh } } })} />
          <TextField label={t.fields.beanEn} value={draft.bean.name.en} onChange={(en) => onChange({ ...draft, bean: { ...draft.bean, name: { ...draft.bean.name, en } } })} />
          <TextField label={t.fields.countryZh} value={draft.bean.country.zh} onChange={(zh) => onChange({ ...draft, bean: { ...draft.bean, country: { ...draft.bean.country, zh } } })} />
          <TextField label={t.fields.countryEn} value={draft.bean.country.en} onChange={(en) => onChange({ ...draft, bean: { ...draft.bean, country: { ...draft.bean.country, en } } })} />
          <TextField label={t.fields.regionZh} value={draft.bean.region.zh} onChange={(zh) => onChange({ ...draft, bean: { ...draft.bean, region: { ...draft.bean.region, zh } } })} />
          <TextField label={t.fields.regionEn} value={draft.bean.region.en} onChange={(en) => onChange({ ...draft, bean: { ...draft.bean, region: { ...draft.bean.region, en } } })} />
          <TextField label={t.fields.station} value={draft.bean.station} onChange={(station) => onChange({ ...draft, bean: { ...draft.bean, station } })} />
          <TextField label={t.fields.producer} value={draft.bean.producer} onChange={(producer) => onChange({ ...draft, bean: { ...draft.bean, producer } })} />
          <TextField label={t.fields.variety} value={draft.bean.variety} onChange={(variety) => onChange({ ...draft, bean: { ...draft.bean, variety } })} />
          <label className="field">
            <span>{t.fields.elevation}</span>
            <input className="num" inputMode="numeric" value={num(draft.bean.elevationM)} onChange={(event) => onChange({ ...draft, bean: { ...draft.bean, elevationM: parseNum(event.target.value) } })} />
          </label>
          <label className="field">
            <span>{t.fields.process}</span>
            <select value={draft.bean.process} onChange={(event) => onChange({ ...draft, bean: { ...draft.bean, process: event.target.value as Recipe["bean"]["process"] } })}>
              {processes.map((process) => <option key={process} value={process}>{t.processes[process]}</option>)}
            </select>
          </label>
          <label className="field">
            <span>{t.fields.roast}</span>
            <select value={draft.bean.roast} onChange={(event) => onChange({ ...draft, bean: { ...draft.bean, roast: event.target.value as Recipe["bean"]["roast"] } })}>
              {roasts.map((roast) => <option key={roast} value={roast}>{t.roasts[roast]}</option>)}
            </select>
          </label>
          <div className="field wide">
            <span>{t.fields.notes}</span>
            {draft.bean.tastingNotes.map((note, index) => (
              <div className="note-row" key={index}>
                <input value={note.zh} aria-label={`${t.fields.notes} zh ${index + 1}`} onChange={(event) => {
                  const tastingNotes = draft.bean.tastingNotes.slice();
                  tastingNotes[index] = { ...note, zh: event.target.value };
                  onChange({ ...draft, bean: { ...draft.bean, tastingNotes } });
                }} />
                <input value={note.en} aria-label={`${t.fields.notes} en ${index + 1}`} onChange={(event) => {
                  const tastingNotes = draft.bean.tastingNotes.slice();
                  tastingNotes[index] = { ...note, en: event.target.value };
                  onChange({ ...draft, bean: { ...draft.bean, tastingNotes } });
                }} />
                <button type="button" className="btn-quiet" disabled={draft.bean.tastingNotes.length === 1} onClick={() => {
                  onChange({ ...draft, bean: { ...draft.bean, tastingNotes: draft.bean.tastingNotes.filter((_, item) => item !== index) } });
                }}>{t.recipe.removePour}</button>
              </div>
            ))}
            <button type="button" className="btn-quiet" disabled={draft.bean.tastingNotes.length >= 6} onClick={() => onChange({ ...draft, bean: { ...draft.bean, tastingNotes: [...draft.bean.tastingNotes, { zh: "风味", en: "note" }] } })}>
              {locale === "zh" ? "加一条笔记" : "Add a note"}
            </button>
          </div>
        </div>
      </section>

      <section className="panel panel-brew">
        <h2>{t.recipe.sections.brew}</h2>
        <div className="dials">
          <Stepper label={t.fields.dose} value={draft.brew.doseG} step={0.5} onChange={(doseG) => onChange({ ...draft, brew: { ...draft.brew, doseG } })} />
          <Stepper label={t.fields.ratio} value={draft.brew.ratio} step={0.5} onChange={(ratio) => onChange({ ...draft, brew: { ...draft.brew, ratio } })} />
          <Stepper label={t.fields.grind} value={draft.brew.grindSetting} step={1} onChange={(grindSetting) => onChange({ ...draft, brew: { ...draft.brew, grindSetting } })} />
          <Stepper label={t.fields.rpm} value={draft.brew.grinderRpm} step={10} onChange={(grinderRpm) => onChange({ ...draft, brew: { ...draft.brew, grinderRpm } })} />
        </div>
        <label className="field" style={{ marginTop: "0.8rem", maxWidth: 220 }}>
          <span>{t.fields.vessel}</span>
          <select value={draft.brew.vessel} onChange={(event) => onChange({ ...draft, brew: { ...draft.brew, vessel: event.target.value as Recipe["brew"]["vessel"] } })}>
            {vessels.map((vessel) => <option key={vessel} value={vessel}>{t.vessels[vessel]}</option>)}
          </select>
        </label>
      </section>

      <section className="panel panel-pours">
        <h2>{t.recipe.sections.pours}</h2>
        <div className="balance">
          <div><span className="muted">{t.recipe.waterTarget}</span><b>{formatGrams(balance.target)} g</b></div>
          <div><span className="muted">{t.recipe.waterSum}</span><b>{formatGrams(balance.sum)} g</b></div>
          <div><span className="muted">{t.recipe.waterDelta}</span><b className={aligned ? "ok" : "bad"}>{balance.delta > 0 ? "+" : ""}{formatGrams(balance.delta)} g</b></div>
        </div>
        <div className="inline-actions">
          <button type="button" className="btn-quiet" onClick={() => {
            const next = pushDeltaToLast(draft);
            if (next.ok) onChange(next.recipe);
          }}>{t.recipe.pushDelta}</button>
          <button type="button" className="btn-quiet" onClick={() => onChange(distributeWater(draft))}>{t.recipe.redistribute}</button>
          <button type="button" className="btn-quiet" disabled={draft.pours.length >= 8} onClick={() => onChange(addPour(draft))}>{t.recipe.addPour}</button>
        </div>
        {draft.pours.map((pour, index) => {
          const share = Math.max(12, Math.round(((Number.isFinite(pour.waterG) ? pour.waterG : 0) / (balance.sum || 1)) * 100));
          return (
            <article className="pour-card" key={index}>
              <div className="pour-meter" style={{ background: temperatureColor(pour.temperatureC) }} aria-hidden="true">
                <span style={{ height: `${share}%` }} />
              </div>
              <div>
                <header>
                  <strong>{String(index + 1).padStart(2, "0")} {index === 0 ? t.recipe.bloom : `${t.recipe.pour} ${index}`}</strong>
                  {index > 0 ? (
                    <button type="button" className="btn-text" onClick={() => onChange(removePour(draft, index))}>{t.recipe.removePour}</button>
                  ) : null}
                </header>
                <div className="pour-fields">
                  <Stepper label={t.fields.water} value={pour.waterG} step={1} onChange={(waterG) => setPour(index, { waterG })} />
                  <Stepper label={t.fields.temp} value={pour.temperatureC} step={1} onChange={(temperatureC) => setPour(index, { temperatureC })} />
                  <Stepper label={t.fields.flow} value={pour.flowMlPerS} step={0.1} onChange={(flowMlPerS) => setPour(index, { flowMlPerS })} />
                  <Stepper label={t.fields.pause} value={pour.pauseAfterS} step={5} onChange={(pauseAfterS) => setPour(index, { pauseAfterS: Math.max(0, pauseAfterS) })} />
                </div>
                <div className="pattern-seg" role="group" aria-label={t.fields.pattern}>
                  {patterns.map((pattern) => (
                    <button key={pattern} type="button" className="chip" aria-pressed={pour.pattern === pattern} onClick={() => setPour(index, { pattern })}>
                      {t.patterns[pattern]}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
        <FieldError path="pours" issues={issues} locale={locale} />
      </section>
    </div>
  );
}

function Stepper({
  label,
  value,
  step,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="stepper">
      <span>{label}</span>
      <span className="stepper-row">
        <button type="button" aria-label={`${label} −`} onClick={() => onChange(round1((Number.isFinite(value) ? value : 0) - step))}>
          −
        </button>
        <input className="num" inputMode="decimal" value={num(value)} onChange={(event) => onChange(parseNum(event.target.value))} />
        <button type="button" aria-label={`${label} +`} onClick={() => onChange(round1((Number.isFinite(value) ? value : 0) + step))}>
          +
        </button>
      </span>
    </label>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function FieldError({ path, issues, locale }: { path: string; issues: RecipeIssue[]; locale: Locale }) {
  const message = issueText(issues, path, locale);
  if (!message) return null;
  return <span className="field-error">{message}</span>;
}
