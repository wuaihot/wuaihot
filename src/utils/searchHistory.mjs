const STORAGE_KEY = "wuaihot:search-history:v1";
export const BOARD_TAB_STORAGE_KEY = "wuaihot:search-board-tab:v1";
export const BOARD_TAB_CHANGE_EVENT = "wuaihot:search-board-tab-change";
const MAX_HISTORY_ITEMS = 16;
const MAX_QUERY_LEN = 80;

const hasStorage = () => {
  try {
    return typeof window !== "undefined" && Boolean(window.localStorage);
  } catch {
    return false;
  }
};

const normalizeEntryList = (rawList) => {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set();
  const normalized = [];
  for (const entry of rawList) {
    const query = String(entry?.query ?? entry ?? "").trim().slice(0, MAX_QUERY_LEN);
    const key = query.toLowerCase();
    if (!query || seen.has(key)) continue;
    seen.add(key);
    normalized.push({
      query,
      ts: Number.isFinite(Number(entry?.ts)) ? Number(entry.ts) : Date.now(),
    });
    if (normalized.length >= MAX_HISTORY_ITEMS) break;
  }
  return normalized;
};

export const readSearchHistory = () => {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return normalizeEntryList(JSON.parse(raw));
  } catch {
    return [];
  }
};

const persistHistory = (items) => {
  if (!hasStorage()) return items;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota or storage restriction failures cleanly.
  }
  return items;
};

export const recordSearchHistory = (query) => {
  const clean = String(query || "").trim().slice(0, MAX_QUERY_LEN);
  if (!clean) return readSearchHistory();
  const lower = clean.toLowerCase();
  const current = readSearchHistory().filter((item) => item.query.toLowerCase() !== lower);
  const next = [{ query: clean, ts: Date.now() }, ...current].slice(0, MAX_HISTORY_ITEMS);
  return persistHistory(next);
};

export const removeSearchHistoryItem = (query) => {
  const lower = String(query || "").trim().toLowerCase();
  const next = readSearchHistory().filter((item) => item.query.toLowerCase() !== lower);
  return persistHistory(next);
};

export const clearSearchHistory = () => {
  if (hasStorage()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access failure cleanly.
    }
  }
  return [];
};

const normalizeBoardTabKey = (tabKey, fallback = "global") => {
  const clean = String(tabKey || "")
    .trim()
    .slice(0, 48);
  return clean || fallback;
};

export const readPreferredBoardTab = (fallback = "global") => {
  const safeFallback = normalizeBoardTabKey(fallback, "global");
  if (!hasStorage()) return safeFallback;
  try {
    const raw = window.localStorage.getItem(BOARD_TAB_STORAGE_KEY);
    return normalizeBoardTabKey(raw, safeFallback);
  } catch {
    return safeFallback;
  }
};

export const savePreferredBoardTab = (tabKey) => {
  const clean = normalizeBoardTabKey(tabKey, "global");
  if (hasStorage()) {
    try {
      window.localStorage.setItem(BOARD_TAB_STORAGE_KEY, clean);
      window.dispatchEvent(
        new CustomEvent(BOARD_TAB_CHANGE_EVENT, {
          detail: { tab: clean },
        }),
      );
    } catch {
      // Ignore quota or storage restriction failures cleanly.
    }
  }
  return clean;
};
