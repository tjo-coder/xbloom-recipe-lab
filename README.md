# xBloom Recipe Lab

[简体中文](README.zh-CN.md)

A bilingual bench for coffee recipes. Browse the samples, edit a card by hand, compare two recipes, check that the card is valid, and export a lab profile.

The recommended way to work with a model here is a Grok Bot: copy the lab-operator brief into your own bot, then ask it to read, validate, and write lab recipes. If you do not have a bot, the Connection page still accepts your own OpenAI-compatible API as a fallback.

This is an unofficial laboratory. It does not control an xBloom machine, and nothing you export is sent to a device.

## Work with a Grok Bot

A Grok Bot is the recommended way to read, validate, and write lab recipes. It works on the same cards you see in the editor, using the schema files in this repo.

- Start with the operator brief: [docs/grok-bot/templates/lab-operator.md](docs/grok-bot/templates/lab-operator.md). Copy it into your own bot.
- Read the platform guide and index: [docs/grok-bot/](docs/grok-bot/) ([简体中文](docs/grok-bot/README.zh-CN.md)).
- Research material is maintained separately: [templates/recipe-research.md](docs/grok-bot/templates/recipe-research.md) and [guides/recipe-research.md](docs/grok-bot/guides/recipe-research.md).

No bot? The Connection page with your own OpenAI-compatible API is the fallback. It is not required to browse, edit, validate, or export.

## What you can do

- **Browse** eight sample recipes. Each card carries the bean, roast, dose, grind, temperature, bloom, and pours. They are lab samples, not a roaster menu.
- **Edit** by hand. Names are kept in 简体中文 and English. Dose, ratio, grind, RPM, and each pour can be changed, and the card is checked as you go.
- **Compare** two recipes side by side.
- **Validate** before export. A recipe that does not pass cannot be exported.
- **Export** the recipe and a compiled lab profile. The profile is structured JSON for a later control layer. It is not a machine recipe.
- **Bring your own model (fallback).** This is what to use when you do not have a Grok Bot. On Connection, pick a preset or type your own OpenAI-compatible base URL, add a key, and test. On a recipe, ask the model to adjust the open card or draft a new one. The result lands in the editor. Browsing, editing, validation, and export do not need a key.

The API key stays in the browser and is never committed.

## How it looks

简体中文 is the default, with an English toggle in the header. Dose, Grind, Bloom, RPM, and Flow stay in English. Day and night are both part of the bench.

![Recipe library in day mode, eight sample cards under a Chinese headline](docs/screenshots/library-day.png)

*The recipe library. 简体中文 by default; Dose, Grind, and RPM stay in English.*

*配方库。默认简体中文，Dose、Grind、RPM 仍是英文。*

![The same recipe library at night](docs/screenshots/library-night.png)

*The same bench at night.*

*同一张实验台的夜间。*

![Recipe editor with brew dials and pour controls, Bloom first](docs/screenshots/editor-pours.png)

*The editor: brew dials and pour controls. Bloom is the first stage.*

*编辑台：冲煮旋钮和注水控制。第一段是 Bloom。*

![Side-by-side compare of two sample recipes](docs/screenshots/compare.png)

*Compare. Two cards, their pours, and the values that differ.*

*对照。两张卡、各自的注水，以及不一样的数值。*

![Connection settings for an OpenAI-compatible API](docs/screenshots/connection.png)

*Connection. The fallback when you do not have a Grok Bot: your own OpenAI-compatible API.*

*连接。没有 Grok Bot 时的备选：接上你自己的 OpenAI 兼容接口。*

## Run it

Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

## License

MIT. See [LICENSE](LICENSE).
