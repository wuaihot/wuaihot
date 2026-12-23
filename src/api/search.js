const SEARCH_PREVIEW_CACHE_MS = 20_000;
const DISCOVER_CACHE_MS = 60_000;
const REQUEST_TIMEOUT_MS = 7500;
const MAX_PREVIEW_ENTRIES = 40;

const previewCache = new Map();
const previewInflight = new Map();
let discoverCache = null;
let discoverInflight = null;

const emptySearchResult = (query = "", degraded = false) => ({
  schema: "trends-search-v1",
  surface: "fallback",
  query,
  scope: "all",
  range: "7d",
  sort: "relevance",
  total: 0,
  hasMore: false,
  generatedAt: new Date().toISOString(),
  items: [],
  facets: {
    counts: { live: 0, history: 0, topics: 0 },
    categories: [],
    sources: [],
  },
  degraded,
});

const emptyDiscoverResult = (degraded = false) => ({
  schema: "trends-discover-v1",
  surface: "fallback",
  generatedAt: new Date().toISOString(),
  suggestedQueries: [],
  guessYouWatch: [],
  globalHotBoard: [],
  categoryHotBoards: [],
  degraded,
});

const buildSameOriginUrl = (pathname, params = {}) => {
  const sp = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && String(val) !== "") {
      sp.set(key, String(val));
    }
  }
  const qs = sp.toString();
  return qs ? `${pathname}?${qs}` : pathname;
};

const fetchSameOriginJson = async (pathname, params) => {
  const targetUrl = buildSameOriginUrl(pathname, params);
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;
  try {
    const response = await fetch(targetUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
};

const normalizeParams = (params = {}) => {
  const clean = {};
  const q = String(params.q || "").trim();
  if (q) clean.q = q;
  if (params.scope && params.scope !== "all") clean.scope = String(params.scope);
  if (params.range) clean.range = String(params.range);
  if (params.sort) clean.sort = String(params.sort);
  if (params.source) clean.source = String(params.source);
  if (params.category) clean.category = String(params.category);
  if (params.limit) clean.limit = Number(params.limit);
  if (typeof params.offset === "number" && params.offset > 0) clean.offset = Number(params.offset);
  return clean;
};

export const searchGlobalItems = async (params = {}) => {
  const clean = normalizeParams(params);
  if (!clean.q) return emptySearchResult("", false);
  const key = JSON.stringify(clean);

  const cached = previewCache.get(key);
  if (cached && Date.now() - cached.at < SEARCH_PREVIEW_CACHE_MS) {
    return cached.data;
  }

  if (previewInflight.has(key)) {
    return previewInflight.get(key);
  }

  const request = fetchSameOriginJson("/api/search", clean)
    .then((json) => {
      const payload = json?.data;
      if (!payload || !Array.isArray(payload.items)) {
        return emptySearchResult(clean.q, true);
      }
      previewCache.set(key, { at: Date.now(), data: payload });
      if (previewCache.size > MAX_PREVIEW_ENTRIES) {
        const oldest = previewCache.keys().next().value;
        if (oldest) previewCache.delete(oldest);
      }
      return payload;
    })
    .catch(() => {
      if (cached?.data) return cached.data;
      return emptySearchResult(clean.q, true);
    })
    .finally(() => {
      if (previewInflight.get(key) === request) {
        previewInflight.delete(key);
      }
    });

  previewInflight.set(key, request);
  return request;
};

export const fetchSearchPreview = (query, limit = 8) =>
  searchGlobalItems({ q: query, scope: "all", range: "7d", sort: "relevance", limit });

export const fetchSearchDiscover = async (options = {}) => {
  const force = options.force === true;
  if (!force && discoverCache && Date.now() - discoverCache.at < DISCOVER_CACHE_MS) {
    return discoverCache.data;
  }
  if (!force && discoverInflight) {
    return discoverInflight;
  }

  const params = {
    suggest_limit: options.suggestLimit || 24,
    board_limit: options.boardLimit || 12,
    category_limit: options.categoryLimit || 8,
  };
  if (force) params.cache = "false";

  const request = fetchSameOriginJson("/api/search/discover", params)
    .then((json) => {
      const payload = json?.data;
      if (!payload || !Array.isArray(payload.globalHotBoard)) {
        return emptyDiscoverResult(true);
      }
      discoverCache = { at: Date.now(), data: payload };
      return payload;
    })
    .catch(() => {
      if (discoverCache?.data) return discoverCache.data;
      return emptyDiscoverResult(true);
    })
    .finally(() => {
      if (discoverInflight === request) {
        discoverInflight = null;
      }
    });

  discoverInflight = request;
  return request;
};
