// Assemble one Worlds conversation list without converting preserved history into
// fresh ranking evidence. Beijing is the competition topic's authoritative day.
const FRESH_MS = 90 * 60000;
const FUTURE_MS = 5 * 60000;
export const WORLDS_HOT_LIST_MIN = 8;

// Editorial stories retain newest-first order, but topics arrive in a
// deliberately ranked today-first/history-second sequence. Never let
// alphabetical title sorting discard the freshness decision.
export function orderWorldsUnifiedUpdates(officialStories, rankedTopics) {
  const official = (Array.isArray(officialStories) ? officialStories : []).slice();
  official.sort((a,b) => {
    const time = value => {
      const parsed = Date.parse(String(value?.publishedAt || ''));
      return Number.isFinite(parsed) ? parsed : 0;
    };
    return time(b)-time(a) || String(a?.title || '').localeCompare(String(b?.title || ''));
  });
  return [...official,...(Array.isArray(rankedTopics) ? rankedTopics : [])];
}

const timestamp = value => {
  const n = Date.parse(String(value || ''));
  return Number.isFinite(n) ? n : null;
};
const beijingDay = time => new Date(time + 8 * 3600000).toISOString().slice(0, 10);
const sourceUrl = value => {
  try {
    const u = new URL(String(value || ''));
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password
      ? u.href : '';
  } catch { return ''; }
};
// A Hupu search landing page is not an independently opened ranked story.
// Preserve actual Hupu articles and other platforms' native hot-search URLs.
const rankedSourceUrl = source => {
  const url=sourceUrl(source?.url);
  if(!url)return '';
  // URL provenance is authoritative even if the upstream sourceKey is wrong.
  // Do not count a Hupu search landing as proof under another source label.
  const u=new URL(url);
  const h=u.hostname.toLowerCase();
  if((h==='hupu.com'||h.endsWith('.hupu.com'))&&
     /^\/search\/?$/i.test(u.pathname)&&
     (u.searchParams.has('q')||u.searchParams.has('query')))return '';
  return url;
};
const titleIdentity = value => String(value || '').trim().normalize('NFKC')
  .toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
// Defense in depth for upstream test/homework noise: do not let an aged
// simulated Worlds result re-enter the visible list through archive fallback.
// Keep this narrow: legitimate brackets, draws, scores and analysis must pass.
const isSyntheticWorldsTopic = value => {
  const title = String(value || '').normalize('NFKC').replace(/\s+/g, '');
  return /(?:S16|世界赛|全球总决赛).*?(?:结果模拟|赛程模拟|瑞士轮作业|赛事作业)/i.test(title);
};

// Any verified ranking observation today remains today's topic after it
// drops off the ranking. This is NOT a claim it is still live now.
// The topic's first wave may have started on an earlier Beijing date.
export function isWorldsTodayHot(item, now = Date.now()) {
  if (!Number.isFinite(now)) return false;
  const started = timestamp(item?.currentWaveStartedAt);
  const observed = timestamp(item?.lastSeenAt);
  if (started === null || observed === null || started > observed ||
      started > now + FUTURE_MS || observed > now + FUTURE_MS) return false;
  return beijingDay(observed) === beijingDay(now);
}

// Archive first/last timestamps are actual provider-specific ranking samples.
// They remain today's evidence even if the topic began yesterday; a fresh
// archive response alone is not evidence.
export function isWorldsArchivedTodayHot(item,now=Date.now()){
  return isWorldsTodayHot({
    currentWaveStartedAt:item?.firstSeenAt,
    lastSeenAt:item?.lastSeenAt,
  },now);
}

