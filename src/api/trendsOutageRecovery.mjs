// Emergency legacy fallback for six *verified* first-party homepage rankings.
// Only an upstream transport outage may select the old API. Never override
// Trends admission/variant denials, or treat an invalid body as valid data.
const VERIFIED_LEGACY_DEFAULTS = new Map([
  ["douyin", new Set(["", "hot"])],
  ["weibo", new Set(["", "hot"])],
  ["baidu", new Set(["", "realtime"])],
  ["zhihu", new Set(["", "hot"])],
  ["toutiao", new Set(["", "hot"])],
  ["qq-news", new Set(["", "hot"])],
]);

export const isTrendsTransportOutage = (error) => {
  const message = String(error?.message || "");
  // Provider 401/403/404 and payload/schema failures must never fall back.
  return /^(?:trends_(?:display|public)_http_(?:500|502|503|504|520|522|524)|trends_(?:display|public)_api_unavailable)$/.test(message)
    || error?.name === "AbortError"
    || (error?.name === "TypeError"
      && /^(?:Failed to fetch|NetworkError when attempting to fetch resource\.?|Load failed)$/.test(message));
};

// The Public path historically allowed generic legacy recovery. That must
// not turn a legitimate 4xx/admission denial or invalid body into a 200 from
// an old provider: this guard covers BOTH Public and Display.
export const isTrendsExplicitReadDenial = (error) => {
  const status = Number(error?.status);
  if ([400, 401, 403, 404, 409, 422, 429].includes(status)) return true;
  return /^(?:trends_(?:public|display)_http_(?:400|401|403|404|409|422|429)|trends_(?:public|display)_invalid_payload|trends_variant_not_enabled)$/.test(
    String(error?.message || ""),
  ) || error?.invalidPayload === true;
};

export const mayUseVerifiedLegacyOnDisplayOutage = ({
  source, params = {}, error, catalogVariant, catalogVariantApproved = false,
} = {}) => {
  if (!isTrendsTransportOutage(error) || catalogVariant === null) return false;
  const allowed = VERIFIED_LEGACY_DEFAULTS.get(source);
  if (!allowed) return false;
  const requested = String(params?.variant ?? params?.type ?? "").trim();
  if (!allowed.has(requested)) return false;
  // A known rejected Catalog subtype remains denied on every fallback route.
  return catalogVariant === undefined || catalogVariantApproved === true;
};
