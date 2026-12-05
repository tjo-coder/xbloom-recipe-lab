import { round1, targetWaterG } from "./format";
import {
  PROFILE_DISCLAIMER,
  PROFILE_FORMAT,
  PROFILE_VERSION,
  recipeSchema,
  type Recipe,
} from "./schema";

export type WarningCode =
  | "grind-outside-filter-band"
  | "flow-outside-studio-band"
  | "dose-outside-typical"
  | "temperature-high";

export type ProfileWarning = {
  code: WarningCode;
  message: string;
};

export type LabProfile = {
  format: typeof PROFILE_FORMAT;
  formatVersion: typeof PROFILE_VERSION;
  compiledAt: string;
  disclaimer: typeof PROFILE_DISCLAIMER;
  source: {
    recipeId: string;
    schemaVersion: string;
    name: { zh: string; en: string };
  };
  parameters: {
    vessel: Recipe["brew"]["vessel"];
    doseG: number;
    ratio: number;
    waterG: number;
    grindSetting: number;
    grinderRpm: number;
  };
  stages: Array<{
    index: number;
    kind: "bloom" | "pour";
    volumeMl: number;
    temperatureC: number;
    flowMlPerS: number;
    pattern: Recipe["pours"][number]["pattern"];
    pauseAfterS: number;
    startOffsetS: number;
    durationS: number;
  }>;
  totals: {
    waterMl: number;
    estimatedTimeS: number;
    peakTemperatureC: number;
  };
  warnings: ProfileWarning[];
  checksumSha256: string;
};

export function profileWarnings(recipe: Recipe): ProfileWarning[] {
  const warnings: ProfileWarning[] = [];
  if (recipe.brew.grindSetting < 30 || recipe.brew.grindSetting > 60) {
    warnings.push({
      code: "grind-outside-filter-band",
      message: `Grind ${recipe.brew.grindSetting} is outside the 30–60 band commonly published for filter brews. The lab profile still compiles.`,
    });
  }
  if (recipe.brew.doseG < 12 || recipe.brew.doseG > 18) {
    warnings.push({
      code: "dose-outside-typical",
      message: `Dose ${recipe.brew.doseG} g is outside the 12–18 g range used by the sample set. The lab profile still compiles.`,
    });
  }
  recipe.pours.forEach((pour, index) => {
    if (pour.flowMlPerS < 3 || pour.flowMlPerS > 3.5) {
      warnings.push({
        code: "flow-outside-studio-band",
        message: `Stage ${index + 1} flow ${pour.flowMlPerS} ml/s is outside the narrow 3.0–3.5 ml/s band often exposed on hardware. This lab format allows a wider experiment on purpose.`,
      });
    }
    if (pour.temperatureC >= 97) {
      warnings.push({
        code: "temperature-high",
        message: `Stage ${index + 1} is ${pour.temperatureC}°C. The lab format stores Celsius only, not a boiling-point machine token.`,
      });
    }
  });
  return warnings;
}

function checksumPayload(profile: Pick<LabProfile, "parameters" | "stages">): string {
  return JSON.stringify({
    vessel: profile.parameters.vessel,
    doseG: profile.parameters.doseG,
    ratio: profile.parameters.ratio,
    waterG: profile.parameters.waterG,
    grindSetting: profile.parameters.grindSetting,
    grinderRpm: profile.parameters.grinderRpm,
    stages: profile.stages.map((stage) => ({
      index: stage.index,
      kind: stage.kind,
      volumeMl: stage.volumeMl,
      temperatureC: stage.temperatureC,
      flowMlPerS: stage.flowMlPerS,
      pattern: stage.pattern,
      pauseAfterS: stage.pauseAfterS,
    })),
  });
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function compileProfile(input: Recipe, compiledAt = new Date().toISOString()): Promise<LabProfile> {
  const recipe = recipeSchema.parse(input);
  let cursor = 0;
  const stages = recipe.pours.map((pour, index) => {
    const durationS = round1(pour.waterG / pour.flowMlPerS);
    const stage = {
      index,
      kind: pour.role,
      volumeMl: round1(pour.waterG),
      temperatureC: pour.temperatureC,
      flowMlPerS: pour.flowMlPerS,
      pattern: pour.pattern,
      pauseAfterS: pour.pauseAfterS,
      startOffsetS: round1(cursor),
      durationS,
    };
    cursor += durationS + pour.pauseAfterS;
    return stage;
  });
  const waterG = targetWaterG(recipe.brew.doseG, recipe.brew.ratio);
  const lastStage = stages[stages.length - 1];
  const estimatedTimeS = lastStage ? round1(lastStage.startOffsetS + lastStage.durationS + lastStage.pauseAfterS) : 0;
  const profile: LabProfile = {
    format: PROFILE_FORMAT,
    formatVersion: PROFILE_VERSION,
    compiledAt,
    disclaimer: PROFILE_DISCLAIMER,
    source: {
      recipeId: recipe.id,
      schemaVersion: recipe.schemaVersion,
      name: recipe.meta.name,
    },
    parameters: {
      vessel: recipe.brew.vessel,
      doseG: recipe.brew.doseG,
      ratio: recipe.brew.ratio,
      waterG,
      grindSetting: recipe.brew.grindSetting,
      grinderRpm: recipe.brew.grinderRpm,
    },
    stages,
    totals: {
      // waterMl is the dose × ratio target. Stage volumes are the pours; the lab validator keeps those within 0.2 g.
      waterMl: waterG,
      estimatedTimeS,
      peakTemperatureC: Math.max(...recipe.pours.map((pour) => pour.temperatureC)),
    },
    warnings: profileWarnings(recipe),
    checksumSha256: "",
  };
  profile.checksumSha256 = await sha256Hex(checksumPayload(profile));
  return profile;
}
