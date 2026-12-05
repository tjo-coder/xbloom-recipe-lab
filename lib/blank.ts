import { createId } from "./format";
import { RECIPE_SCHEMA_ID, RECIPE_SCHEMA_VERSION, type Recipe } from "./schema";

export function createBlankRecipe(now = new Date().toISOString()): Recipe {
  return {
    schema: RECIPE_SCHEMA_ID,
    schemaVersion: RECIPE_SCHEMA_VERSION,
    id: createId("recipe"),
    meta: {
      name: { zh: "未命名配方", en: "Untitled recipe" },
      author: "Recipe Lab",
      createdAt: now,
      updatedAt: now,
      sample: false,
      intent: "balance",
      tags: ["draft"],
      story: {
        zh: "从一张空白实验卡开始。改完 Dose、Grind 和每一注，再保存。",
        en: "A blank bench card. Adjust Dose, Grind, and each pour, then save.",
      },
    },
    bean: {
      name: { zh: "未填写豆子", en: "Unspecified bean" },
      country: { zh: "未填写", en: "Unspecified" },
      region: { zh: "未填写", en: "Unspecified" },
      station: "",
      producer: "",
      variety: "Unknown",
      process: "washed",
      roast: "medium-light",
      elevationM: 0,
      tastingNotes: [{ zh: "待杯测", en: "to be cupped" }],
    },
    brew: { vessel: "omni", doseG: 15, ratio: 16, grindSetting: 40, grinderRpm: 90 },
    pours: [
      { role: "bloom", waterG: 45, temperatureC: 92, flowMlPerS: 3.2, pattern: "spiral", pauseAfterS: 35 },
      { role: "pour", waterG: 105, temperatureC: 92, flowMlPerS: 3.3, pattern: "spiral", pauseAfterS: 10 },
      { role: "pour", waterG: 90, temperatureC: 90, flowMlPerS: 3.2, pattern: "center", pauseAfterS: 0 },
    ],
  };
}

export function duplicateRecipe(recipe: Recipe, now = new Date().toISOString()): Recipe {
  const zh = recipe.meta.name.zh.slice(0, 76);
  const en = recipe.meta.name.en.slice(0, 74);
  return {
    ...structuredClone(recipe),
    id: createId("recipe"),
    meta: {
      ...recipe.meta,
      name: { zh: `${zh} 副本`, en: `${en} copy` },
      sample: false,
      createdAt: now,
      updatedAt: now,
    },
  };
}
