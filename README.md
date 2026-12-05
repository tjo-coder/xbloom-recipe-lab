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
- Export the recipe JSON and the compiled lab profile JSON. The profile includes a disclaimer, stage list, hardware hints, and a SHA-256 checksum of the parameters and stages. Nothing is sent to a device. The file is `xbloom.lab.profile`, not an xbloom-ble machine recipe.
- Read the format on the 格式 / Format page, or open `schema/recipe-v1.schema.json` and `schema/profile-v1.schema.json`.

The interface is 简体中文 by default, with an English toggle. Parameter names such as Dose, Grind, Bloom, RPM, and Flow stay in English.

## Bring your own model

Settings live at **连接 / Connection**. The form follows the usual local-studio pattern (provider, base URL, API key, model, then a connection test):

1. Pick a preset (OpenAI, OpenRouter, Groq, Ollama) or Custom. Presets only fill the base URL and an example model id. Replace the model with one your provider actually lists.
2. Paste your API key. A loopback base URL such as `http://127.0.0.1:11434/v1` may omit the key.
3. Test the connection. A successful test saves the settings in this browser. You can also save without testing.
4. On a recipe, ask the model to adjust the current card or generate a new one. The result is validated and dropped into the editor so you can keep changing it by hand.

The key stays in `localStorage` on that browser, in plaintext. That is the client-held credential, the same shape used by local studios such as Open WebUI and LibreChat: the browser keeps the base URL, model, and key, and sends them only with the request that needs them.

Recipe and test requests are proxied by this app (`/api/ai/recipe`, `/api/ai/test`) so the browser can call an OpenAI-compatible API without CORS. The proxy puts the key on the upstream `Authorization` header for that one call and then drops it.

- It is not written to D1 or to any other server database. The recipe table has no credential column, and a document that carries one is refused.
- It is not a Worker secret and it is not read from the environment. The demo has no server key.
- Logs are a fixed set of fields (event, ok, host, code, status, latency). The request body, the header, and the raw upstream body are not logged. If an upstream error echoes the key, the copy returned to the browser is redacted, including a percent-encoded or JSON-escaped copy.
- A base URL that contains the key (8 characters or longer) is refused, as is a link-local or metadata host, so the key is not sent there. Do not put a key in the URL.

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

D1 is the follow-up shared notebook. It is not the live store. `cloudflare.config.ts` does not bind a database, so `npm run dev` and a first deploy do not need one, and this pass does not deploy.

The pieces that are already in the repo:

- Migration: `db/d1/0001_recipes.sql` (recipe columns only)
- Adapter: `lib/d1-repository.ts` (`listRecipeDocuments`, `upsertRecipeDocument`)

`upsertRecipeDocument` validates the recipe before the write. An extra credential field fails that check and nothing is inserted. `listRecipeDocuments` skips a row whose document is not a valid recipe, so a credential field is not returned either.

When a shared notebook is actually wanted:

1. `npx cf d1 create --name xbloom-recipe-lab`  
   Copy the database UUID from the output. `cf d1` commands below take that UUID, not the name.
2. Apply the migration. `--local` uses the local store; omit it for the account database.

   ```bash
   npx cf d1 migrations apply <database-uuid> --dir db/d1 --local
   npx cf d1 migrations apply <database-uuid> --dir db/d1
   ```

3. Bind it in `cloudflare.config.ts` under `worker.env`:

   ```ts
   DB: bindings.d1({ name: "xbloom-recipe-lab", id: "<database-uuid>" }),
   ```

4. `npm run cf-typegen`, then call the adapter from a route with `env.DB` (`cloudflare:workers`). Until that route exists, the browser store remains the demo.
5. `npm run deploy` after `npx cf login` (or `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`). Deploy is optional for this demo.

Do not add a D1 column, a Worker secret, or an environment variable for user model keys. The proxy never reads one.

## Recipe format

`xbloom.lab.recipe` 1.0.0 records identity, a bilingual bean dossier, brew parameters, and pour stages. The first stage is Bloom. Later stages are pours. Pour water must match dose × ratio within 0.2 g (Zod enforces the sum; the JSON Schema records the structural shape). Grind is an integer 1–80. RPM is a single brew-level value, 60–120 in steps of 10. Temperature is Celsius (40–98), not an RT/BP machine token. Flow is 2–6 ml/s. Pause is 0–90 s. Patterns are `center`, `spiral`, and `circular`. One pour is allowed.

Iced-coffee fields (`ice_g`, `hot_water_ml`, bypass water) are not in this version. They stay deferred. Do not add them to the schema or the profile until that decision is made.

`compileProfile` turns a valid recipe into `xbloom.lab.profile` 1.0.0. The profile keeps lab context the bench needs: source name, vessel, stage kind, warnings, and a checksum of the parameters and stages (not the clock). `totals.waterMl` is the dose × ratio target. Stage `volumeMl` values are the pours. `totals.estimatedTimeS` is the end of the rounded stage timeline. Warnings fire when a value leaves bands often discussed for filter brews (grind 30–60, flow 3.0–3.5 ml/s, dose 12–18 g, temperature at 97°C or above). They do not block export.

This profile is not the xbloom-ble 2.3.0 machine recipe, and it is not sent to hardware. The lab keeps those differences on purpose. `tests/deviations.test.ts` locks them.

| | Lab recipe / profile | xbloom-ble 2.3.0 `validate` |
| --- | --- | --- |
| Dose | 8–22 g | 1–18 g |
| Grind | 1–80 | 1–80, or 0 for pre-ground |
| Pour temperature | 40–98°C | 40–95°C |
| Flow | 2–6 ml/s, warn outside 3.0–3.5 | 3.0–3.5 ml/s |
| Pause | 0–90 s | 0–255 s |
| Pours | 1–8, first must be bloom | at least 2 |
| Pattern | `center`, `spiral`, `circular` | `spiral`, `ring`, `center` |
| RPM | one brew-level grinder RPM | per pour, 60–120, or 0 for center |
| Agitation, stage temps | not in this document | `agitation` only with spiral; `stage_temps` default `[110, 90]` |
| Ratio | required, pours within 0.2 g of dose × ratio | optional; if set, integer ml must equal round(dose × ratio) |
| Iced coffee, dripper, note, pour label | not in this document | optional context, stripped from the machine payload |

Runtime validation is Zod (`lib/schema.ts`). The JSON Schema files are the published contract and are checked against the sample set in `npm test`.

## Project layout

```
app/                 pages and the AI proxy routes
components/          bench UI
lib/                 schema, compiler, samples, library store, D1 adapter
schema/              JSON Schema for recipe v1 and profile v1
db/d1/               D1 migration, not bound and not the live store
```

## License

MIT. See [LICENSE](LICENSE).
