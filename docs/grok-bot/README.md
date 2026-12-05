# Grok Bot for xBloom Recipe Lab

[简体中文](README.zh-CN.md)

A Grok Bot is the recommended way to operate this laboratory. Give it the lab-operator brief, point it at the schema files in this repo, and it can read, validate, and write lab recipes with you. You keep the last word: every card it drafts or changes is plain JSON you can edit by hand.

This is an unofficial laboratory. It does not control an xBloom machine. A lab profile is not a machine recipe.

## Recommended path

1. Copy the operator brief into a bot of your own: [templates/lab-operator.md](templates/lab-operator.md).
2. Read the platform guide so you know what the bot is working with: [platform.md](platform.md).
3. Ask the bot to read a card, validate a change, or draft a new recipe. It works against `schema/recipe-v1.schema.json` and the runtime rules in `lib/schema.ts`.
4. Keep editing by hand whenever you want. The bot is a helper, not the owner of the card.

The brief is written to be copied into your own bot. Do not present it as an official template share card.

## In this directory

- [platform.md](platform.md) — format, validation, how to write a recipe, and the change boundaries.
- [templates/lab-operator.md](templates/lab-operator.md) — a ready-to-copy bot brief for a laboratory operator.

## Research material

Research material lives alongside this guide but is maintained separately. It is not part of this index's own copy:

- [templates/recipe-research.md](templates/recipe-research.md) — a copyable recipe-research bot brief.
- [guides/recipe-research.md](guides/recipe-research.md) — how to research beans and methods, how to write recipes, and the content-side change boundaries.

Use both when your bot's job includes researching beans or methods rather than only operating the format. Do not assume this page describes their content.

## Fallback: your own API

If you do not have a bot, the Connection page accepts your own OpenAI-compatible API. Pick a preset or enter a base URL, add a key, and test. The key stays in the browser; it is never committed and never written to D1 or server logs. Browsing, editing, validating, and exporting do not need a key.

## Scope

- The lab reads and writes lab recipes and compiles lab profiles.
- It does not send anything to a machine, and the export is not a device payload.
- Format decisions that are not in this version are listed in [platform.md](platform.md#4-change-boundaries). Do not add them on your own.
