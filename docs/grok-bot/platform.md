# Platform guide

[简体中文](platform.zh-CN.md)

How the lab's recipe format works: what the documents are, how they are validated, how to author a valid card, and what must not change without a format decision. This is the reference behind the [Grok Bot brief](templates/lab-operator.md).

The lab is unofficial. It reads and writes lab recipes, and compiles a lab profile for a later control layer. It does not control a machine, and the profile is not a device payload.

## 1. Read the format

There are two documents.

| | Recipe | Compiled profile |
| --- | --- | --- |
| Discriminator | `schema` = `xbloom.lab.recipe` | `format` = `xbloom.lab.profile` |
| Version | `schemaVersion` = `1.0.0` | `formatVersion` = `1.0.0` |
| JSON Schema | `schema/recipe-v1.schema.json` | `schema/profile-v1.schema.json` |
| Runtime validation | Zod in `lib/schema.ts` | Zod in `lib/schema.ts` |
| Produced by | hand editing, or a bot drafting a card | `compileProfile` |

A recipe is the editable card. A profile is what the lab compiles from a valid recipe. The profile is structured JSON for a later control layer; it is not an xbloom-ble machine payload.

### Recipe shape

Required top-level fields: `schema`, `schemaVersion`, `id`, `meta`, `bean`, `brew`, `pours`.

`id` matches `^[a-z0-9][a-z0-9-]{1,70}$` — lowercase letters, digits, and hyphens, starting with a letter or digit, 2–71 characters total.

**meta**

| Field | Rule |
| --- | --- |
| `name` | localized `zh` + `en`, each 1–80 characters |
| `author` | string, 1–80 |
| `createdAt`, `updatedAt` | date-time strings |
| `sample` | boolean |
| `intent` | one of `clarity`, `sweetness`, `body`, `balance` |
| `tags` | at most 8, each 1–24 characters |
| `story` | localized `zh` + `en`, each 1–500 characters |

**bean**

| Field | Rule |
| --- | --- |
| `name` | localized `zh` + `en`, each 1–80 characters |
| `country` | localized `zh` + `en`, each 1–80 characters |
| `region` | localized `zh` + `en`, each 1–80 characters |
| `station`, `producer` | strings, max 80 |
| `variety` | string, 1–80 |
| `process` | `washed`, `natural`, `honey`, `pulped-natural`, `wet-hulled`, `anaerobic` |
| `roast` | `light`, `medium-light`, `medium`, `medium-dark`, `dark` |
| `elevationM` | integer, 0–2600 |
| `tastingNotes` | 1–6 localized notes, each 1–40 characters |

**brew**

| Field | Rule |
| --- | --- |
| `vessel` | `omni` or `unspecified` |
| `doseG` | 8–22 |
| `ratio` | 13–18 |
| `grindSetting` | integer, 1–80 |
| `grinderRpm` | `60`, `70`, `80`, `90`, `100`, `110`, `120` — one brew-level value |

**pours**

1–8 stages. The first stage's `role` must be `bloom`; every later stage's `role` must be `pour`. Each pour carries:

| Field | Rule |
| --- | --- |
| `waterG` | > 0 and ≤ 400 |
| `temperatureC` | 40–98 |
| `flowMlPerS` | 2–6 |
| `pattern` | `center`, `spiral`, `circular` |
| `pauseAfterS` | 0–90 |

`additionalProperties` is `false` everywhere. There is no place for an extra field, and adding one is not an extension — it is an invalid document.

### Profile shape

Required: `format`, `formatVersion`, `compiledAt`, `disclaimer`, `source`, `parameters`, `stages`, `totals`, `warnings`, `checksumSha256`.

- `source`: `recipeId`, `schemaVersion`, and `name` (`zh` + `en`).
- `parameters`: `vessel`, `doseG`, `ratio`, `waterG`, `grindSetting`, `grinderRpm`.
- `stages`: `index`, `kind` (`bloom` or `pour`), `volumeMl`, `temperatureC`, `flowMlPerS`, `pattern`, `pauseAfterS`, `startOffsetS`, `durationS`.
- `totals`: `waterMl`, `estimatedTimeS`, `peakTemperatureC`.
- `warnings`: codes from the list below.
- `checksumSha256`: 64 hexadecimal characters.

`totals.waterMl` is the dose × ratio target. The stage `volumeMl` values are the pours. `totals.estimatedTimeS` is the end of the rounded stage timeline. The checksum is SHA-256 over `parameters` and `stages` — not over the clock, so recompiling the same card gives the same checksum.

## 2. Validate

Validation runs in two layers:

- **Zod** in `lib/schema.ts` is the runtime gate. It enforces every rule above, including the pour-sum rule.
- **JSON Schema** in `schema/recipe-v1.schema.json` describes the structural shape. It is the readable contract; the Zod rules are the ones the app enforces.

Rules that matter when you edit:

- **Pour sum.** The `waterG` values must sum to `doseG × ratio` within 0.2 g. This is enforced by Zod. A card can look structurally fine and still fail here.
- **Bloom first.** The first stage must be `bloom`; all following stages must be `pour`.
- **No extra fields.** `additionalProperties: false` applies at every level.
- **Export is gated.** A recipe that fails validation cannot be exported. There is no "export anyway".
- **Warnings do not block export.** They are notes on a valid profile:

| Warning code | Meaning |
| --- | --- |
| `grind-outside-filter-band` | grind outside the usual filter band, roughly 30–60 |
| `flow-outside-studio-band` | flow outside 3.0–3.5 ml/s |
| `dose-outside-typical` | dose outside the usual 12–18 g |
| `temperature-high` | temperature at 97 °C or above |

