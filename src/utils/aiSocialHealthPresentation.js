// A snapshot's generatedAt is not evidence that any upstream account was collected.
// Keep this presentation check independent of the server publisher's own health claims.
const MAX_SUCCESS_AGE_MS = 30 * 60 * 1000;
export function isSocialSourceHealthy(feed, now = Date.now()) {
  if (!Number.isFinite(now) || feed?.status !== 'ok' || feed?.stale === true) return false;
  const at = Date.parse(String(feed?.lastSuccessfulAt || ''));
  return Number.isFinite(at) && at <= now + 60_000 && now - at <= MAX_SUCCESS_AGE_MS;
}
export function socialSourceHealthSummary(payload, now = Date.now()) {
  if (payload?.mode !== 'snapshot' || !Array.isArray(payload.feeds) || !payload.feeds.length || !Number.isFinite(now)) return null;
  const feeds = payload.feeds;
  const healthyCount = feeds.filter(feed => isSocialSourceHealthy(feed, now)).length;
  const successes = feeds.map(feed => Date.parse(String(feed?.lastSuccessfulAt || '')))
    .filter(at => Number.isFinite(at) && at <= now + 60_000);
  const latestSuccessAt = successes.length ? new Date(Math.max(...successes)).toISOString() : null;
  return {
    sourceCount: feeds.length,
    healthyCount,
    state: healthyCount === feeds.length ? 'healthy' : healthyCount === 0 ? 'unavailable' : 'partial',
    latestSuccessAt,
  };
}

// A successfully downloaded snapshot is not evidence that the underlying
// author feeds are current. This label deliberately ignores generatedAt.
export function socialSnapshotStatusLabel(payload,visibleItems=0,locale='zh-CN',now=Date.now()) {
  const summary=socialSourceHealthSummary(payload,now);
  if(!summary)return null;
  const count=Number.isSafeInteger(visibleItems)&&visibleItems>=0?visibleItems:0;
  const phrases={
    'zh-CN':['仅历史快照 · {n} 条（采集未恢复）','部分来源未更新 · {n} 条','已读取最新快照 · {n} 条'],
    'zh-TW':['僅歷史快照 · {n} 則（採集未恢復）','部分來源未更新 · {n} 則','已讀取最新快照 · {n} 則'],
    en:['Historical snapshot only · {n} items (collection unavailable)','Partially stale snapshot · {n} items','Latest collected snapshot · {n} items'],
    ja:['過去の記録のみ · {n} 件（収集停止中）','一部未更新 · {n} 件','最新の収集済み記録 · {n} 件'],
    ko:['이전 기록만 · {n}건 (수집 오류)','일부 수집 중단 · {n}건','최신 수집 기록 · {n}건'],
  };
  const texts=phrases[locale]||phrases['zh-CN'];
  const index=summary.state==='unavailable'?0:summary.state==='partial'?1:2;
  return texts[index].replace('{n}',String(count));
}
