"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { estimateSeconds, formatClock, formatGrams, targetWaterG } from "@/lib/format";
import { text } from "@/lib/i18n";
import type { Recipe } from "@/lib/schema";
import { useLab } from "./lab-context";
import { PourTimeline } from "./pour-timeline";

function rows(a: Recipe, b: Recipe, copy: ReturnType<typeof useLab>["t"]) {
  const peak = (recipe: Recipe) => Math.max(...recipe.pours.map((pour) => pour.temperatureC));
  const pairs: Array<[string, string, string]> = [
    [copy.diff.dose, `${formatGrams(a.brew.doseG)} g`, `${formatGrams(b.brew.doseG)} g`],
    [copy.diff.ratio, `1:${a.brew.ratio}`, `1:${b.brew.ratio}`],
    [copy.diff.water, `${formatGrams(targetWaterG(a.brew.doseG, a.brew.ratio))} g`, `${formatGrams(targetWaterG(b.brew.doseG, b.brew.ratio))} g`],
    [copy.diff.grind, String(a.brew.grindSetting), String(b.brew.grindSetting)],
    [copy.diff.rpm, String(a.brew.grinderRpm), String(b.brew.grinderRpm)],
    [copy.diff.vessel, copy.vessels[a.brew.vessel], copy.vessels[b.brew.vessel]],
    [copy.diff.roast, copy.roasts[a.bean.roast], copy.roasts[b.bean.roast]],
    [copy.diff.process, copy.processes[a.bean.process], copy.processes[b.bean.process]],
    [copy.diff.intent, copy.intents[a.meta.intent], copy.intents[b.meta.intent]],
    [copy.diff.pours, String(a.pours.length), String(b.pours.length)],
    [copy.diff.peak, `${peak(a)}°C`, `${peak(b)}°C`],
    [copy.diff.time, formatClock(estimateSeconds(a.pours)), formatClock(estimateSeconds(b.pours))],
  ];
  return pairs.map(([label, left, right]) => ({ label, left, right, changed: left !== right }));
}

export function CompareView() {
  const { locale, recipes, t } = useLab();
  const params = useSearchParams();
  const router = useRouter();
  const fallbackA = recipes[0]?.id ?? "";
  const fallbackB = recipes[1]?.id ?? fallbackA;
  const aId = params.get("a") || fallbackA;
  const bId = params.get("b") || fallbackB;
  const a = recipes.find((recipe) => recipe.id === aId) ?? recipes[0];
  const b = recipes.find((recipe) => recipe.id === bId) ?? recipes[1] ?? recipes[0];
  const diff = useMemo(() => (a && b ? rows(a, b, t) : []), [a, b, t]);

  function setSide(key: "a" | "b", id: string) {
    const next = new URLSearchParams(params.toString());
    next.set("a", key === "a" ? id : a?.id ?? "");
    next.set("b", key === "b" ? id : b?.id ?? "");
    router.replace(`/compare?${next.toString()}`);
  }

  if (!a || !b) return <main className="page"><p className="muted">{t.library.empty}</p></main>;

  return (
    <main className="page">
      <p className="kicker">{t.compare.kicker}</p>
      <h1 className="display">{t.compare.title}</h1>
      <p className="lede">{t.compare.lede}</p>
      <div className="compare-grid" style={{ marginTop: "1.2rem" }}>
        {(["a", "b"] as const).map((side) => {
          const recipe = side === "a" ? a : b;
          return (
            <section className="panel" key={side}>
              <h2>{side === "a" ? t.compare.a : t.compare.b}</h2>
              <select value={recipe.id} onChange={(event) => setSide(side, event.target.value)}>
                {recipes.map((item) => (
                  <option key={item.id} value={item.id}>{text(locale, item.meta.name)}</option>
                ))}
              </select>
              <h3 className="story" style={{ margin: "0.8rem 0 0.3rem" }}>{text(locale, recipe.meta.name)}</h3>
              <p className="muted">{text(locale, recipe.bean.country)} · {text(locale, recipe.bean.region)} · {t.roasts[recipe.bean.roast]}</p>
              <PourTimeline pours={recipe.pours} compact />
            </section>
          );
        })}
      </div>
      <section className="panel" style={{ marginTop: "0.9rem" }}>
        <table className="diff">
          <thead>
            <tr>
              <th></th>
              <th>{text(locale, a.meta.name)}</th>
              <th>{text(locale, b.meta.name)}</th>
            </tr>
          </thead>
          <tbody>
            {diff.map((row) => (
              <tr key={row.label} className={row.changed ? "changed" : undefined}>
                <th>{row.label}</th>
                <td className="mono">{row.left}</td>
                <td className="mono">{row.right}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
