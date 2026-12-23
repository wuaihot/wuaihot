import { applyTrendsSourceCatalog } from "@/utils/sourceSubtypes";
import {
  catalogMatchesSurfaceStatus,
  mergedCatalogSurfaceMatchesStatus,
  mergeDirectoryAndReadCatalogs,
} from "@/utils/trendsCatalogSurfaceMerge.mjs";

const CACHE_KEY = "dailyhot:trends-source-catalog:v4";
const OUTAGE_RECOVERABLE_LEGACY_SOURCES = new Set([
  "douyin", "weibo", "baidu", "zhihu", "toutiao", "qq-news",
]);
const STALE_MS = 24 * 60 * 60 * 1000;
const REVALIDATE_MS = 5 * 60 * 1000;
const catalogRefreshUrl = (url, force = false) => {
  if (!url) return "";
  const separator = url.includes("?") ? "&" : "?";
  const revision = force ? Date.now() : Math.floor(Date.now() / REVALIDATE_MS);
  return `${url}${separator}_catalog=${revision}`;
};
const DIRECTORY_API = String(
  import.meta.env.VITE_TRENDS_DIRECTORY_API || "",
).replace(/\/$/, "");
const PUBLIC_API = String(
  import.meta.env.VITE_TRENDS_PUBLIC_API || "",
).replace(/\/$/, "");
const deriveDisplayApi = (publicApi, directoryApi) => {
  if (/\/public\/v1$/.test(publicApi)) {
    return publicApi.replace(/\/public\/v1$/, "/display/v1");
  }
  return directoryApi ? directoryApi + "/display/v1" : "";
};
const DISPLAY_API = String(
  import.meta.env.VITE_TRENDS_DISPLAY_API ||
    deriveDisplayApi(PUBLIC_API, DIRECTORY_API),
).replace(/\/$/, "");
const STATUS_API = DISPLAY_API ? DISPLAY_API + "/status" : "";

const catalogReadUrl = (url, force = false) => {
  if (!import.meta.env.PROD) return catalogRefreshUrl(url, force);
  const surface = url === DIRECTORY_API + "/catalog.json" ? "directory"
    : url === PUBLIC_API + "/catalog" ? "public"
    : url === DISPLAY_API + "/catalog" ? "display" : "status";
  return "/api/trends-catalog?surface=" + surface + (force ? "&force=1" : "") + "&revision=" + (force ? Date.now() : Math.floor(Date.now() / REVALIDATE_MS));
};
let loadingPromise = null;

const cachedCatalog = () => {
  if (typeof localStorage === "undefined") return null;
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
    if (!cached?.catalog || !Number.isFinite(cached?.storedAt)) return null;
    // A prior outage could persist a Directory-only snapshot with zero
    // readable surfaces and hide every homepage ranking on the next load.
    // Do not promote this poisoned cache back into Store authority.
    const sources = cached.catalog.sources;
    if (Array.isArray(sources) &&
        sources.some(source => OUTAGE_RECOVERABLE_LEGACY_SOURCES.has(source?.key)) &&
        !sources.some(source => source?.publicAvailable === true ||
          source?.displayAvailable === true)) return null;
    return cached;
  } catch {
    return null;
  }
};

const persistCatalog = (catalog) => {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ storedAt: Date.now(), catalog }));
  } catch {
    // Catalog persistence is an optimization only.
  }
};