The bands behind these warnings are studio guidance, not machine limits. A card outside them can still be valid and exportable.

## 3. Write a recipe

A bot or a person follows the same steps:

1. Pick an `id` that matches the pattern and is not already used.
2. Fill `meta` with both languages (`name`, `story`), the author, timestamps, intent, and up to 8 tags.
3. Describe the `bean`, including the localized `name`, `country`, and `region`, and 1–6 tasting notes.
4. Set `brew`: vessel, dose 8–22 g, ratio 13–18, grind 1–80, and one brew-level `grinderRpm`.
5. Lay out 1–8 pours. Stage 1 is `bloom`. Later stages are `pour`. Keep every value inside its range.
6. Make the pours sum to `doseG × ratio` within 0.2 g.
7. Validate. Fix blocking errors; read the warnings and decide whether they are intended.
8. Export the recipe and the compiled profile.

A minimal valid card:

```json
{
  "schema": "xbloom.lab.recipe",
  "schemaVersion": "1.0.0",
  "id": "ethiopia-guji-natural-v1",
  "meta": {
    "name": { "zh": "古吉 日晒", "en": "Guji Natural" },
    "author": "Lab",
    "createdAt": "2026-01-01T09:00:00.000Z",
    "updatedAt": "2026-01-01T09:00:00.000Z",
    "sample": true,
    "intent": "clarity",
    "tags": ["filter", "ethiopia"],
    "story": { "zh": "花香与柑橘。", "en": "Floral and citrus." }
  },
  "bean": {
    "name": { "zh": "古吉", "en": "Guji" },
    "country": { "zh": "埃塞俄比亚", "en": "Ethiopia" },
    "region": { "zh": "古吉", "en": "Guji" },
    "station": "Test station",
    "producer": "Test producer",
    "variety": "Heirloom",
    "process": "natural",
    "roast": "light",
    "elevationM": 2000,
    "tastingNotes": [
      { "zh": "茉莉", "en": "Jasmine" },
      { "zh": "柑橘", "en": "Citrus" }
    ]
  },
  "brew": {
    "vessel": "omni",
    "doseG": 15,
    "ratio": 16,
    "grindSetting": 45,
    "grinderRpm": 90
  },
  "pours": [
    { "role": "bloom", "waterG": 45, "temperatureC": 93, "flowMlPerS": 3.2, "pattern": "center", "pauseAfterS": 30 },
    { "role": "pour", "waterG": 65, "temperatureC": 93, "flowMlPerS": 3.2, "pattern": "spiral", "pauseAfterS": 45 },
    { "role": "pour", "waterG": 65, "temperatureC": 93, "flowMlPerS": 3.2, "pattern": "spiral", "pauseAfterS": 0 },
    { "role": "pour", "waterG": 65, "temperatureC": 93, "flowMlPerS": 3.2, "pattern": "spiral", "pauseAfterS": 0 }
  ]
}
```

45 + 65 + 65 + 65 = 240, and 15 × 16 = 240. The card is inside every range and names both languages where the format requires it.

The human can always edit the card by hand. A bot's draft is a starting point, not a sealed artifact. Export produces a lab profile, not a device payload — do not describe it as a machine recipe.

## 4. Change boundaries

Several format questions are deliberately **not in this version**. Do not add any of them, and do not treat them as current format, until there is an explicit format decision:

- Matching the lab bounds to the xbloom-ble validator.
- Renaming the `circular` pattern to `ring`.
- Moving the brew-level RPM to per-pour, with `0` on center.
- Iced-coffee fields (`ice_g`, `hot_water_ml`, `water_ml` / bypass).
- Machine-only fields (`stage_temps`, `agitation`, per-pour RPM).
- Binding D1 as the live store. The demo live store is the browser, not D1.
- Storing API keys outside the browser (or writing them to D1, server logs, or the repo).

If the format does change, these move together: the JSON Schema under `schema/`, the Zod rules in `lib/schema.ts`, and `tests/deviations.test.ts`. A schema change that leaves the other two behind is a broken format.

### Lab vs xbloom-ble 2.3.0 validate

These differences are intentional. `tests/deviations.test.ts` locks them. Do not silently "fix" the lab format to match the machine validator.

| | Lab recipe / profile | xbloom-ble 2.3.0 validate |
| --- | --- | --- |
| Dose | 8–22 g | 1–18 g |
| Grind | 1–80 | 1–80, or 0 for pre-ground |
| Pour temperature | 40–98 °C | 40–95 °C |
| Flow | 2–6 ml/s, warn outside 3.0–3.5 | 3.0–3.5 ml/s |
| Pause | 0–90 s | 0–255 s |
| Pours | 1–8, first must be bloom | at least 2 |
| Pattern | center, spiral, circular | spiral, ring, center |
| RPM | one brew-level grinder RPM | per pour, 60–120, or 0 for center |
| Agitation, stage temps | not in this document | agitation only with spiral; stage_temps default [110, 90] |
| Ratio | required, pours within 0.2 g of dose × ratio | optional; if set, integer ml must equal round(dose × ratio) |
| Iced coffee, dripper, note, pour label | not in this document | optional context, stripped from the machine payload |

## Fallback: your own API

If you do not have a Grok Bot, the Connection page accepts your own OpenAI-compatible API. The key stays in the browser (localStorage, plaintext), is never committed, and is never written to D1 or server logs. The proxy routes `/api/ai/recipe` and `/api/ai/test` use the key only for that upstream call. Never put a key in the base URL.

No key is required to browse, edit, validate, or export. Binding D1 is not a setup step in this version.
