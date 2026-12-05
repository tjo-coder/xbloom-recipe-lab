"use client";

import { useEffect, useState } from "react";
import { compileProfile, type LabProfile } from "@/lib/compile";
import { downloadJson } from "@/lib/download";
import { seedRecipes } from "@/lib/seed";
import profileSchema from "@/schema/profile-v1.schema.json";
import recipeSchema from "@/schema/recipe-v1.schema.json";
import { useLab } from "./lab-context";

export function SchemaView() {
  const { t } = useLab();
  const [profile, setProfile] = useState<LabProfile | null>(null);
  const sample = seedRecipes[0];

  useEffect(() => {
    let cancelled = false;
    void compileProfile(sample, "2026-12-05T00:00:00.000Z").then((next) => {
      if (!cancelled) setProfile(next);
    });
    return () => {
      cancelled = true;
    };
  }, [sample]);

  return (
    <main className="page">
      <p className="kicker">{t.schemaPage.kicker}</p>
      <h1 className="display">{t.schemaPage.title}</h1>
      <p className="lede">{t.schemaPage.lede}</p>
      <div className="bench" style={{ marginTop: "1.3rem" }}>
        <section className="panel">
          <h2>{t.schemaPage.rulesTitle}</h2>
          <ul className="rules">
            {t.schemaPage.rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
          <div className="inline-actions" style={{ marginTop: "1rem" }}>
            <button type="button" className="btn" onClick={() => downloadJson("xbloom-lab-recipe-v1.schema.json", recipeSchema)}>
              {t.schemaPage.downloadRecipe}
            </button>
            <button type="button" className="btn-quiet" onClick={() => downloadJson("xbloom-lab-profile-v1.schema.json", profileSchema)}>
              {t.schemaPage.downloadProfile}
            </button>
          </div>
        </section>
        <section className="panel">
          <h2>{t.schemaPage.recipe}</h2>
          <pre className="pre">{JSON.stringify(sample, null, 2)}</pre>
        </section>
      </div>
      <section className="panel" style={{ marginTop: "0.9rem" }}>
        <h2>{t.schemaPage.profile}</h2>
        <pre className="pre">{profile ? JSON.stringify(profile, null, 2) : "…"}</pre>
      </section>
    </main>
  );
}
