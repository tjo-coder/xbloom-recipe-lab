import { validateRecipe, type Recipe } from "./schema";

export const RECIPE_COLUMNS = ["id", "schema_version", "sample", "name_zh", "name_en", "updated_at", "document"] as const;

/**
 * Long-term D1 adapter. The public demo does not bind a database;
 * see db/d1/0001_recipes.sql and the README. This module is the
 * function the platform team can call once `env.DB` exists.
 */
export interface D1Bound {
  all<T>(): Promise<{ results?: T[] }>;
  run(): Promise<unknown>;
}

export interface D1Like {
  prepare(query: string): {
    bind(...values: unknown[]): D1Bound;
  };
}

type RecipeRow = { document: string };

function storedDocument(recipe: Recipe): string {
  return JSON.stringify(recipe);
}

export async function listRecipeDocuments(db: D1Like): Promise<string[]> {
  const result = await db
    .prepare("SELECT document FROM recipes ORDER BY updated_at DESC")
    .bind()
    .all<RecipeRow>();
  const documents: string[] = [];
  for (const row of result.results ?? []) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(row.document);
    } catch {
      continue;
    }
    const recipe = validateRecipe(parsed);
    if (!recipe.ok) continue;
    documents.push(storedDocument(recipe.recipe));
  }
  return documents;
}

export async function upsertRecipeDocument(db: D1Like, input: unknown): Promise<void> {
  const parsed = validateRecipe(input);
  if (!parsed.ok) throw new Error("invalid_recipe");
  const recipe = parsed.recipe;
  await db
    .prepare(
      `INSERT INTO recipes (${RECIPE_COLUMNS.join(", ")})
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         schema_version = excluded.schema_version,
         sample = excluded.sample,
         name_zh = excluded.name_zh,
         name_en = excluded.name_en,
         updated_at = excluded.updated_at,
         document = excluded.document`,
    )
    .bind(
      recipe.id,
      recipe.schemaVersion,
      recipe.meta.sample ? 1 : 0,
      recipe.meta.name.zh,
      recipe.meta.name.en,
      recipe.meta.updatedAt,
      storedDocument(recipe),
    )
    .run();
}
