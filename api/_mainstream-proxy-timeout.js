// Only the six first-party mainstream homepage rankings use this bounded
// outage fallback. Other proxy APIs retain their existing deadlines.
const MAINSTREAM_RANKING_PATHS = new Set([
  "douyin", "weibo", "baidu", "zhihu", "toutiao", "qq-news",
]);

export const MAINSTREAM_PRIMARY_TIMEOUT_MS = 4500;
export const MAINSTREAM_PUBLIC_FALLBACK_TIMEOUT_MS = 11000;

// Rate-limit and other 4xx responses are admission decisions, not outages.
// Scope this stricter rule to the six mainstream rankings; other adapters
// retain their previous explicit 401/403/404 behavior.
export const isMainstreamProxyAdmissionDenial = (pathValue, status) =>
  MAINSTREAM_RANKING_PATHS.has(pathValue)
  && Number.isInteger(status) && status >= 400 && status < 500;

// This is not an admission override: the caller must still fail closed on
// HTTP 401/403/404, preserve token isolation, and validate JSON content.
export const resolveMainstreamProxyTimeoutMs = (
  pathValue,
  { method = "GET", isPublicFallback = false, hasAlternative = true } = {},
) => {
  if (!MAINSTREAM_RANKING_PATHS.has(pathValue)) return 0;
  if (method !== "GET" && method !== "HEAD") return 0;
  // Without a second candidate, do not penalize a slow but valid primary.
  return isPublicFallback || !hasAlternative
    ? MAINSTREAM_PUBLIC_FALLBACK_TIMEOUT_MS
    : MAINSTREAM_PRIMARY_TIMEOUT_MS;
};
