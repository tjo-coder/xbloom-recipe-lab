import { describe, expect, it } from "vitest";
import { createBlankRecipe } from "../lib/blank";
import { deleteRecipe, emptyStore, mergeLibrary, resetSample, upsertRecipe } from "../lib/library";
import { addPour, pushDeltaToLast } from "../lib/pours";
import { seedRecipes } from "../lib/seed";
import { validateRecipe } from "../lib/schema";

describe("library store", () => {
  it("overrides a sample without dropping the others", () => {
    const edited = structuredClone(seedRecipes[0]);
    edited.brew.doseG = 16;
    edited.brew.ratio = 15;
    edited.pours = [
      { role: "bloom", waterG: 48, temperatureC: 93, flowMlPerS: 3.2, pattern: "spiral", pauseAfterS: 40 },
      { role: "pour", waterG: 192, temperatureC: 92, flowMlPerS: 3.4, pattern: "spiral", pauseAfterS: 0 },
    ];
    expect(validateRecipe(edited).ok).toBe(true);
    const store = upsertRecipe(emptyStore(), seedRecipes, edited);
    const merged = mergeLibrary(seedRecipes, store);
    expect(merged.dropped).toBe(0);
    expect(merged.recipes).toHaveLength(seedRecipes.length);
    expect(merged.recipes[0].brew.doseG).toBe(16);
  });

  it("hides a deleted sample and can restore it", () => {
    const deleted = deleteRecipe(emptyStore(), seedRecipes, seedRecipes[0].id);
    expect(mergeLibrary(seedRecipes, deleted).recipes.some((recipe) => recipe.id === seedRecipes[0].id)).toBe(false);
    const restored = resetSample(deleted, seedRecipes[0].id);
    expect(mergeLibrary(seedRecipes, restored).recipes[0].id).toBe(seedRecipes[0].id);
  });

  it("keeps a created recipe and drops an invalid document", () => {
    const blank = createBlankRecipe("2026-12-05T00:00:00.000Z");
    const store = upsertRecipe(emptyStore(), seedRecipes, blank);
    store.created.push({ id: "not-a-recipe" });
    const merged = mergeLibrary(seedRecipes, store);
    expect(merged.recipes.some((recipe) => recipe.id === blank.id)).toBe(true);
    expect(merged.dropped).toBe(1);
  });
});

describe("pour helpers", () => {
  it("adds a pour and keeps the water target", () => {
    const next = addPour(seedRecipes[0]);
    expect(next.pours).toHaveLength(seedRecipes[0].pours.length + 1);
    expect(validateRecipe(next).ok).toBe(true);
  });

  it("pushes a dose change into the last pour", () => {
    const recipe = structuredClone(seedRecipes[5]);
    recipe.brew.doseG = 16;
    const fixed = pushDeltaToLast(recipe);
    expect(fixed.ok).toBe(true);
    expect(validateRecipe(fixed.recipe).ok).toBe(true);
  });
});
