import type { Recipe } from "./schema";
import { validateRecipe } from "./schema";

export type LibraryStore = {
  version: 1;
  overrides: Record<string, unknown>;
  created: unknown[];
  deletedSampleIds: string[];
};

export function emptyStore(): LibraryStore {
  return { version: 1, overrides: {}, created: [], deletedSampleIds: [] };
}

export function normalizeStore(raw: unknown): LibraryStore {
  if (!raw || typeof raw !== "object") return emptyStore();
  const value = raw as Partial<LibraryStore>;
  if (value.version !== 1) return emptyStore();
  return {
    version: 1,
    overrides: value.overrides && typeof value.overrides === "object" ? value.overrides : {},
    created: Array.isArray(value.created) ? value.created : [],
    deletedSampleIds: Array.isArray(value.deletedSampleIds)
      ? value.deletedSampleIds.filter((id): id is string => typeof id === "string")
      : [],
  };
}

export function mergeLibrary(seeds: Recipe[], store: LibraryStore): { recipes: Recipe[]; dropped: number } {
  const deleted = new Set(store.deletedSampleIds);
  const recipes: Recipe[] = [];
  let dropped = 0;
  for (const seed of seeds) {
    if (deleted.has(seed.id)) continue;
    const override = store.overrides[seed.id];
    if (override === undefined) {
      recipes.push(seed);
      continue;
    }
    const parsed = validateRecipe(override);
    if (parsed.ok) recipes.push(parsed.recipe);
    else {
      dropped += 1;
      recipes.push(seed);
    }
  }
  const seedIds = new Set(seeds.map((seed) => seed.id));
  const created: Recipe[] = [];
  for (const item of store.created) {
    const parsed = validateRecipe(item);
    if (!parsed.ok || seedIds.has(parsed.recipe.id)) {
      dropped += 1;
      continue;
    }
    created.push(parsed.recipe);
  }
  created.sort((a, b) => b.meta.updatedAt.localeCompare(a.meta.updatedAt));
  return { recipes: [...recipes, ...created], dropped };
}

export function upsertRecipe(store: LibraryStore, seeds: Recipe[], recipe: Recipe): LibraryStore {
  const seedIds = new Set(seeds.map((seed) => seed.id));
  if (seedIds.has(recipe.id)) {
    return {
      ...store,
      overrides: { ...store.overrides, [recipe.id]: recipe },
      deletedSampleIds: store.deletedSampleIds.filter((id) => id !== recipe.id),
    };
  }
  const created = store.created.filter((item) => {
    if (!item || typeof item !== "object" || !("id" in item)) return true;
    return (item as { id?: string }).id !== recipe.id;
  });
  return { ...store, created: [...created, recipe] };
}

export function deleteRecipe(store: LibraryStore, seeds: Recipe[], id: string): LibraryStore {
  const seedIds = new Set(seeds.map((seed) => seed.id));
  if (seedIds.has(id)) {
    const overrides = { ...store.overrides };
    delete overrides[id];
    return {
      ...store,
      overrides,
      deletedSampleIds: store.deletedSampleIds.includes(id) ? store.deletedSampleIds : [...store.deletedSampleIds, id],
    };
  }
  return {
    ...store,
    created: store.created.filter((item) => {
      if (!item || typeof item !== "object" || !("id" in item)) return true;
      return (item as { id?: string }).id !== id;
    }),
  };
}

export function resetSample(store: LibraryStore, id: string): LibraryStore {
  const overrides = { ...store.overrides };
  delete overrides[id];
  return {
    ...store,
    overrides,
    deletedSampleIds: store.deletedSampleIds.filter((item) => item !== id),
  };
}

export function restoreSamples(store: LibraryStore): LibraryStore {
  return { ...store, overrides: {}, deletedSampleIds: [] };
}
