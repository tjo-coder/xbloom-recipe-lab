import type { Recipe } from "./schema";

export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : trimmed).trim();
  return JSON.parse(body);
}

export function unwrapRecipe(value: unknown): unknown {
  if (value && typeof value === "object" && "recipe" in value) {
    const recipe = (value as { recipe?: unknown }).recipe;
    if (recipe && typeof recipe === "object") return recipe;
  }
  return value;
}

export function messageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) return String((part as { text: unknown }).text ?? "");
        return "";
      })
      .join("");
  }
  return "";
}

const FIELD_GUIDE = `Return one JSON object and nothing else. No markdown.
The object is an xBloom Recipe Lab recipe, schema "xbloom.lab.recipe", schemaVersion "1.0.0".
Required shape:
{
  "schema": "xbloom.lab.recipe",
  "schemaVersion": "1.0.0",
  "id": "lowercase-id",
  "meta": {
    "name": {"zh":"","en":""},
    "author": "Recipe Lab · AI",
    "createdAt": "ISO-8601",
    "updatedAt": "ISO-8601",
    "sample": false,
    "intent": "clarity|sweetness|body|balance",
    "tags": ["origin"],
    "story": {"zh":"","en":""}
  },
  "bean": {
    "name": {"zh":"","en":""},
    "country": {"zh":"","en":""},
    "region": {"zh":"","en":""},
    "station": "",
    "producer": "",
    "variety": "",
    "process": "washed|natural|honey|pulped-natural|wet-hulled|anaerobic",
    "roast": "light|medium-light|medium|medium-dark|dark",
    "elevationM": 1800,
    "tastingNotes": [{"zh":"","en":""}]
  },
  "brew": {
    "vessel": "omni|unspecified",
    "doseG": 15,
    "ratio": 16,
    "grindSetting": 38,
    "grinderRpm": 90
  },
  "pours": [
    {"role":"bloom","waterG":45,"temperatureC":93,"flowMlPerS":3.2,"pattern":"spiral","pauseAfterS":35},
    {"role":"pour","waterG":195,"temperatureC":92,"flowMlPerS":3.4,"pattern":"spiral","pauseAfterS":0}
  ]
}
Rules:
- Write both zh and en for every localized field. Chinese is 简体中文. Keep technical words (Bloom, Grind, Dose, RPM, Flow, Spiral) in English inside Chinese sentences when they name a parameter.
- doseG 8–22, ratio 13–18. Pour waterG must sum to doseG × ratio within 0.2 g. First pour role is bloom; later pours are pour.
- grindSetting integer 1–80. grinderRpm one of 60,70,80,90,100,110,120.
- temperatureC 40–98. flowMlPerS 2–6. pattern center|spiral|circular. pauseAfterS 0–90. At most 8 pours.
- This is a lab recipe, not a command to a machine. Do not invent a device protocol.
- Do not add properties. Iced-coffee fields (ice, hot water, bypass) are not part of this recipe.
- id must match ^[a-z0-9][a-z0-9-]{1,70}$.
- Do not include API keys, URLs, or any secret.`;

export type RecipeHistoryTurn = { role: "user" | "assistant"; request: string };
export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const HISTORY_MAX_TURNS = 8;
const HISTORY_MAX_CHARS = 6000;
const HISTORY_TURN_MAX_CHARS = 2000;

function historyMessages(history: RecipeHistoryTurn[]): ChatMessage[] {
  const messages: ChatMessage[] = [];
  let chars = 0;
  for (let index = history.length - 1; index >= 0 && messages.length < HISTORY_MAX_TURNS; index -= 1) {
    const content = history[index].request.trim().slice(0, HISTORY_TURN_MAX_CHARS);
    if (!content) continue;
    if (chars + content.length > HISTORY_MAX_CHARS) break;
    messages.unshift({ role: history[index].role, content });
    chars += content.length;
  }
  return messages;
}

export function buildRecipeMessages(input: {
  mode: "adjust" | "create";
  request: string;
  recipe?: Recipe;
  history?: RecipeHistoryTurn[];
}): ChatMessage[] {
  const today = new Date().toISOString();
  const prior = historyMessages(input.history ?? []);
  if (input.mode === "adjust" && input.recipe) {
    return [
      { role: "system", content: FIELD_GUIDE },
      ...prior,
      {
        role: "user",
        content: `Adjust the current recipe to satisfy the request. Keep id "${input.recipe.id}". Set sample to ${input.recipe.meta.sample}. Keep createdAt "${input.recipe.meta.createdAt}". Set updatedAt "${today}". Return the full recipe.\n\nRequest:\n${input.request}\n\nCurrent recipe:\n${JSON.stringify(input.recipe)}`,
      },
    ];
  }
  return [
    { role: "system", content: FIELD_GUIDE },
    ...prior,
    {
      role: "user",
      content: `Create a new lab recipe. sample must be false. author "Recipe Lab · AI". createdAt and updatedAt "${today}". Choose a fresh lowercase id beginning with "recipe-".\n\nRequest:\n${input.request}`,
    },
  ];
}