// Production's same-origin Node proxy may become unreachable while the
// same public Catalog remains reachable from this site's explicitly CORS-
// admitted origin. No alternate host, credentials, redirect or 4xx fallback.
const mayReadDirectCatalog = (url) => {
  try {
    const target = new URL(url);
    if (target.protocol !== "https:" || target.username || target.password ||
        target.search || target.hash) return false;
    const configuredEndpoints = [
      DIRECTORY_API ? DIRECTORY_API + "/catalog.json" : "",
      PUBLIC_API ? PUBLIC_API + "/catalog" : "",
      DISPLAY_API ? DISPLAY_API + "/catalog" : "",
    ];
    // An untrusted URL never creates its own permission: compare against
    // the exact existing deployment-configured, read-only HTTPS endpoints.
    return configuredEndpoints.some((configured) => {
      if (!configured) return false;
      const allowed = new URL(configured);
      return allowed.protocol === "https:" && !allowed.username &&
        !allowed.password && !allowed.search && !allowed.hash &&
        allowed.origin === target.origin && allowed.pathname === target.pathname;
    });
  } catch {
    return false;
  }
};
const isCatalogTransportFailure = (error) =>
  error?.name === "AbortError" || error?.name === "TypeError" ||
  /^trends_catalog_http_5\d\d$/.test(String(error?.message || ""));

const fetchJsonCatalog = async (url, { force = false } = {}) => {
  if (!url) return null;
  const attempt = async (targetUrl, direct = false) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), direct ? 3000 :
      import.meta.env.PROD ? 4500 : 2200);
    try {
      const response = await fetch(targetUrl, {
        headers: { Accept: "application/json" },
        credentials: direct ? "omit" : import.meta.env.PROD ? "same-origin" : "omit",
        ...(direct ? { redirect: "error" } : {}),
        ...(force ? { cache: "no-store" } : {}),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("trends_catalog_http_" + response.status);
      const catalog = await response.json();
      if (!Array.isArray(catalog?.sources)) throw new Error("trends_catalog_invalid_payload");
      return catalog;
    } finally {
      clearTimeout(timer);
    }
  };
  const readWithSafeDirectRecovery = async () => {
    try {
      return await attempt(catalogReadUrl(url, force));
    } catch (error) {
      if (!import.meta.env.PROD || !mayReadDirectCatalog(url) ||
          !isCatalogTransportFailure(error)) throw error;
      return attempt(url, true);
    }
  };
  // Only authoritative Display transport errors receive an additional
  // bounded retry. Never retry or downgrade a provider 4xx/schema denial.
  if (url !== DISPLAY_API + "/catalog") return readWithSafeDirectRecovery();
  try {
    return await readWithSafeDirectRecovery();
  } catch (error) {
    if (error?.name !== "AbortError" && error?.name !== "TypeError") throw error;
    await new Promise(resolve => setTimeout(resolve, 350));
    return readWithSafeDirectRecovery();
  }
};

