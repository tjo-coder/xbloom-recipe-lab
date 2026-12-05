import { emptyStore, normalizeStore, type LibraryStore } from "./library";
import { emptySettings, type ApiSettings } from "./upstream";

export const LIBRARY_KEY = "xbloom-lab.library.v1";
export const SETTINGS_KEY = "xbloom-lab.settings.v1";
export const LOCALE_KEY = "xbloom-lab.locale";
export const THEME_KEY = "xbloom-lab.theme";

export function readLibraryStore(): LibraryStore {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) return emptyStore();
    return normalizeStore(JSON.parse(raw));
  } catch {
    return emptyStore();
  }
}

export function writeLibraryStore(store: LibraryStore) {
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(store));
}

export function readSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return emptySettings();
    const json = JSON.parse(raw) as Partial<ApiSettings>;
    return {
      providerLabel: typeof json.providerLabel === "string" ? json.providerLabel.slice(0, 40) : "",
      baseUrl: typeof json.baseUrl === "string" ? json.baseUrl.slice(0, 300) : "",
      apiKey: typeof json.apiKey === "string" ? json.apiKey.slice(0, 500) : "",
      model: typeof json.model === "string" ? json.model.slice(0, 120) : "",
    };
  } catch {
    return emptySettings();
  }
}

export function writeSettings(settings: ApiSettings) {
  const payload: ApiSettings = {
    providerLabel: settings.providerLabel.slice(0, 40),
    baseUrl: settings.baseUrl.slice(0, 300),
    apiKey: settings.apiKey.slice(0, 500),
    model: settings.model.slice(0, 120),
  };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(payload));
}

export function clearSettings() {
  localStorage.removeItem(SETTINGS_KEY);
}
