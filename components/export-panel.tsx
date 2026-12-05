"use client";

import { useEffect, useState } from "react";
import { compileProfile, type LabProfile } from "@/lib/compile";
import { copyText, downloadJson } from "@/lib/download";
import { validateRecipe, type Recipe } from "@/lib/schema";
import { useLab } from "./lab-context";

export function ExportPanel({ recipe }: { recipe: Recipe }) {
  const { t } = useLab();
  const [profile, setProfile] = useState<LabProfile | null>(null);
  const [copied, setCopied] = useState("");
  const valid = validateRecipe(recipe);

  useEffect(() => {
    let cancelled = false;
    if (!valid.ok) {
      setProfile(null);
      return;
    }
    void compileProfile(valid.recipe).then((next) => {
      if (!cancelled) setProfile(next);
    });
    return () => {
      cancelled = true;
    };
  }, [recipe, valid.ok]);

  async function copy(label: string, value: unknown) {
    await copyText(JSON.stringify(value, null, 2));
    setCopied(label);
    window.setTimeout(() => setCopied(""), 1600);
  }

  return (
    <section className="panel">
      <h2>{t.recipe.export}</h2>
      <p className="story">{t.recipe.exportTitle}</p>
      <p className="muted">{t.recipe.exportBody}</p>
      {valid.ok && profile ? (
        <>
          <p className={profile.warnings.length ? "banner warn" : "banner"}>{profile.warnings.length ? t.recipe.hint : t.recipe.clean}</p>
          {profile.warnings.length > 0 ? (
            <ul>
              {profile.warnings.map((warning, index) => (
                <li key={`${warning.code}-${index}`}>{t.warnings[warning.code]}</li>
              ))}
            </ul>
          ) : null}
          <p className="mono muted">{profile.checksumSha256.slice(0, 12)} · {profile.format} {profile.formatVersion}</p>
          <div className="inline-actions">
            <button type="button" className="btn" onClick={() => downloadJson(`${recipe.id}.profile.json`, profile)}>
              {t.recipe.download} {t.recipe.profileJson}
            </button>
            <button type="button" className="btn-quiet" onClick={() => downloadJson(`${recipe.id}.recipe.json`, valid.recipe)}>
              {t.recipe.download} {t.recipe.recipeJson}
            </button>
            <button type="button" className="btn-quiet" onClick={() => void copy("profile", profile)}>
              {copied === "profile" ? t.recipe.copied : `${t.recipe.copy} profile`}
            </button>
          </div>
          <details className="json-fold">
            <summary>{t.recipe.showJson}</summary>
            <pre className="pre">{JSON.stringify(profile, null, 2)}</pre>
          </details>
        </>
      ) : (
        <p className="banner warn">{t.recipe.exportBlocked}</p>
      )}
    </section>
  );
}
