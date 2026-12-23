const REQUEST_TIMEOUT_MS = 6500;
const SEARCH_CACHE_FRESH_MS = 20_000;
const SEARCH_CACHE_STALE_MS = 90_000;
const DISCOVER_CACHE_FRESH_MS = 60_000;
const DISCOVER_CACHE_STALE_MS = 600_000;
const MAX_CACHE_ENTRIES = 160;

const responseCache = new Map();
const inflightRequests = new Map();

const trimBase = (value) => String(value || "").trim().replace(/\/$/, "");

const queryFirst = (value, fallback = "") =>
  Array.isArray(value) ? String(value[0] ?? fallback) : String(value ?? fallback);

const boundedInt = (value, fallback, min, max) => {
  const parsed = Number.parseInt(queryFirst(value, String(fallback)), 10);
  return Math.max(min, Math.min(max, Number.isFinite(parsed) ? parsed : fallback));
};

const getTrendsEndpoints = (env, suffix) => {
  const cleanSuffix = String(suffix || "").replace(/^\/+/, "");
  const display = trimBase(env.VITE_TRENDS_DISPLAY_API || env.TRENDS_DISPLAY_API);
  const publicApi = trimBase(env.VITE_TRENDS_PUBLIC_API || env.TRENDS_PUBLIC_API);
  const directory = trimBase(env.VITE_TRENDS_DIRECTORY_API || env.TRENDS_DIRECTORY_API);

  const candidates = [];
  if (display) candidates.push({ provider: "trends-display", base: display });
  if (publicApi) {
    const derivedDisplay = publicApi.endsWith("/public/v1")
      ? publicApi.replace(/\/public\/v1$/, "/display/v1")
      : "";
    if (derivedDisplay && !display) {
      candidates.push({ provider: "trends-display", base: derivedDisplay });
    }
    candidates.push({ provider: "trends-public", base: publicApi });
  }
  if (directory && !display && !publicApi) {
    candidates.push({ provider: "trends-display", base: `${directory}/display/v1` });
  }

  const seen = new Set();
  return candidates
    .map((entry) => ({
      provider: entry.provider,
      url: `${entry.base}/${cleanSuffix}`,
    }))
    .filter((entry) => {
      if (!/^https?:\/\//i.test(entry.url) || seen.has(entry.url)) return false;
      seen.add(entry.url);
      return true;
    });
};

const getDailyHotEndpoints = (env, suffix) => {
  const cleanSuffix = String(suffix || "").replace(/^\/+/, "");
  const bases = [
    trimBase(env.INTERNAL_API_BASE_URL),
    trimBase(env.INTERNAL_API_FALLBACK_BASE_URL),
    trimBase(env.VITE_GLOBAL_API),
    trimBase(env.VITE_GLOBAL_API2),
  ].filter((base) => /^https?:\/\//i.test(base));

  const seen = new Set();
  return bases
    .map((base) => ({ provider: "dailyhot-api", url: `${base}/${cleanSuffix}` }))
    .filter((entry) => {
      if (seen.has(entry.url)) return false;
      seen.add(entry.url);
      return true;
    });
};

const isValidSearchPayload = (payload) => {
  const data = payload?.data;
  return Boolean(
    data &&
      typeof data === "object" &&
      Array.isArray(data.items) &&
      data.facets &&
      typeof data.total === "number",
  );
};

const isValidDiscoverPayload = (payload) => {
  const data = payload?.data;
  return Boolean(
    data &&
      typeof data === "object" &&
      Array.isArray(data.suggestedQueries) &&
      Array.isArray(data.globalHotBoard) &&
      Array.isArray(data.categoryHotBoards),
  );
};

const pruneCache = () => {
  if (responseCache.size <= MAX_CACHE_ENTRIES) return;
  const oldestKey = responseCache.keys().next().value;
  if (oldestKey) responseCache.delete(oldestKey);
};

const fetchJsonWithCoalescing = async ({
  cacheKey,
  candidates,
  searchParams,
  freshMs,
  staleMs,
  validate,
  fetchImpl,
  bypassCache = false,
}) => {
  const now = Date.now();
  const cached = responseCache.get(cacheKey);
  if (!bypassCache && cached && now - cached.at < freshMs) {
    return { ok: true, payload: cached.payload, provider: cached.provider, cacheState: "hit" };
  }

  const runFetch = async () => {
    let lastError = null;
    for (const candidate of candidates) {
      try {
        const target = new URL(candidate.url);
        for (const [k, v] of searchParams.entries()) {
          target.searchParams.set(k, v);
        }
        const upstream = await fetchImpl(target.toString(), {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (!upstream.ok) {
          lastError = new Error(`HTTP ${upstream.status} from ${candidate.provider}`);
          continue;
        }
        const json = await upstream.json();
        if (!validate(json)) {
          lastError = new Error(`Invalid schema from ${candidate.provider}`);
          continue;
        }
        const payload = { code: 200, data: json.data };
        responseCache.set(cacheKey, {
          at: Date.now(),
          payload,
          provider: candidate.provider,
        });
        pruneCache();
        return {
          ok: true,
          payload,
          provider: candidate.provider,
          cacheState: "fresh",
        };
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error("No healthy search upstream");
  };

  if (!bypassCache && inflightRequests.has(cacheKey)) {
    return inflightRequests.get(cacheKey);
  }

  const promise = runFetch().catch((error) => {
    if (cached && Date.now() - cached.at < staleMs) {
      return {
        ok: true,
        payload: cached.payload,
        provider: `${cached.provider}:stale`,
        cacheState: "stale",
      };
    }
    throw error;
  });

  if (!bypassCache) inflightRequests.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    if (!bypassCache && inflightRequests.get(cacheKey) === promise) {
      inflightRequests.delete(cacheKey);
    }
  }
};

const sendJson = (res, status, payload, headers = {}) => {
  res.status(status);
  res.setHeader("content-type", "application/json; charset=utf-8");
  for (const [k, v] of Object.entries(headers)) {
    res.setHeader(k, v);
  }
  res.send(JSON.stringify(payload));
};

export const handleSearchApi = async ({
  req,
  res,
  pathValue,
  fetchImpl = fetch,
  env = process.env,
}) => {
  const route = String(pathValue || "").replace(/^\/+/, "");
  const isSearch = route === "search";
  const isDiscover = route === "search/discover";
  if (!isSearch && !isDiscover) return false;

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("allow", "GET, HEAD");
    sendJson(res, 405, { code: 405, message: "Method not allowed" }, { "cache-control": "no-store" });
    return true;
  }

  const bypassCache = queryFirst(req.query?.cache, "true") === "false";

  if (isSearch) {
    const q = queryFirst(req.query?.q, "").trim();
    if (!q || q.length > 120) {
      sendJson(
        res,
        400,
        {
          code: 400,
          error: {
            code: "invalid_search_query",
            message: "Query parameter q (1..120 chars) is required.",
          },
        },
        { "cache-control": "no-store" },
      );
      return true;
    }

    const params = new URLSearchParams();
    params.set("q", q);
    const scope = queryFirst(req.query?.scope, "all").trim().toLowerCase();
    if (["all", "live", "history", "topics"].includes(scope)) params.set("scope", scope);
    const range = queryFirst(req.query?.range, "7d").trim().toLowerCase();
    if (["24h", "7d", "30d", "all"].includes(range)) params.set("range", range);
    const sort = queryFirst(req.query?.sort, "relevance").trim().toLowerCase();
    if (["relevance", "recent", "rank"].includes(sort)) params.set("sort", sort);

    const source = queryFirst(req.query?.source, "").trim();
    if (source) params.set("source", source);
    const category = queryFirst(req.query?.category, "").trim();
    if (category) params.set("category", category);

    params.set("limit", String(boundedInt(req.query?.limit, 24, 1, 50)));
    params.set("offset", String(boundedInt(req.query?.offset, 0, 0, 500)));

    const candidates = [
      ...getTrendsEndpoints(env, "search"),
      ...getDailyHotEndpoints(env, "search"),
    ];

    if (candidates.length === 0) {
      sendJson(
        res,
        503,
        { code: 503, error: { code: "search_unconfigured", message: "Search upstream is not configured." } },
        { "cache-control": "no-store" },
      );
      return true;
    }

    try {
      const result = await fetchJsonWithCoalescing({
        cacheKey: `search:${params.toString()}`,
        candidates,
        searchParams: params,
        freshMs: SEARCH_CACHE_FRESH_MS,
        staleMs: SEARCH_CACHE_STALE_MS,
        validate: isValidSearchPayload,
        fetchImpl,
        bypassCache,
      });
      sendJson(res, 200, result.payload, {
        "cache-control": bypassCache
          ? "no-store"
          : "public, max-age=20, s-maxage=30, stale-while-revalidate=60",
        "x-wuaihot-search-provider": result.provider,
        "x-wuaihot-search-cache": result.cacheState,
      });
      return true;
    } catch {
      sendJson(
        res,
        502,
        { code: 502, error: { code: "search_upstream_failed", message: "Search upstream unavailable." } },
        { "cache-control": "no-store" },
      );
      return true;
    }
  }

  const params = new URLSearchParams();
  params.set("suggest_limit", String(boundedInt(req.query?.suggest_limit, 24, 4, 30)));
  params.set("board_limit", String(boundedInt(req.query?.board_limit, 12, 4, 20)));
  params.set("category_limit", String(boundedInt(req.query?.category_limit, 8, 3, 15)));

  const candidates = [
    ...getTrendsEndpoints(env, "search/discover"),
    ...getDailyHotEndpoints(env, "search/discover"),
  ];

  if (candidates.length === 0) {
    sendJson(
      res,
      503,
      { code: 503, error: { code: "discover_unconfigured", message: "Discovery upstream is not configured." } },
      { "cache-control": "no-store" },
    );
    return true;
  }

  try {
    const result = await fetchJsonWithCoalescing({
      cacheKey: `discover:${params.toString()}`,
      candidates,
      searchParams: params,
      freshMs: DISCOVER_CACHE_FRESH_MS,
      staleMs: DISCOVER_CACHE_STALE_MS,
      validate: isValidDiscoverPayload,
      fetchImpl,
      bypassCache,
    });
    sendJson(res, 200, result.payload, {
      "cache-control": bypassCache
        ? "no-store"
        : "public, max-age=60, s-maxage=90, stale-while-revalidate=180",
      "x-wuaihot-search-provider": result.provider,
      "x-wuaihot-search-cache": result.cacheState,
    });
    return true;
  } catch {
    sendJson(
      res,
      502,
      { code: 502, error: { code: "discover_upstream_failed", message: "Discovery upstream unavailable." } },
      { "cache-control": "no-store" },
    );
    return true;
  }
};
