import { pourWaterSum, round1, targetWaterG } from "./format";
import type { Pour, Recipe } from "./schema";

export function withPours(recipe: Recipe, pours: Pour[]): Recipe {
  return { ...recipe, pours };
}

export function distributeWater(recipe: Recipe): Recipe {
  const target = targetWaterG(recipe.brew.doseG, recipe.brew.ratio);
  const sum = recipe.pours.reduce((total, pour) => total + (Number.isFinite(pour.waterG) ? pour.waterG : 0), 0);
  if (sum <= 0 || recipe.pours.length === 0) return recipe;
  const scaled = recipe.pours.map((pour) => ({
    ...pour,
    waterG: round1((pour.waterG / sum) * target),
  }));
  const drift = round1(target - pourWaterSum(scaled));
  const last = scaled.length - 1;
  scaled[last] = { ...scaled[last], waterG: round1(scaled[last].waterG + drift) };
  return withPours(recipe, scaled);
}

export function pushDeltaToLast(recipe: Recipe): { recipe: Recipe; ok: boolean } {
  if (recipe.pours.length === 0) return { recipe, ok: false };
  const target = targetWaterG(recipe.brew.doseG, recipe.brew.ratio);
  const sum = pourWaterSum(recipe.pours);
  const last = recipe.pours[recipe.pours.length - 1];
  const next = round1(last.waterG + (target - sum));
  if (!Number.isFinite(next) || next <= 0) return { recipe, ok: false };
  const pours = recipe.pours.slice();
  pours[pours.length - 1] = { ...last, waterG: next };
  return { recipe: withPours(recipe, pours), ok: true };
}

export function addPour(recipe: Recipe): Recipe {
  const previous = recipe.pours[recipe.pours.length - 1];
  const pours: Pour[] = [
    ...recipe.pours,
    {
      role: "pour",
      waterG: Math.max(previous?.waterG ?? 40, 1),
      temperatureC: previous?.temperatureC ?? 92,
      flowMlPerS: previous?.flowMlPerS ?? 3.2,
      pattern: previous?.pattern ?? "spiral",
      pauseAfterS: 0,
    },
  ];
  return distributeWater(withPours(recipe, pours));
}

export function removePour(recipe: Recipe, index: number): Recipe {
  if (index <= 0 || index >= recipe.pours.length) return recipe;
  const pours = recipe.pours.filter((_, item) => item !== index);
  return distributeWater(withPours(recipe, pours));
}
