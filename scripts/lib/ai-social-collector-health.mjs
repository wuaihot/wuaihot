// Publication-time source health is distinct from the collector's generatedAt.
// A newly written snapshot must never make a failed upstream appear fresh.
export const AI_SOCIAL_SOURCE_STALE_SECONDS = 20 * 60;
export const AI_SOCIAL_X_PARSER_VERSION = 'relay-timeline-literal-v1';

export function sourceCollectionHealth(feed, at, staleSeconds = AI_SOCIAL_SOURCE_STALE_SECONDS) {
  const timestamp = Date.parse(String(at || ''));
  const success = Date.parse(String(feed?.lastSuccessfulAt || ''));
  const age = Number.isFinite(timestamp) && Number.isFinite(success)
    ? Math.floor((timestamp - success) / 1000) : null;
  const validAge = age !== null && age >= -60;
  const lastSuccessAgeSeconds = validAge ? Math.max(0, age) : null;
  const status = String(feed?.status || 'unknown');
  const threadStatus = String(feed?.threadStatus || 'not-required');
  let freshnessState = 'unknown';
  if (status === 'failed') freshnessState = 'failed';
  else if (status === 'ok' && validAge) {
    freshnessState = lastSuccessAgeSeconds > staleSeconds ? 'stale'
      : threadStatus === 'partial' ? 'partial' : 'healthy';
  }
  return {lastSuccessAgeSeconds, freshnessState};
}

export function socialCollectionHealth(feeds, generatedAt) {
  const rows = (Array.isArray(feeds) ? feeds : []).map(feed => ({
    ...feed, ...sourceCollectionHealth(feed, generatedAt),
  }));
  const counts = {healthy:0, partial:0, stale:0, failed:0, unknown:0};
  for (const row of rows) counts[row.freshnessState]++;
  return {
    feeds: rows,
    summary: {asOf:generatedAt, sourceCount:rows.length, ...counts},
  };
}
