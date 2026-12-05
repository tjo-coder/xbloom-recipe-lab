# xBloom Recipe Lab · 配方实验室

A public demo for a Grok for Builders application: a coffee recipe laboratory for the xBloom machine.

The face of the product is a bilingual bench for browsing, comparing, and editing brew recipes. Behind it is a versioned recipe document (`xbloom.lab.recipe` 1.0.0) that can be validated and compiled into an **xBloom lab profile** (`xbloom.lab.profile` 1.0.0). The profile is a structured JSON file a later control layer could consume.

This is an unofficial laboratory. It does not control a machine.

A Grok Bot team operates the project long-term: coordination, UI, platform, and recipe research.

## Run it locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

Other scripts:

| Script | What it does |
| --- | --- |
| `npm test` | Schema, compiler, library, and API-proxy tests |
| `npm run typecheck` | TypeScript |
| `npm run build` | Production build for Cloudflare Workers |
| `npm run start` | Preview the production build |
| `npm run deploy` | Build and deploy with vinext (`cf` login required) |

The app is a Next.js App Router project running on [vinext](https://github.com/cloudflare/vinext), so the same `app/` tree deploys to Cloudflare Workers. `npm run dev` is the path to use for the demo. Deploy is optional and needs a Cloudflare account.

## What you can do

- Browse eight sample recipes. They are lab cards (bean, roast, dose, grind, temperature, bloom, and a structured pour), marked as samples, not a roaster menu.
- Open a recipe and edit every field: names in 简体中文 and English, bean, dose, ratio, grind, RPM, and each pour. Validation runs against the recipe schema. Save keeps the card in this browser.
- Compare two recipes.
- Export the recipe JSON and the compiled profile JSON. The profile includes a disclaimer, stage list, hardware hints, and a SHA-256 checksum. Nothing is sent to a device.
- Read the format on the 格式 / Format page, or open `schema/recipe-v1.schema.json` and `schema/profile-v1.schema.json`.

The interface is 简体中文 by default, with an English toggle. Parameter names such as Dose, Grind, Bloom, RPM, and Flow stay in English.

## Bring your own model

Settings live at **连接 / Connection**. The form follows the usual local-studio pattern (provider, base URL, API key, model, then a connection test):

1. Pick a preset (OpenAI, OpenRouter, Groq, Ollama) or Custom. Presets only fill the base URL and an example model id. Replace the model with one your provider actually lists.
2. Paste your API key. A loopback base URL such as `http://127.0.0.1:11434/v1` may omit the key.
3. Test the connection. A successful test saves the settings in this browser. You can also save without testing.
4. On a recipe, ask the model to adjust the current card or generate a new one. The result is validated and dropped into the editor so you can keep changing it by hand.

The key is stored in `localStorage` on that browser, in plaintext. Recipe and test requests are proxied by this app (`/api/ai/recipe`, `/api/ai/test`) so the browser can call an OpenAI-compatible API without CORS. The proxy forwards the key and then discards it. It does not write the key to disk, does not put it in logs, and does not echo it back. Do not put a key in the URL.

No key is required to browse, edit, validate, or export.

`.env.example` documents that the demo has no server secret. Do not commit a real key. `.env`, `.env.*` (except the example), and `.dev.vars` are gitignored.

## In scope and out of scope

In scope:

- Sample library, manual editing, validation, profile compile/export
- Bring-your-own OpenAI-compatible API for recipe help
- A versioned JSON schema for the lab recipe and the compiled profile

Out of scope:

- Live machine control, Bluetooth, firmware, or sending a profile to a physical xBloom
- Claiming that the profile matches a reverse-engineered device protocol. It does not. It is a lab format.

## Where recipes live

The demo does not use a database. Sample recipes ship in `lib/seed.ts`. Edits, duplicates, and generated recipes are saved in this browser (`localStorage`, key `xbloom-lab.library.v1`). That keeps `npm run dev` to a single command and gives every visitor their own bench on a public demo.

D1 is the long-term shared notebook, and the path is already in the repo:

- Migration: `db/d1/0001_recipes.sql`
- Adapter: `lib/d1-repository.ts` (`listRecipeDocuments`, `upsertRecipeDocument`)

It is not bound in `cloudflare.config.ts`, so local dev and a first deploy do not need a provisioned database. When the platform team wants a shared store, add a D1 binding named `DB` and call the adapter from a server route:

```ts
import { bindings } from "cf/config";

// inside the worker env in cloudflare.config.ts
DB: bindings.d1({ name: "xbloom-recipe-lab" }),
```

Apply `db/d1/0001_recipes.sql` to that database, then read `env.DB` from `cloudflare:workers` inside a route handler. Keep using the browser store for private drafts if the shared table should only hold published lab cards.

## Recipe format

`xbloom.lab.recipe` 1.0.0 records identity, a bilingual bean dossier, brew parameters, and pour stages. The first stage is Bloom. Pour water must match dose × ratio within 0.2 g. Grind is an integer 1–80. RPM is 60–120 in steps of 10. Temperature is Celsius (40–98), not an RT/BP machine token.

`compileProfile` turns a valid recipe into `xbloom.lab.profile` 1.0.0: dose, grind, ordered stages, totals, warnings, and a checksum of the parameters and stages. Warnings fire when a value leaves bands often discussed for filter brews (grind 30–60, flow 3.0–3.5 ml/s, dose 12–18 g). They do not block export.

Runtime validation is Zod (`lib/schema.ts`). The JSON Schema files are the published contract and are checked against the sample set in `npm test`.

## Project layout

```
app/                 pages and the AI proxy routes
components/          bench UI
lib/                 schema, compiler, samples, library store
schema/              JSON Schema for recipe v1 and profile v1
db/d1/               D1 migration, not bound by default
```

## License

MIT. See [LICENSE](LICENSE).
