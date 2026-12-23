// Source time, not HTTP/cache observation time, determines snapshot freshness.
// Display-only guard: never alters ingestion, licensing or source admission.
export const XHS_PGY_HARD_STALE_MS = 48 * 60 * 60 * 1000;
const PERIOD = /^(read|like|collect)-(3d|7d|14d|30d)$/;
export const isXhsPgyHardStale = (source, variant, updatedAt, now = Date.now()) => {
  if (source !== "xiaohongshu" || !PERIOD.test(String(variant || "")) ||
      typeof updatedAt !== "string" || !/Z$/.test(updatedAt) ||
      !Number.isFinite(now)) return false;
  const collectedAt = Date.parse(updatedAt);
  return Number.isFinite(collectedAt) && collectedAt <= now &&
    now - collectedAt > XHS_PGY_HARD_STALE_MS;
};
export const xhsPgyStaleLabel = locale => {
  const language = String(locale || "en").toLowerCase();
  if (language.startsWith("zh-tw") || language.startsWith("zh-hk")) return "超過48小時未更新";
  if (language.startsWith("zh")) return "超过48小时未更新";
  if (language.startsWith("ja")) return "48時間以上更新なし";
  if (language.startsWith("ko")) return "48시간 이상 업데이트 없음";
  return "Not updated for 48+ hours";
};
