import {aiStatusDetails} from './aiServiceStatus.js';
// A full first-party + discovery snapshot is typically ~0.9 MB. The old
// 600 KB cap silently discarded healthy snapshots on every subsequent visit.
const CACHE_VERSION=2, CACHE_TTL=180000, MAX_BYTES=1500000;
const cacheKey=locale=>'wuaihot-ai-snapshot-v2:'+locale;

// Retry one transient read failure. Invalid payloads and cancelled/obsolete work
// remain failures; existing content stays available while a supplement recovers.
export async function readAiSupplement(read,{isCurrent=()=>true}={}) {
  try{return await read();}
  catch(error) {
    const transient=error instanceof TypeError || error?.name==='TimeoutError' || /^ai_read_5\d\d$/.test(error?.message || '');
    if(!isCurrent() || !transient)throw error;
    return read();
  }
}

export function createAiTopicReads({topic,sina,tools,discovery,isCurrent=()=>true}) {
  const run=read=>Promise.resolve().then(read);
  return Promise.allSettled([
    run(topic),
    run(sina),
    run(()=>readAiSupplement(tools,{isCurrent})),
    run(()=>readAiSupplement(discovery,{isCurrent})),
  ]);
}

export function validateAiDiscoverySnapshot(payload) {
  const {coverage,data,feeds,next}=payload;
  if(next!==null || !Array.isArray(data) || !Array.isArray(feeds) ||
    !Number.isSafeInteger(coverage?.total) || coverage.total<feeds.length ||
    coverage.checked!==feeds.length)throw Error('ai_discovery_invalid');
  return payload;
}

function validSnapshot(value) {
  return value?.result?.code===200 && Array.isArray(value.result.data) && value.result.data.length>0 && value.result.data.length<=2000
    && value.result.data.every(item=>item && typeof item.title==='string' && typeof item.url==='string')
    && ['discovery','discoveryFeeds','toolFeeds'].every(key=>Array.isArray(value[key]) && value[key].length<=2000);
}
export function readAiSnapshot(storage,locale,now=Date.now()) {
  try {
    const text=storage.getItem(cacheKey(locale));if(!text || text.length>MAX_BYTES)return null;
    const value=JSON.parse(text);
    return value.version===CACHE_VERSION && value.locale===locale && Number.isFinite(value.at) && now>=value.at && now-value.at<=CACHE_TTL && validSnapshot(value) ? value : null;
  }catch{return null;}
}
export function writeAiSnapshot(storage,locale,value,now=Date.now()) {
  try {
    if(!validSnapshot(value))return false;
    const text=JSON.stringify({...value,version:CACHE_VERSION,locale,at:now});
    if(new TextEncoder().encode(text).length>MAX_BYTES)return false;
    storage.setItem(cacheKey(locale),text);return true;
  }catch{return false;}
}

// Failed refreshes preserve the last verified state, visibly labelled as a past check.
export function mergeAiServiceStatuses(previous=[],incoming=[],checkedAt=null) {
  const sources=['openai-status','claude-status'],indicators=['none','minor','major','critical','maintenance'];
  const valid=row=>row && sources.includes(row.source) && indicators.includes(row.indicator) && typeof row.description==='string' && row.description.length<=300;
  return sources.flatMap(source=>{
    const fresh=(Array.isArray(incoming)?incoming:[]).find(row=>row.source===source && valid(row));
    const old=(Array.isArray(previous)?previous:[]).find(row=>row.source===source && valid(row));
    const row=fresh || old;if(!row)return [];
    const at=row.checkedAt || (fresh?checkedAt:null);
    const details=aiStatusDetails({incidents:row.incidentDetails,components:row.affectedComponents});
    return [{source,indicator:row.indicator,description:row.description,checkedAt:Number.isFinite(Date.parse(at))?at:null,stale:!fresh,...details}];
  });
}

// Browser BFCache and suspended iOS Safari timers do not guarantee a fresh
// auto-refresh tick when a long-hidden tab becomes visible. This pure policy
// also applies to a Vue keep-alive activation after >=3 minutes away;
// no background polling or re-read for a rapid route switch.
export function shouldRevalidateAiAfterResume({now=Date.now(),hiddenAt=0,lastReadAt=0,persisted=false,activated=false}={}) {
  if(!Number.isFinite(now) || !Number.isFinite(lastReadAt) || lastReadAt<=0 ||
    now<lastReadAt || now-lastReadAt<180000)return false;
  const hiddenLongEnough=Number.isFinite(hiddenAt) && hiddenAt>0 &&
    now>=hiddenAt && now-hiddenAt>=180000;
  return hiddenLongEnough || Boolean(persisted) || Boolean(activated);
}
