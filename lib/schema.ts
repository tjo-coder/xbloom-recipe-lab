import { z } from "zod";
import { pourWaterSum, round1, targetWaterG } from "./format";

export const RECIPE_SCHEMA_ID = "xbloom.lab.recipe";
export const RECIPE_SCHEMA_VERSION = "1.0.0";
export const PROFILE_FORMAT = "xbloom.lab.profile";
export const PROFILE_VERSION = "1.0.0";

export const PROFILE_DISCLAIMER =
  "xBloom Recipe Lab profile. This is a laboratory document for a future control layer. It is not an xBloom device protocol and must not be sent to a machine.";

export const intents = ["clarity", "sweetness", "body", "balance"] as const;
export const processes = ["washed", "natural", "honey", "pulped-natural", "wet-hulled", "anaerobic"] as const;
export const roasts = ["light", "medium-light", "medium", "medium-dark", "dark"] as const;
export const patterns = ["center", "spiral", "circular"] as const;
export const vessels = ["omni", "unspecified"] as const;
export const rpmSteps = [60, 70, 80, 90, 100, 110, 120] as const;

export const localizedSchema = z
  .object({
    zh: z.string().trim().min(1).max(80),
    en: z.string().trim().min(1).max(80),
  })
  .strict();

export const storySchema = z
  .object({
    zh: z.string().trim().min(1).max(500),
    en: z.string().trim().min(1).max(500),
  })
  .strict();

export const noteSchema = z
  .object({
    zh: z.string().trim().min(1).max(40),
    en: z.string().trim().min(1).max(40),
  })
  .strict();

export const pourSchema = z
  .object({
    role: z.enum(["bloom", "pour"]),
    waterG: z.number().gt(0).max(400),
    temperatureC: z.number().min(40).max(98),
    flowMlPerS: z.number().min(2).max(6),
    pattern: z.enum(patterns),
    pauseAfterS: z.number().min(0).max(90),
  })
  .strict();

export const recipeSchema = z
  .object({
    schema: z.literal(RECIPE_SCHEMA_ID),
    schemaVersion: z.literal(RECIPE_SCHEMA_VERSION),
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,70}$/),
    meta: z
      .object({
        name: localizedSchema,
        author: z.string().trim().min(1).max(80),
        createdAt: z.string().datetime({ offset: true }),
        updatedAt: z.string().datetime({ offset: true }),
        sample: z.boolean(),
        intent: z.enum(intents),
        tags: z.array(z.string().trim().min(1).max(24)).max(8),
        story: storySchema,
      })
      .strict(),
    bean: z
      .object({
        name: localizedSchema,
        country: localizedSchema,
        region: localizedSchema,
        station: z.string().trim().max(80),
        producer: z.string().trim().max(80),
        variety: z.string().trim().min(1).max(80),
        process: z.enum(processes),
        roast: z.enum(roasts),
        elevationM: z.number().int().min(0).max(2600),
        tastingNotes: z.array(noteSchema).min(1).max(6),
      })
      .strict(),
    brew: z
      .object({
        vessel: z.enum(vessels),
        doseG: z.number().min(8).max(22),
        ratio: z.number().min(13).max(18),
        grindSetting: z.number().int().min(1).max(80),
        grinderRpm: z.number().int(),
      })
      .strict(),
    pours: z.array(pourSchema).min(1).max(8),
  })
  .strict()
  .superRefine((recipe, ctx) => {
    if (recipe.pours[0]?.role !== "bloom") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pours", 0, "role"],
        message: "bloom",
      });
    }
    recipe.pours.forEach((pour, index) => {
      if (index > 0 && pour.role !== "pour") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pours", index, "role"],
          message: "pour-role",
        });
      }
    });
    if (!rpmSteps.includes(recipe.brew.grinderRpm as (typeof rpmSteps)[number])) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["brew", "grinderRpm"],
        message: "rpm",
      });
    }
    const target = targetWaterG(recipe.brew.doseG, recipe.brew.ratio);
    const sum = pourWaterSum(recipe.pours);
    if (Math.abs(sum - target) > 0.2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pours"],
        message: `water-sum:${target}:${sum}`,
      });
    }
  });

