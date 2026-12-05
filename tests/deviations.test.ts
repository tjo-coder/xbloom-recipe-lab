import { describe, expect, it } from "vitest";
import { compileProfile } from "../lib/compile";
import { round1, targetWaterG } from "../lib/format";
import { validateRecipe, type Recipe } from "../lib/schema";
import { seedRecipes } from "../lib/seed";
import recipeSchema from "../schema/recipe-v1.schema.json";

/**
 * xbloom-ble 2.3.0 validate() bounds, recorded here so the lab format can
 * differ on purpose. This file does not change those lab limits.
 *
 * Machine: dose_g 1–18; grind 0 or 1–80; stage_temps 40–130 (default 110/90);
 * at least 2 pours; pour ml 1–4000; temp_c 40–95; rpm 60–120 or 0 for center;
 * flow_ml_s 3.0–3.5; pause_s 0–255; patterns spiral, ring, center;
 * agitation true only with spiral. Metadata (dripper, kind, water_ml,
 * hot_water_ml, ice_g, time, note, per-pour label) is not a machine field.
 * Iced-coffee fields are deferred and are not part of this lab document.
 */

function keysUnder(value: unknown, found: Set<string>) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) keysUnder(item, found);
    return;
  }
  const record = value as Record<string, unknown>;
  if (record.properties && typeof record.properties === "object" && !Array.isArray(record.properties)) {
    for (const key of Object.keys(record.properties)) found.add(key);
  }
  for (const child of Object.values(record)) keysUnder(child, found);
}

function withWater(recipe: Recipe, doseG: number, ratio: number): Recipe {
  const next = structuredClone(recipe);
  next.brew.doseG = doseG;
  next.brew.ratio = ratio;
  const target = targetWaterG(doseG, ratio);
  const bloom = round1(Math.min(45, target / 2));
  next.pours = [
    { ...next.pours[0], role: "bloom", waterG: bloom },
    { ...next.pours[1], role: "pour", waterG: round1(target - bloom) },
  ];
  return next;
}

describe("lab format deviations from xbloom-ble 2.3.0", () => {
  it("keeps Nara's revised samples and does not add iced-coffee fields", () => {
    const huila = seedRecipes.find((recipe) => recipe.id === "sample-huila-descend");
    expect(huila?.pours.map((pour) => pour.waterG)).toEqual([45, 62.5, 62.5, 62.5]);
    expect(seedRecipes.some((recipe) => recipe.id === "sample-boquete-gesha")).toBe(true);
    expect(seedRecipes.some((recipe) => recipe.id === "sample-gesha-tea")).toBe(false);

    const names = new Set<string>();
    keysUnder(recipeSchema, names);
    for (const absent of ["ice_g", "hot_water_ml", "water_ml", "stage_temps", "agitation", "dripper", "dose_g", "label"]) {
      expect(names.has(absent)).toBe(false);
    }
    expect(recipeSchema.$defs.pour.properties.pattern.enum).toEqual(["center", "spiral", "circular"]);
    expect(recipeSchema.$defs.brew.properties.doseG).toMatchObject({ minimum: 8, maximum: 22 });
    expect(recipeSchema.$defs.brew.properties.grindSetting).toMatchObject({ minimum: 1, maximum: 80 });
    expect(recipeSchema.$defs.pour.properties.temperatureC).toMatchObject({ minimum: 40, maximum: 98 });
    expect(recipeSchema.$defs.pour.properties.flowMlPerS).toMatchObject({ minimum: 2, maximum: 6 });
    expect(recipeSchema.$defs.pour.properties.pauseAfterS).toMatchObject({ minimum: 0, maximum: 90 });
    expect(recipeSchema.$defs.pour.properties.waterG).toMatchObject({ maximum: 400 });
  });

  it("accepts lab values the machine validator would reject, and rejects values the lab chose to exclude", () => {
    expect(validateRecipe(withWater(seedRecipes[0], 19, 15)).ok).toBe(true);
    expect(validateRecipe(withWater(seedRecipes[0], 22, 13)).ok).toBe(true);
    expect(validateRecipe(withWater(seedRecipes[0], 7, 15)).ok).toBe(false);

    const hot = structuredClone(seedRecipes[0]);
    hot.pours[0].temperatureC = 96;
    expect(validateRecipe(hot).ok).toBe(true);
    hot.pours[0].temperatureC = 99;
    expect(validateRecipe(hot).ok).toBe(false);

    const flow = structuredClone(seedRecipes[0]);
    flow.pours[0].flowMlPerS = 4.5;
    expect(validateRecipe(flow).ok).toBe(true);
    flow.pours[0].flowMlPerS = 1.5;
    expect(validateRecipe(flow).ok).toBe(false);

    const preground = structuredClone(seedRecipes[0]);
    preground.brew.grindSetting = 0;
    expect(validateRecipe(preground).ok).toBe(false);

    const pause = structuredClone(seedRecipes[0]);
    pause.pours[0].pauseAfterS = 100;
    expect(validateRecipe(pause).ok).toBe(false);

    const ring = structuredClone(seedRecipes[0]);
    (ring.pours[0] as { pattern: string }).pattern = "ring";
    expect(validateRecipe(ring).ok).toBe(false);

    const iced = structuredClone(seedRecipes[0]) as Recipe & { ice_g?: number };
    iced.ice_g = 80;
    expect(validateRecipe(iced).ok).toBe(false);

    const onePour = withWater(seedRecipes[0], 15, 16);
    onePour.pours = [{ ...onePour.pours[0], role: "bloom", waterG: targetWaterG(15, 16) }];
    expect(validateRecipe(onePour).ok).toBe(true);
  });

  it("exports the lab profile shape and leaves machine-only fields out", async () => {
    const profile = await compileProfile(seedRecipes[0], "2026-12-05T00:00:00.000Z");
    expect(Object.keys(profile).sort()).toEqual(
      [
        "checksumSha256",
        "compiledAt",
        "disclaimer",
        "format",
        "formatVersion",
        "parameters",
        "source",
        "stages",
        "totals",
        "warnings",
      ].sort(),
    );
    expect(Object.keys(profile.parameters).sort()).toEqual(
      ["doseG", "grindSetting", "grinderRpm", "ratio", "vessel", "waterG"].sort(),
    );
    expect(Object.keys(profile.stages[0]).sort()).toEqual(
      ["durationS", "flowMlPerS", "index", "kind", "pattern", "pauseAfterS", "startOffsetS", "temperatureC", "volumeMl"].sort(),
    );
    expect(profile.stages.some((stage) => stage.pattern === "circular")).toBe(true);
    expect(profile.stages[0].kind).toBe("bloom");
    const serialized = JSON.stringify(profile);
    for (const absent of ["ice_g", "hot_water_ml", "stage_temps", "agitation", "\"ring\"", "dose_g"]) {
      expect(serialized).not.toContain(absent);
    }
  });
});
