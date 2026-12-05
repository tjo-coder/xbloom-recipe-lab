"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { readLibraryStore, readSettings, writeLibraryStore, writeSettings, clearSettings } from "@/lib/browser-store";
import { copy, type Locale } from "@/lib/i18n";
import {
  deleteRecipe,
  emptyStore,
  mergeLibrary,
  resetSample,
  restoreSamples,
  upsertRecipe,
  type LibraryStore,
} from "@/lib/library";
import { seedRecipes } from "@/lib/seed";
import { validateRecipe, type Recipe } from "@/lib/schema";
import { emptySettings, type ApiSettings } from "@/lib/upstream";
import { LOCALE_KEY, THEME_KEY } from "@/lib/browser-store";

export type ThemeName = "light" | "night";

type LabContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  recipes: Recipe[];
  ready: boolean;
  settings: ApiSettings;
  saveSettings: (settings: ApiSettings) => void;
  clearApiSettings: () => void;
  saveRecipe: (recipe: Recipe) => ReturnType<typeof validateRecipe>;
  removeRecipe: (id: string) => void;
  resetSampleRecipe: (id: string) => void;
  restoreAllSamples: () => void;
  dirty: boolean;
  setDirty: (dirty: boolean) => void;
  t: (typeof copy)["zh"];
};

const LabContext = createContext<LabContextValue | null>(null);

export function LabProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("zh");
  const [theme, setThemeState] = useState<ThemeName>("light");
  const [store, setStore] = useState<LibraryStore>(emptyStore);
  const [settings, setSettings] = useState<ApiSettings>(emptySettings);
  const [ready, setReady] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const storedLocale = localStorage.getItem(LOCALE_KEY);
    const storedTheme = localStorage.getItem(THEME_KEY);
    if (storedLocale === "en" || storedLocale === "zh") setLocaleState(storedLocale);
    if (storedTheme === "night" || storedTheme === "light") setThemeState(storedTheme);
    setStore(readLibraryStore());
    setSettings(readSettings());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = locale === "zh" ? "zh-Hans" : "en";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(LOCALE_KEY, locale);
    localStorage.setItem(THEME_KEY, theme);
  }, [ready, locale, theme]);

  const recipes = useMemo(() => mergeLibrary(seedRecipes, store).recipes, [store]);

  const saveRecipe = useCallback((recipe: Recipe) => {
    const parsed = validateRecipe(recipe);
    if (!parsed.ok) return parsed;
    setStore((current) => {
      const next = upsertRecipe(current, seedRecipes, parsed.recipe);
      writeLibraryStore(next);
      return next;
    });
    return parsed;
  }, []);

  const removeRecipe = useCallback((id: string) => {
    setStore((current) => {
      const next = deleteRecipe(current, seedRecipes, id);
      writeLibraryStore(next);
      return next;
    });
  }, []);

  const resetSampleRecipe = useCallback((id: string) => {
    setStore((current) => {
      const next = resetSample(current, id);
      writeLibraryStore(next);
      return next;
    });
  }, []);

  const restoreAllSamples = useCallback(() => {
    setStore((current) => {
      const next = restoreSamples(current);
      writeLibraryStore(next);
      return next;
    });
  }, []);

  const saveSettingsCallback = useCallback((next: ApiSettings) => {
    writeSettings(next);
    setSettings(next);
  }, []);

  const clearApiSettings = useCallback(() => {
    clearSettings();
    setSettings(emptySettings());
  }, []);

  const value = useMemo<LabContextValue>(
    () => ({
      locale,
      setLocale: setLocaleState,
      theme,
      setTheme: setThemeState,
      recipes,
      ready,
      settings,
      saveSettings: saveSettingsCallback,
      clearApiSettings,
      saveRecipe,
      removeRecipe,
      resetSampleRecipe,
      restoreAllSamples,
      dirty,
      setDirty,
      t: copy[locale],
    }),
    [
      locale,
      theme,
      recipes,
      ready,
      settings,
      saveSettingsCallback,
      clearApiSettings,
      saveRecipe,
      removeRecipe,
      resetSampleRecipe,
      restoreAllSamples,
      dirty,
    ],
  );

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
}

export function useLab() {
  const value = useContext(LabContext);
  if (!value) throw new Error("useLab must be used inside LabProvider");
  return value;
}