export type Recipe = z.infer<typeof recipeSchema>;
export type Pour = z.infer<typeof pourSchema>;
export type Intent = (typeof intents)[number];
export type Process = (typeof processes)[number];
export type Roast = (typeof roasts)[number];
export type Pattern = (typeof patterns)[number];
export type Vessel = (typeof vessels)[number];

export type RecipeIssue = {
  path: string;
  zh: string;
  en: string;
};

function fieldLabel(path: string): { zh: string; en: string } {
  const labels: Record<string, { zh: string; en: string }> = {
    id: { zh: "配方编号", en: "Recipe id" },
    "meta.name.zh": { zh: "配方名称（中文）", en: "Recipe name (Chinese)" },
    "meta.name.en": { zh: "配方名称（English）", en: "Recipe name (English)" },
    "meta.author": { zh: "作者", en: "Author" },
    "meta.story.zh": { zh: "配方说明（中文）", en: "Story (Chinese)" },
    "meta.story.en": { zh: "配方说明（English）", en: "Story (English)" },
    "bean.name.zh": { zh: "豆子名称（中文）", en: "Bean name (Chinese)" },
    "bean.name.en": { zh: "豆子名称（English）", en: "Bean name (English)" },
    "bean.country.zh": { zh: "产国（中文）", en: "Country (Chinese)" },
    "bean.country.en": { zh: "产国（English）", en: "Country (English)" },
    "bean.region.zh": { zh: "产区（中文）", en: "Region (Chinese)" },
    "bean.region.en": { zh: "产区（English）", en: "Region (English)" },
    "bean.variety": { zh: "品种", en: "Variety" },
    "brew.doseG": { zh: "剂量 Dose", en: "Dose" },
    "brew.ratio": { zh: "粉水比 Ratio", en: "Ratio" },
    "brew.grindSetting": { zh: "研磨 Grind", en: "Grind" },
    "brew.grinderRpm": { zh: "研磨转速 RPM", en: "Grinder RPM" },
  };
  return labels[path] ?? { zh: path || "配方", en: path || "Recipe" };
}

export function issuesFromZod(error: z.ZodError): RecipeIssue[] {
  return error.issues.map((issue) => {
    const path = issue.path.map(String).join(".");
    const label = fieldLabel(path);
    if (issue.code === "custom") {
      if (issue.message === "bloom") {
        return {
          path,
          zh: "第一段必须是 Bloom。",
          en: "The first stage must be the bloom.",
        };
      }
      if (issue.message === "pour-role") {
        return {
          path,
          zh: "Bloom 之后的阶段角色是 pour。",
          en: "Stages after the bloom use the pour role.",
        };
      }
      if (issue.message === "rpm") {
        return {
          path,
          zh: "RPM 只能是 60 到 120，每 10 一档。",
          en: "RPM must be 60–120 in steps of 10.",
        };
      }
      if (issue.message.startsWith("water-sum:")) {
        const [, target, sum] = issue.message.split(":");
        return {
          path,
          zh: `注水合计 ${sum} g，目标水量 ${target} g。两者需要对齐（±0.2 g）。`,
          en: `Pour water totals ${sum} g and the dose × ratio target is ${target} g. They must agree within 0.2 g.`,
        };
      }
    }
    const tooSmall = issue.code === "too_small";
    const tooBig = issue.code === "too_big";
    const detail = tooSmall
      ? { zh: "太短、太少，或低于允许范围。", en: "Too short, too small, or below the allowed range." }
      : tooBig
        ? { zh: "超出允许范围。", en: "Above the allowed range." }
        : { zh: "不符合配方格式。", en: "Does not match the recipe format." };
    return {
      path,
      zh: `${label.zh}：${detail.zh}`,
      en: `${label.en}: ${detail.en}`,
    };
  });
}

export function validateRecipe(
  input: unknown,
): { ok: true; recipe: Recipe } | { ok: false; issues: RecipeIssue[] } {
  const parsed = recipeSchema.safeParse(input);
  if (parsed.success) return { ok: true, recipe: parsed.data };
  return { ok: false, issues: issuesFromZod(parsed.error) };
}

export function waterBalance(recipe: Pick<Recipe, "brew" | "pours">): {
  target: number;
  sum: number;
  delta: number;
} {
  const target = targetWaterG(recipe.brew.doseG, recipe.brew.ratio);
  const sum = pourWaterSum(recipe.pours);
  return { target, sum, delta: round1(sum - target) };
}