// Returns genuine new/current topics first. Old topics (including still-sampled
// long-lived waves) are explicitly labelled history and are used only if
// today's topics do not meet the intended density. No invented or re-ranked heat.
export function selectWorldsHotMix(liveEvents, historicEvents, { now = Date.now(), minimum = WORLDS_HOT_LIST_MIN } = {}) {
  if (!Number.isFinite(now) || !Number.isInteger(minimum) || minimum < 1 || minimum > 100)
    throw Error('invalid_worlds_hot_mix_options');
  const live = (Array.isArray(liveEvents) ? liveEvents : [])
    .map(item=>{
      if(!item)return null;
      // Malformed/missing ranked-source arrays are not usable provenance.
      if(!Array.isArray(item.sources))return null;
      const original=item.sources;
      const sources=original.filter(source=>rankedSourceUrl(source));
      if(sources.length===original.length)return item;
      // Upstream aggregates can contain the rejected Hupu search's rank/heat.
      // Do not retain its corroboration count or claim an unverifiable score.
      const ranks=sources.map(source=>Number(source?.rank))
        .filter(rank=>Number.isSafeInteger(rank)&&rank>0);
      return {...item,sources,
        sourceCount:new Set(sources.map(source=>source?.sourceKey).filter(Boolean)).size,
        bestRank:ranks.length?Math.min(...ranks):null,
        score:null,scoreMethod:''};
    })
    .filter(item =>
    item && String(item.title || '').trim() && !isSyntheticWorldsTopic(item.title) &&
    item.sources.length>0 &&
    timestamp(item.lastSeenAt) !== null &&
    timestamp(item.lastSeenAt) <= now + FUTURE_MS
  );
  const today = live.filter(item => isWorldsTodayHot(item, now))
    .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) ||
      (timestamp(b.lastSeenAt) || 0) - (timestamp(a.lastSeenAt) || 0))
    .map(event => ({event, origin:'live', freshness:'today'}));
  const validArchive = (Array.isArray(historicEvents) ? historicEvents : [])
    .filter(item => item && String(item.title || '').trim() &&
      !isSyntheticWorldsTopic(item.title) && rankedSourceUrl(item) &&
      Number(item.bestRank) > 0 && timestamp(item.lastSeenAt) !== null &&
      timestamp(item.lastSeenAt) <= now + FUTURE_MS);
  // Consolidate multiple variants/platforms carrying the exact same normalized
  // headline so stronger verified peak ranks and observed hours are preserved.
  const groupedArchive = new Map();
  for (const item of validArchive) {
    const key = titleIdentity(item.title);
    if (!key) continue;
    const list = groupedArchive.get(key) || [];
    list.push(item);
    groupedArchive.set(key, list);
  }
  const mergedArchive = [...groupedArchive.values()].map(items => {
    if (items.length === 1) return items[0];
    const sortedByRank = [...items].sort((a, b) =>
      Number(a.bestRank) - Number(b.bestRank) ||
      (Number(b.observations) || 0) - (Number(a.observations) || 0) ||
      timestamp(b.lastSeenAt) - timestamp(a.lastSeenAt));
    const sortedByRecent = [...items].sort((a, b) => timestamp(b.lastSeenAt) - timestamp(a.lastSeenAt));
    const best = sortedByRank[0];
    const newest = sortedByRecent[0];
    const earliest = [...items].sort((a, b) =>
      (timestamp(a.firstSeenAt) ?? timestamp(a.lastSeenAt)) -
      (timestamp(b.firstSeenAt) ?? timestamp(b.lastSeenAt)))[0];
    const sources = items.map(row => ({
      sourceKey: row.sourceKey, variant: row.variant || '',
      title: row.title, url: row.url, rank: Number(row.bestRank) || null,
    }));
    const distinctPlatforms = new Set(items.map(row => String(row.sourceKey || '').trim().toLowerCase()).filter(Boolean));
    return {
      ...best,
      firstSeenAt: earliest.firstSeenAt || best.firstSeenAt,
      lastSeenAt: newest.lastSeenAt,
      bestRank: Math.min(...items.map(row => Number(row.bestRank))),
      observedHours: Math.max(...items.map(row => Number(row.observedHours) || 0)) || best.observedHours,
      observations: items.reduce((sum, row) => sum + (Number(row.observations) || 0), 0),
      sourceCount: distinctPlatforms.size || Number(best.sourceCount) || 1,
      sources,
    };
  });
  const archive = mergedArchive
    .sort((a, b) => timestamp(b.lastSeenAt) - timestamp(a.lastSeenAt) ||
      Number(a.bestRank) - Number(b.bestRank))
    .map(event => ({event, origin:'archive',
      freshness:isWorldsArchivedTodayHot(event,now)?'today':'history'}));
  const archiveToday=archive.filter(item=>item.freshness==='today');
  // Only actual observations from the two PREVIOUS Beijing calendar days
  // supplement today's complete set. Do not recycle weeks-old static cards
  // merely to satisfy the previous eight-item visual density target.
  const recentAge=event=>{
    const observed=timestamp(event.lastSeenAt);
    if(observed===null)return Infinity;
    return (Date.parse(beijingDay(now)+'T00:00:00Z')-
      Date.parse(beijingDay(observed)+'T00:00:00Z'))/86400000;
  };
  const historicCandidates=[
    ...archive.filter(item=>item.freshness==='history'),
    ...live.filter(item=>!isWorldsTodayHot(item,now))
      .map(event=>({event,origin:'live',freshness:'history'}))
  ].filter(item=>recentAge(item.event)>=1)
    .sort((a,b)=>(timestamp(b.event.lastSeenAt)||0)-
      (timestamp(a.event.lastSeenAt)||0)||
      Number(a.event.bestRank||Infinity)-Number(b.event.bestRank||Infinity));
  const recentHistory=historicCandidates.filter(item=>recentAge(item.event)<=2);
  // Keep every verified, bounded historical observation, not just the first
  // eight entries. Expandable UI pagination controls visible density.
  const olderHistory=historicCandidates.filter(item=>{
    const age=recentAge(item.event);
    return age>2 && age<=28;
  });
  const result = [], urls = new Set(), titles = new Set();
  const add = candidate => {
    const event = candidate.event;
    // A multi-source live topic may already contain an archived provider URL
    // even when its first representative link points to a different platform.
    const sourceUrls = candidate.origin === 'archive'
      ? [rankedSourceUrl(event), ...(Array.isArray(event.sources) ? event.sources : []).map(rankedSourceUrl)]
      : (Array.isArray(event.sources) ? event.sources : [])
        .map(source => rankedSourceUrl(source));
    const identities = sourceUrls.filter(Boolean);
    const identity = titleIdentity(event.title);
    if (!identities.length || !identity || titles.has(identity) ||
        identities.some(url => urls.has(url))) return;
    for (const url of identities) urls.add(url);
    titles.add(identity); result.push(candidate);
  };
  for (const candidate of today) add(candidate);
  // Recent same-day archival evidence is today's topic, not "past hot".
  // Prefer current-feed evidence if both surfaces contain the same identity.
  for (const candidate of archiveToday) add(candidate);
  // Show recent observations first, then all older recorded history.
  // An older rank stays "history"; no fabricated live ranking.
  for (const candidate of recentHistory) add(candidate);
  for (const candidate of olderHistory) add(candidate);
  return result;
}
