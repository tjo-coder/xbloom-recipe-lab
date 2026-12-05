import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { listRecipeDocuments, RECIPE_COLUMNS, upsertRecipeDocument, type D1Like } from "../lib/d1-repository";
import { seedRecipes } from "../lib/seed";

const SECRET = "sk-d1-must-not-persist";

function memoryDb(rows: Array<Record<string, unknown>>): D1Like {
  return {
    prepare(query: string) {
      return {
        bind(...values: unknown[]) {
          return {
            bind() {
              throw new Error("bind called twice");
            },
            async all<T>() {
              expect(query).toContain("SELECT document FROM recipes");
              return { results: rows.map((row) => ({ document: String(row.document) })) as T[] };
            },
            async run() {
              expect(query).toContain("INSERT INTO recipes");
              rows.push({ id: values[0], document: values[6] });
            },
          };
        },
      };
    },
  };
}

describe("D1 repository", () => {
  it("writes the recipe document and reads it back", async () => {
    const rows: Array<Record<string, unknown>> = [];
    const db = memoryDb(rows);
    await upsertRecipeDocument(db, seedRecipes[0]);
    const documents = await listRecipeDocuments(db);
    expect(JSON.parse(documents[0]).id).toBe(seedRecipes[0].id);
    expect(documents[0]).not.toContain(SECRET);
  });

  it("refuses a document that carries a model credential and does not write it", async () => {
    const rows: Array<Record<string, unknown>> = [];
    const db = memoryDb(rows);
    const poisoned = { ...seedRecipes[0], apiKey: SECRET };
    await expect(upsertRecipeDocument(db, poisoned)).rejects.toThrow("invalid_recipe");
    expect(rows).toHaveLength(0);

    const nested = structuredClone(seedRecipes[0]);
    (nested.brew as { apiKey?: string }).apiKey = SECRET;
    await expect(upsertRecipeDocument(db, nested)).rejects.toThrow("invalid_recipe");
    expect(JSON.stringify(rows)).not.toContain(SECRET);
  });

  it("drops a stored document that has a credential field", async () => {
    const rows = [{ document: JSON.stringify({ ...seedRecipes[0], apiKey: SECRET }) }];
    const documents = await listRecipeDocuments(memoryDb(rows));
    expect(documents).toEqual([]);
    expect(JSON.stringify(documents)).not.toContain(SECRET);
  });

  it("limits the table to recipe columns", () => {
    const sql = readFileSync(new URL("../db/d1/0001_recipes.sql", import.meta.url), "utf8");
    const body = sql.slice(sql.indexOf("(") + 1, sql.indexOf(");"));
    const columns = body
      .split(",")
      .map((part) => part.trim().split(/\s+/)[0])
      .filter((name) => name.length > 0);
    expect(columns).toEqual([...RECIPE_COLUMNS]);
    for (const name of columns) {
      expect(name.toLowerCase()).not.toMatch(/api_key|apikey|password|secret|token|authorization/);
    }
  });
});
