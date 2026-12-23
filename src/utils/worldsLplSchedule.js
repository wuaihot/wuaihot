// First-party LPL scoreboard snapshot for Worlds 2026. Facts and outbound
// source links only: no video rehosting, no generated/stale score substitution.
export const LPL_WORLDS_2026_SNAPSHOT_URL =
  'https://lpl.qq.com/web201612/data/LOL_MATCH2_MATCH_HOMEPAGE_BMATCH_LIST_246.js';
export const LPL_WORLDS_2026_PAGE =
  'https://lpl.qq.com/web202301/event.html?gameId=246&tabId=schedule';

const chinaDate = text => {
  const match=/^(20\d{2})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(String(text||''));
  if(!match)return null;
  const iso=`${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}+08:00`;
  const epoch=Date.parse(iso);
  if(!Number.isFinite(epoch)||new Date(epoch+8*3600000).toISOString().slice(0,19)!==
    `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}`)return null;
  return iso;
};
const bounded = (text,max=60) => typeof text==='string'
  ?text.trim().slice(0,max).replace(/[<>]/g,''):'';
const safeId = value => /^\d{1,12}$/.test(String(value||''))?String(value):null;
const score = value => /^\d{1,3}$/.test(String(value??''))?Number(value):null;

export function normalizeLplWorlds2026Snapshot(raw,observedAt=new Date().toISOString()) {
  if(raw?.status!=='0'||!Array.isArray(raw.msg)||raw.msg.length<1||raw.msg.length>160)
    throw Error('lpl_source_contract_invalid');
  const sourceUpdatedAt=chinaDate(raw.lastUpTime);
  if(!sourceUpdatedAt||Date.parse(sourceUpdatedAt)>Date.now()+10*60_000)
    throw Error('lpl_source_time_invalid');
  const ids=new Set(),matches=[];
  for(const row of raw.msg) {
    if(String(row?.GameId)!=='246')throw Error('lpl_wrong_event');
    const id=safeId(row.bMatchId),startsAt=chinaDate(row.MatchDate);
    if(!id||!startsAt||ids.has(id))throw Error('lpl_match_identity_invalid');
    const status=({1:'scheduled',2:'live',3:'completed'})[Number(row.MatchStatus)];
    if(!status)throw Error('lpl_match_status_invalid');
    const teamA=bounded(row.TeamShortNameA||row.bMatchName?.split(/\s+vs\s+/i)?.[0],25)||'TBD';
    const teamB=bounded(row.TeamShortNameB||row.bMatchName?.split(/\s+vs\s+/i)?.[1],25)||'TBD';
    const scoreA=score(row.ScoreA),scoreB=score(row.ScoreB);
    if(status==='completed'&&(scoreA===null||scoreB===null))throw Error('lpl_completed_score_missing');
    const newsId=safeId(row.NewsId);
    ids.add(id);
    matches.push({
      id,stage:bounded(row.GameTypeName,40),startsAt,
      teamA,teamB,status,
      scoreA:status==='completed'?scoreA:null,scoreB:status==='completed'?scoreB:null,
      dataUrl:status==='completed'?`https://lpl.qq.com/web202301/stats.shtml?bmid=${id}`:null,
      replayUrl:status==='completed'&&newsId&&Number(newsId)>0
        ?`https://lpl.qq.com/web202301/video_detail.shtml?nid=${newsId}`:null,
      liveUrl:status==='live'?`https://lpl.qq.com/web202301/live.html?bgid=246&bmid=${id}`:null,
    });
  }
  matches.sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt)||a.id.localeCompare(b.id));
  return {
    schema:'worlds-lpl-schedule-v1',event:'worlds-2026',source:'lpl.qq.com',
    sourceUrl:LPL_WORLDS_2026_PAGE,sourceUpdatedAt,
    observedAt,total:matches.length,matches
  };
}

// A gateway fetch can succeed while the upstream scoreboard has not advanced.
// During a live match, use a shorter, conservative freshness budget; outside
// live play keep the pre-existing six-hour window for infrequent updates.
export function isLplWorlds2026Outdated(snapshot, now = Date.now()) {
  const sourceTime=Date.parse(String(snapshot?.sourceUpdatedAt||''));
  if(!Number.isFinite(now)||!Number.isFinite(sourceTime))return true;
  const hasLive=Array.isArray(snapshot?.matches) && snapshot.matches.some(match=>match?.status==='live');
  const maxAge=hasLive?90*60_000:6*3600_000;
  return now-sourceTime>maxAge;
}
