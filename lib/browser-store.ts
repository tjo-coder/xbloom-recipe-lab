import { emptyStore, normalizeStore, type LibraryStore } from "./library";
import { emptySettings, type ApiSettings } from "./upstream";

export const LIBRARY_KEY = "xbloom-lab.library.v1";
export const SETTINGS_KEY = "xbloom-lab.settings.v1";
export const LOCALE_KEY = "xbloom-lab.locale";
export const THEME_KEY = "xbloom-lab.theme";
export const AI_CHAT_KEY = "xbloom-lab.ai-chat.v1";
export const AI_CHAT_MAX_TURNS = 12;

export type AiChatTurn = {
  id: string;
  role: "user" | "assistant";
  mode: "adjust" | "create";
  request: string;
  at: string;
  noteZh?: string;
  noteEn?: string;
  appliedRecipeId?: string;
};

function readAiChatStore(): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(AI_CHAT_KEY);
    if (!raw) return {};
    const json = JSON.parse(raw) as unknown;
    return json && typeof json === "object" && !Array.isArray(json) ? (json as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function normalizeTurn(value: unknown): AiChatTurn | null {
  if (!value || typeof value !== "object") return null;
  const turn = value as Record<string, unknown>;
  if (turn.role !== "user" && turn.role !== "assistant") return null;
  if (typeof turn.request !== "string") return null;
  const note = (key: "noteZh" | "noteEn") =>
    typeof turn[key] === "string" ? (turn[key] as string).slice(0, 240) : undefined;
  return {
    id: typeof turn.id === "string" ? turn.id.slice(0, 80) : "",
    role: turn.role,
    mode: turn.mode === "create" ? "create" : "adjust",
    request: turn.request.slice(0, 2000),
    at: typeof turn.at === "string" ? turn.at : "",
    noteZh: note("noteZh"),
    noteEn: note("noteEn"),
    appliedRecipeId: typeof turn.appliedRecipeId === "string" ? turn.appliedRecipeId.slice(0, 80) : undefined,
  };
}

export function readAiChat(context: string): AiChatTurn[] {
  const value = readAiChatStore()[context];
  if (!Array.isArray(value)) return [];
  return value
    .map(normalizeTurn)
    .filter((turn): turn is AiChatTurn => turn !== null)
    .slice(-AI_CHAT_MAX_TURNS);
}

export function writeAiChat(context: string, turns: AiChatTurn[]) {
  try {
    const store = readAiChatStore();
    store[context] = turns.slice(-AI_CHAT_MAX_TURNS);
    localStorage.setItem(AI_CHAT_KEY, JSON.stringify(store));
  } catch {
    // Storage can be full or blocked; the panel keeps working in memory.
  }
}

export function clearAiChat(context: string) {
  try {
    const store = readAiChatStore();
    delete store[context];
    localStorage.setItem(AI_CHAT_KEY, JSON.stringify(store));
  } catch {
    // Nothing to clear when storage is unavailable.
  }
}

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