const fetchSurfaceStatus = async () => {
  if (!STATUS_API) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), import.meta.env.PROD ? 4000 : 1800);
  try {
    const separator = STATUS_API.includes("?") ? "&" : "?";
    const response = await fetch(import.meta.env.PROD ? catalogReadUrl(STATUS_API, true) : `${STATUS_API}${separator}_status=${Date.now()}`, {
      headers: { Accept: "application/json" },
      credentials: import.meta.env.PROD ? "same-origin" : "omit",
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const payload = await response.json();
    const firstPartyDisplay = payload?.data || payload;
    return firstPartyDisplay ? { firstPartyDisplay } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const fetchCatalog = async () => {
  if (!PUBLIC_API && !DISPLAY_API && !DIRECTORY_API) return null;
  const [directoryResult, publicResult, displayResult, statusResult] =
    await Promise.allSettled([
      fetchJsonCatalog(DIRECTORY_API ? DIRECTORY_API + "/catalog.json" : ""),
      fetchJsonCatalog(PUBLIC_API ? PUBLIC_API + "/catalog" : ""),
      fetchJsonCatalog(DISPLAY_API ? DISPLAY_API + "/catalog" : ""),
      fetchSurfaceStatus(),
    ]);
  const directoryCatalog =
    directoryResult.status === "fulfilled" ? directoryResult.value : null;
  const publicCatalog =
    publicResult.status === "fulfilled" ? publicResult.value : null;
  let displayCatalog =
    displayResult.status === "fulfilled" ? displayResult.value : null;
  // Directory describes possible sources, not permission to read rankings.
  // When BOTH read surfaces fail, a directory-only projection would mark
  // every managed homepage card unavailable despite working legacy APIs.
  // Preserve the last coherent Catalog or static cold-start sources.
  // Individual reads still fail closed for 401/403/404 and bad variants.
  if (!publicCatalog && !displayCatalog) {
    throw new Error("trends_read_catalog_surfaces_unavailable");
  }
  const surfaceStatus =
    statusResult.status === "fulfilled" ? statusResult.value : null;
  const displayStatus = surfaceStatus?.firstPartyDisplay || null;

  if (
    displayCatalog &&
    displayStatus &&
    !catalogMatchesSurfaceStatus(displayCatalog, displayStatus)
  ) {
    console.warn(
      "First-party Display Catalog does not match live status; forcing a fresh catalog read.",
    );
    try {
      const forcedDisplayCatalog = await fetchJsonCatalog(
        DISPLAY_API ? DISPLAY_API + "/catalog" : "",
        { force: true },
      );
      displayCatalog = catalogMatchesSurfaceStatus(
        forcedDisplayCatalog,
        displayStatus,
      )
        ? forcedDisplayCatalog
        : null;
    } catch {
      displayCatalog = null;
    }
  }

  const cachedSnapshot = cachedCatalog()?.catalog || null;
  // A current authoritative rejection must outrank yesterday's cached
  // Display availability. Status counts are not an authorization signal.
  const displayExplicitlyDenied =
    displayResult.status === "rejected" &&
    /^trends_catalog_http_(401|403|404)$/.test(
      String(displayResult.reason?.message || ""),
    );
  const coherentCachedCatalog =
    !displayExplicitlyDenied &&
    (!displayStatus ||
      mergedCatalogSurfaceMatchesStatus(
        cachedSnapshot,
        displayStatus,
        "displayAvailable",
      ))
      ? cachedSnapshot
      : null;
  const catalog = mergeDirectoryAndReadCatalogs({
    directoryCatalog,
    publicCatalog,
    displayCatalog,
    cachedCatalog: coherentCachedCatalog,
  });
  if (!catalog) {
    throw (
      directoryResult.reason ||
      publicResult.reason ||
      displayResult.reason ||
      new Error("trends_catalog_unavailable")
    );
  }
  applyTrendsSourceCatalog(catalog);
  persistCatalog(catalog);
  return catalog;
};

const revalidateCatalog = (fallbackCatalog = null) => {
  if (!loadingPromise) {
    loadingPromise = fetchCatalog()
      .catch((error) => {
        if (!fallbackCatalog) console.warn("Trends source catalog unavailable", error);
        return fallbackCatalog;
      })
      .finally(() => {
        loadingPromise = null;
      });
  }
  return loadingPromise;
};

export const preloadTrendsSourceCatalog = async ({ waitForRevalidation = false } = {}) => {
  const cached = cachedCatalog();
  const age = cached ? Date.now() - cached.storedAt : Number.POSITIVE_INFINITY;
  const fallbackCatalog = cached?.catalog && age <= STALE_MS ? cached.catalog : null;
  if (fallbackCatalog) {
    applyTrendsSourceCatalog(fallbackCatalog);
    const revalidating = revalidateCatalog(fallbackCatalog);
    // Ordinary pages can render immediately from cached taxonomy. A Display-
    // only source absent from that cache must await the *actual* admission
    // revalidation; returning stale cache while refreshing asynchronously
    // would fail the first ranking request even when the latest catalog is OK.
    return waitForRevalidation ? revalidating : fallbackCatalog;
  }
  return revalidateCatalog(null);
};

export const startTrendsSourceCatalogRevalidation = () => {
  if (typeof window === "undefined") return () => {};
  const refresh = () => {
    void revalidateCatalog(cachedCatalog()?.catalog || null);
  };
  const timer = window.setInterval(refresh, REVALIDATE_MS);
  const onFocus = () => refresh();
  const onVisibility = () => {
    if (document.visibilityState === "visible") refresh();
  };
  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", onFocus);
    document.removeEventListener("visibilitychange", onVisibility);
  };
};
