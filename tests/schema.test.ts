import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compileProfile } from "../lib/compile";
import { round1 } from "../lib/format";
import { seedRecipes } from "../lib/seed";
import { validateRecipe } from "../lib/schema";
import recipeSchema from "../schema/recipe-v1.schema.json";
import profileSchema from "../schema/profile-v1.schema.json";

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateRecipeDocument = ajv.compile(recipeSchema);
const validateProfileDocument = ajv.compile(profileSchema);

describe("recipe schema", () => {
  it("accepts every sample with zod and the published JSON schema", () => {
    expect(seedRecipes.length).toBeGreaterThanOrEqual(5);
    expect(seedRecipes.length).toBeLessThanOrEqual(8);
    for (const recipe of seedRecipes) {
      expect(recipe.meta.sample).toBe(true);
      const parsed = validateRecipe(recipe);
      expect(parsed.ok, recipe.id).toBe(true);
      expect(validateRecipeDocument(recipe), `${recipe.id} ${JSON.stringify(validateRecipeDocument.errors)}`).toBe(true);
    }
  });

  it("rejects a pour total that misses the ratio target", () => {
    const recipe = structuredClone(seedRecipes[0]);
    recipe.pours[1].waterG = 10;
    const parsed = validateRecipe(recipe);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.issues.some((issue) => issue.path === "pours")).toBe(true);
  });

  it("rejects a missing bloom", () => {
    const recipe = structuredClone(seedRecipes[0]);
    recipe.pours[0].role = "pour";
    const parsed = validateRecipe(recipe);
    expect(parsed.ok).toBe(false);
  });

  it("compiles every sample into a profile document", async () => {
    for (const recipe of seedRecipes) {
      const profile = await compileProfile(recipe, "2026-12-05T00:00:00.000Z");
      expect(profile.disclaimer.toLowerCase()).toContain("not an xbloom device protocol");
      expect(profile.disclaimer.toLowerCase()).toContain("must not be sent");
      expect(profile.stages[0].kind).toBe("bloom");
      expect(profile.warnings).toEqual([]);
      expect(validateProfileDocument(profile), JSON.stringify(validateProfileDocument.errors)).toBe(true);
      const again = await compileProfile(recipe, "2026-01-01T00:00:00.000Z");
      expect(again.checksumSha256).toBe(profile.checksumSha256);
      const last = profile.stages[profile.stages.length - 1];
      expect(profile.totals.estimatedTimeS).toBe(round1(last.startOffsetS + last.durationS + last.pauseAfterS));
    }
  });

  it("rejects a bloom after the first stage in zod and the published schema", () => {
    const recipe = structuredClone(seedRecipes[0]);
    recipe.pours[1].role = "bloom";
    expect(validateRecipe(recipe).ok).toBe(false);
    expect(validateRecipeDocument(recipe)).toBe(false);
  });

  it("warns when a lab value leaves the commonly published hardware band", async () => {
    const recipe = structuredClone(seedRecipes[0]);
    recipe.brew.grindSetting = 12;
    recipe.pours[0].flowMlPerS = 4.5;
    recipe.pours = recipe.pours.map((pour) => ({ ...pour }));
    const water = recipe.pours.reduce((sum, pour) => sum + pour.waterG, 0);
    recipe.pours[0].flowMlPerS = 4.5;
    expect(water).toBeGreaterThan(0);
    const parsed = validateRecipe(recipe);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const profile = await compileProfile(parsed.recipe, "2026-12-05T00:00:00.000Z");
    expect(profile.warnings.map((warning) => warning.code)).toEqual(
      expect.arrayContaining(["grind-outside-filter-band", "flow-outside-studio-band"]),
    );
  });
});

describe("published schema files", () => {
  it("are the files on disk", () => {
    const disk = JSON.parse(readFileSync(new URL("../schema/recipe-v1.schema.json", import.meta.url), "utf8"));
    expect(disk.properties.schemaVersion.const).toBe("1.0.0");
  });
});
