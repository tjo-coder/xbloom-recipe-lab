"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatGrams } from "@/lib/format";
import { text } from "@/lib/i18n";
import type { Intent, Recipe } from "@/lib/schema";
import { useLab } from "./lab-context";
import { MiniTimeline } from "./pour-timeline";

function haystack(recipe: Recipe) {
  return [
    recipe.meta.name.zh,
    recipe.meta.name.en,
    recipe.bean.name.zh,
    recipe.bean.name.en,
    recipe.bean.country.zh,
    recipe.bean.country.en,
    recipe.bean.region.zh,
    recipe.bean.region.en,
    recipe.bean.variety,
    recipe.meta.tags.join(" "),
    recipe.bean.tastingNotes.map((note) => `${note.zh} ${note.en}`).join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

export function LibraryView() {
  const { locale, recipes, restoreAllSamples, t } = useLab();
  const [query, setQuery] = useState("");
  const [intent, setIntent] = useState<Intent | "all">("all");
  const filtered = useMemo(
    () =>
      recipes.filter((recipe) => {
        const matchesIntent = intent === "all" || recipe.meta.intent === intent;
        const matchesQuery = haystack(recipe).includes(query.trim().toLowerCase());
        return matchesIntent && matchesQuery;
      }),
    [recipes, query, intent],
  );
  const custom = recipes.filter((recipe) => !recipe.meta.sample).sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt))[0];
  const featured = custom ?? recipes[0];

  return (
    <main className="page">
      <p className="kicker">
        {t.library.kicker} · {String(recipes.length).padStart(2, "0")}
      </p>
      <h1 className="display">{t.library.title}</h1>
      <section className="hero">
        <p className="lede">{t.library.lede}</p>
        {featured ? (
          <Link href={`/recipe/${featured.id}`} className="featured">
            <p className="kicker">{t.library.featured}</p>
            <h2>{text(locale, featured.meta.name)}</h2>
            <p className="notes">{text(locale, featured.meta.story)}</p>
            <MiniTimeline pours={featured.pours} />
          </Link>
        ) : null}
      </section>
      <div className="toolbar">
        <input className="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.library.search} aria-label={t.library.search} />
        <div className="chips" role="group">
          <button type="button" className="chip" aria-pressed={intent === "all"} onClick={() => setIntent("all")}>
            {t.library.all}
          </button>
          {(Object.keys(t.intents) as Intent[]).map((key) => (
            <button key={key} type="button" className="chip" aria-pressed={intent === key} onClick={() => setIntent(key)}>
              {t.intents[key]}
            </button>
          ))}
        </div>
        <Link className="btn" href="/recipe/new">
          {t.library.new}
        </Link>
        <button type="button" className="btn-quiet" onClick={restoreAllSamples}>
          {t.library.restore}
        </button>
      </div>
      {filtered.length === 0 ? <p className="muted">{t.library.empty}</p> : null}
      <section className="grid">
        {filtered.map((recipe, index) => (
          <Link key={recipe.id} href={`/recipe/${recipe.id}`} className="card">
            <div className="stripe" data-roast={recipe.bean.roast} />
            <div className="card-kicker">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <span>{text(locale, recipe.bean.country)}</span>
              {recipe.meta.sample ? <span className="pill">{t.recipe.sample}</span> : <span className="pill">{t.recipe.bench}</span>}
            </div>
            <h2>{text(locale, recipe.meta.name)}</h2>
            <p className="notes">{recipe.bean.tastingNotes.map((note) => text(locale, note)).join(" · ")}</p>
            <MiniTimeline pours={recipe.pours} />
            <dl className="spec-line">
              <div>
                <dt>Dose</dt>
                <dd>{formatGrams(recipe.brew.doseG)} g</dd>
              </div>
              <div>
                <dt>Ratio</dt>
                <dd>1:{recipe.brew.ratio}</dd>
              </div>
              <div>
                <dt>Grind</dt>
                <dd>{recipe.brew.grindSetting}</dd>
              </div>
              <div>
                <dt>RPM</dt>
                <dd>{recipe.brew.grinderRpm}</dd>
              </div>
            </dl>
          </Link>
        ))}
      </section>
    </main>
  );
}
