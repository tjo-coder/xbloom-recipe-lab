import { describe, expect, it } from "vitest";
import { listRecipeDocuments, upsertRecipeDocument, type D1Like } from "../lib/d1-repository";
import { seedRecipes } from "../lib/seed";

describe("D1 repository", () => {
  it("writes the recipe document and reads it back", async () => {
    const rows: Array<Record<string, unknown>> = [];
    const db: D1Like = {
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
                rows.push({
                  id: values[0],
                  document: values[6],
                });
              },
            };
          },
        };
      },
    };
    await upsertRecipeDocument(db, seedRecipes[0]);
    const documents = await listRecipeDocuments(db);
    expect(JSON.parse(documents[0]).id).toBe(seedRecipes[0].id);
  });
});
