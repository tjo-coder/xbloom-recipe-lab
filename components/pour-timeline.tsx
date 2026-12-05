"use client";

import { estimateSeconds, formatClock, formatGrams } from "@/lib/format";
import { text } from "@/lib/i18n";
import type { Pour } from "@/lib/schema";
import { useLab } from "./lab-context";

export function temperatureColor(celsius: number): string {
  const t = Math.min(1, Math.max(0, (celsius - 80) / 16));
  const cool = [110, 143, 154];
  const hot = [196, 92, 40];
  const mix = cool.map((channel, index) => Math.round(channel + (hot[index] - channel) * t));
  return `rgb(${mix[0]} ${mix[1]} ${mix[2]})`;
}

export function PourTimeline({ pours, compact = false }: { pours: Pour[]; compact?: boolean }) {
  const { locale, t } = useLab();
  const total = pours.reduce((sum, pour) => sum + (Number.isFinite(pour.waterG) ? pour.waterG : 0), 0) || 1;
  if (compact) {
    return (
      <ol className="pour-rows" aria-label={locale === "zh" ? "注水结构" : "Pour structure"}>
        {pours.map((pour, index) => (
          <li className="pour-row" key={`${pour.role}-${index}`}>
            <span className="pour-swatch" style={{ background: temperatureColor(pour.temperatureC), width: `${Math.max(18, (pour.waterG / total) * 72)}px` }} />
            <span>
              <b>{String(index + 1).padStart(2, "0")} {pour.role === "bloom" ? t.recipe.bloom : `${t.recipe.pour} ${index}`}</b>
              <span className="mono"> {formatGrams(pour.waterG)} g · {pour.temperatureC}°C · {t.patterns[pour.pattern]} · {pour.flowMlPerS} ml/s · {pour.pauseAfterS}s</span>
            </span>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className="timeline" aria-label={locale === "zh" ? "注水结构" : "Pour structure"}>
      {pours.map((pour, index) => (
        <article key={`${pour.role}-${index}`} className="stage" style={{ flexGrow: Math.max(pour.waterG, 1) }}>
          <div
            className="bar"
            style={{
              background: temperatureColor(pour.temperatureC),
              height: `${48 + (pour.waterG / total) * 84}px`,
            }}
          />
          <b>{String(index + 1).padStart(2, "0")} {pour.role === "bloom" ? t.recipe.bloom : `${t.recipe.pour} ${index}`}</b>
          <strong>{formatGrams(pour.waterG)} g</strong>
          <p>
            {pour.temperatureC}°C · {t.patterns[pour.pattern]} · {pour.flowMlPerS} ml/s
          </p>
          <p>
            {t.recipe.pause} {pour.pauseAfterS}s
          </p>
        </article>
      ))}
      <article className="stage" style={{ flexGrow: 0.6 }}>
        <b>{locale === "zh" ? "预计" : "Time"}</b>
        <strong>{formatClock(estimateSeconds(pours))}</strong>
        <p>{formatGrams(total)} g</p>
      </article>
    </div>
  );
}

export function MiniTimeline({ pours }: { pours: Pour[] }) {
  const total = pours.reduce((sum, pour) => sum + pour.waterG, 0) || 1;
  return (
    <div className="mini-bar" aria-hidden="true">
      {pours.map((pour, index) => (
        <span key={index} style={{ flexGrow: pour.waterG / total, background: temperatureColor(pour.temperatureC) }} />
      ))}
    </div>
  );
}

export function localizedName(locale: "zh" | "en", value: { zh: string; en: string }) {
  return text(locale, value);
}
