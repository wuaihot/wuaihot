import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import { createAiTopicReads, readAiSupplement, validateAiDiscoverySnapshot, readAiSnapshot, writeAiSnapshot, mergeAiServiceStatuses, shouldRevalidateAiAfterResume } from '../src/utils/aiTopicLoading.mjs';
import { fetchAiSameOrigin } from '../src/utils/aiFetchCompat.mjs';
import {aiReadingInWindow,readAiQuery,buildAiQuery} from '../src/utils/aiWorkspace.mjs';
let transientCalls=0;
assert.deepEqual(await readAiSupplement(async()=>{if(++transientCalls===1)throw new TypeError('network unavailable');return {data:['official announcement']};}),{data:['official announcement']});
assert.equal(transientCalls,2,'one transient failure recovers the missing official source');
for(const error of [Error('ai_read_503'),Object.assign(Error('read timed out'),{name:'TimeoutError'})]) {
 let calls=0;await assert.rejects(readAiSupplement(async()=>{calls++;throw error;}));assert.equal(calls,2,'persistent failures have a two-read ceiling');
}
for(const error of [Error('ai_read_400'),Error('ai_invalid_response'),Object.assign(Error('cancelled'),{name:'AbortError'})]) {
 let calls=0;await assert.rejects(readAiSupplement(async()=>{calls++;throw error;}));assert.equal(calls,1,'invalid or cancelled requests are not repeated');
}
let obsoleteCalls=0;
await assert.rejects(readAiSupplement(async()=>{obsoleteCalls++;throw new TypeError('offline');},{isCurrent:()=>false}));
assert.equal(obsoleteCalls,1,'a newer page load stops obsolete recovery');
let finishDiscovery;
let completed=false;
const reads=createAiTopicReads({
  topic:async()=>({data:[1]}),
  sina:async()=>({data:[2]}),
  tools:async()=>({data:[3]}),
  discovery:()=>new Promise(resolve=>{finishDiscovery=resolve}),
}).then(results=>{completed=true;return results;});
await Promise.resolve();
assert.equal(completed,false,'no partial read is returned while discovery is pending');
finishDiscovery({data:[4]});
assert.deepEqual((await reads).map(x=>x.value.data),[[1],[2],[3],[4]]);
const partialSnapshot={next:null,data:[{id:1}],feeds:[{source:'ai'}],coverage:{total:4,checked:1}};
assert.equal(validateAiDiscoverySnapshot(partialSnapshot),partialSnapshot,'verified partial coverage stays usable');
assert.throws(()=>validateAiDiscoverySnapshot({...partialSnapshot,next:16}),/ai_discovery_invalid/);
assert.throws(()=>validateAiDiscoverySnapshot({...partialSnapshot,coverage:{total:4,checked:4}}),/ai_discovery_invalid/);

const {readAiOfficialStatus}=await import('../api/_ai-intelligence.js');
const statusFeed={url:'https://status.openai.com/api/v2/summary.json'};
const statusReads=[];
const recoveredStatus=await readAiOfficialStatus(statusFeed,async url=>{
  statusReads.push(String(url));
  if(String(url).endsWith('/summary.json'))return {ok:false,status:503};
  return {ok:true,json:async()=>({status:{indicator:'none',description:'All Systems Operational'}})};
});
assert.equal(recoveredStatus.status.indicator,'none',"fallback must report only official status content");
assert.deepEqual(statusReads,[statusFeed.url,'https://status.openai.com/api/v2/status.json'],
  "status fallback must stay on the same official origin");
await assert.rejects(readAiOfficialStatus({url:'https://status.claude.com/api/v2/summary.json'},async()=>({
  ok:true,json:async()=>({status:{indicator:'fabricated',description:'Operational'}})
})),/invalid_status/,"invalid upstream content must never fabricate a green state");

const memory=new Map(),storage={getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value)};
const now=Date.UTC(2026,9,7),snapshot={result:{code:200,data:[{title:'AI',url:'https://example.test'}]},discovery:[],discoveryFeeds:[],toolFeeds:[],coverage:{}};
assert.equal(writeAiSnapshot(storage,'zh-CN',snapshot,now),true);
assert.ok(readAiSnapshot(storage,'zh-CN',now+1000));
assert.equal(readAiSnapshot(storage,'en',now+1000),null);
assert.equal(readAiSnapshot(storage,'zh-CN',now+180001),null);
assert.equal(readAiSnapshot(storage,'zh-CN',now-1),null);
const largeVerified={...snapshot,result:{code:200,data:[{title:'x'.repeat(875000),url:'https://example.test'}]}};
assert.equal(writeAiSnapshot(storage,'zh-CN',largeVerified,now),true,'real 876 kB complete snapshots must fit the browser session cache');
assert.equal(readAiSnapshot(storage,'zh-CN',now+1000)?.result.data[0].title.length,875000);
assert.equal(writeAiSnapshot(storage,'zh-CN',{...snapshot,result:{code:200,data:[{title:'x'.repeat(1500001),url:'https://example.test'}]}},now),false,'oversized payloads still fail closed');
assert.equal(readAiSnapshot({getItem:()=>'{broken'},'zh-CN',now),null);
const aiView=readFileSync(new URL('../src/views/AiTopic.vue',import.meta.url),'utf8');
assert.ok(aiView.includes("readAiSupplement,") && aiView.includes("readAiSupplement("),
  "AiTopic must import every loading helper it invokes at runtime");
assert.ok(aiView.includes("loadError.value=baseRefreshFailed ? 'ai_base_sources_unavailable' : ''"),
  "supplemental success must not hide primary data refresh failures");
const aiFetchCompat=readFileSync('src/utils/aiFetchCompat.mjs','utf8');
assert.ok(aiView.includes("fetchAiSameOrigin(url,{signal,timeoutMs:path==='ai-discovery'?10000:12000})")
  && aiFetchCompat.includes("cache: 'no-store'"),
  "mobile Safari refresh must avoid its own stale HTTP cache via the shared compat layer");
const topicLoader=aiView.slice(aiView.indexOf('const loadTopic = async'),aiView.indexOf('let translationGeneration'));
assert.match(topicLoader,/fetchAiRead\('ai-discovery',\{view:'snapshot'\},signal\)/);
assert.equal((topicLoader.match(/await applyAutomaticUpdate\(/g) || []).length,1,
  "completed source reads must replace the visible snapshot in one update");

// When iPad Safari reappears after suspension, do not require a manual page
// reload or mislabel its restored cached subset as a complete new read.
const resumedAt=Date.UTC(2026,9,17,8,0);
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:resumedAt-10*60000,hiddenAt:resumedAt-4*60000}),true);
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:resumedAt-10*60000,persisted:true}),true);
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:resumedAt-30000,hiddenAt:resumedAt-4*60000}),false);
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:resumedAt-10*60000,hiddenAt:resumedAt-60000}),false);
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:resumedAt-10*60000}),false);
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:resumedAt+1,persisted:true}),false);
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:resumedAt-10*60000,activated:true}),true,
  'Vue keep-alive restore after a long inactive route must not reuse the stale ordinary load path');
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:resumedAt-180000,activated:true}),true,
  'at exactly three minutes route reactivation becomes eligible for one fresh read');
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:resumedAt-179999,activated:true}),false,
  'rapid route switching must not amplify origin reads');
assert.equal(shouldRevalidateAiAfterResume({now:resumedAt,lastReadAt:0,activated:true}),false,
  'initial route mount has no stale data to force-refresh');
assert.ok(aiView.includes('store.autoRefreshEnabled && shouldRevalidateAiAfterResume({') &&
  aiView.includes('hiddenAt:aiResumeHiddenAt,activated:true') &&
  aiView.includes('void loadTopic(force);') &&
  aiView.includes('aiResumeHiddenAt=0;'),
  'keep-alive activation honors owner opt-out, three-minute eligibility and clears old suspended timestamp');
assert.ok(aiView.includes("document.addEventListener('visibilitychange',onAiVisibilityChange)") &&
  aiView.includes("window.addEventListener('pageshow',onAiPageShow)") &&
  aiView.includes("document.removeEventListener('visibilitychange',onAiVisibilityChange)") &&
  aiView.includes("window.removeEventListener('pageshow',onAiPageShow)") &&
  aiView.includes("!store.autoRefreshEnabled") && aiView.includes("else void loadTopic(true);"),
  'long-hidden iPad page may revalidate only when auto refresh is enabled and must remove handlers on unmount');

assert.ok(aiView.includes("data.length"),
  "the reading surface must show total collected volume alongside filtered 24-hour count");
console.log('AI_LOADING_OK: concurrent source reads, one snapshot publication, partial coverage, cancellation and 1.5 MB session cache budget');

const status={source:'openai-status',indicator:'none',description:'All Systems Operational',checkedAt:new Date(now).toISOString()};
assert.equal(mergeAiServiceStatuses([status],[])[0].stale,true);
assert.equal(mergeAiServiceStatuses([status],[])[0].checkedAt,status.checkedAt);
assert.equal(mergeAiServiceStatuses([status],[{...status,indicator:'major'}])[0].stale,false);
assert.equal(mergeAiServiceStatuses([],[{...status,url:'https://untrusted.test'}])[0].url,undefined);
assert.deepEqual(mergeAiServiceStatuses([],[{...status,indicator:'bad'}]),[]);

const realDateNow=Date.now;
try {
  const now=Date.UTC(2026,9,11,1,0);
  Date.now=()=>now;
  const env={INTERNAL_API_BASE_URL:'https://reddit-provider.test/api'};
  const failures=new Set();
  const sourceNames=['reddit-localllama','reddit-machinelearning','reddit-artificial'];
  const fakeFetch=async url=>{
    const source=sourceNames.find(name=>String(url).endsWith('/'+name));
    if(!source || failures.has(source))throw Error('provider temporarily unavailable');
    return {ok:true,headers:{get:()=>null},text:async()=>JSON.stringify({code:200,updateTime:new Date(Date.now()).toISOString(),
      data:[{title:'AI model research discussion '+source,url:'https://www.reddit.com/r/test/comments/'+source+'/sample/',
        publishedAt:new Date(now-3600000).toISOString()}]})};
  };
  const {loadAiReddit}=await import('../api/_ai-intake.js');
  const first=await loadAiReddit(fakeFetch,env);
  assert.equal(first.data.length,3);
  assert.ok(first.feeds.every(feed=>feed.status==='ok'),'all three verified Reddit RSS sources load normally');
  Date.now=()=>now+6*60000;
  failures.add('reddit-machinelearning');
  const partial=await loadAiReddit(fakeFetch,env);
  assert.equal(partial.data.length,3,'transient failure retains the source-specific last verified snapshot');
  const restored=partial.feeds.find(feed=>feed.source==='reddit-machinelearning');
  assert.equal(restored.status,'stale','fallback is visibly marked stale, never described as fresh');
  assert.equal(restored.stale,true);
  assert.ok(restored.lastSuccessfulAt);
  assert.equal(partial.data.find(item=>item.extra?.aiSignal?.primarySource==='reddit-machinelearning').extra.intake.stale,true);
  Date.now=()=>now+16*60000;
  const expired=await loadAiReddit(fakeFetch,env);
  assert.equal(expired.feeds.find(feed=>feed.source==='reddit-machinelearning').status,'failed','expired evidence must not be retained indefinitely');
  assert.equal(expired.data.length,2);
  const separateFetch=async()=>{throw Error('isolated fetch session offline')};
  const isolated=await loadAiReddit(separateFetch,env);
  assert.equal(isolated.data.length,0,'snapshots must not leak across isolated fetch contexts');
}finally{
  Date.now=realDateNow;
}

const nowForReader=Date.parse('2026-10-15T03:00:00Z');
const withoutVerifiedDate={title:'official article without publication timestamp',url:'https://example.org/article',observedAt:'2026-10-15T02:00:00Z'};
assert.equal(readAiQuery({}).time,'all','AI in-depth reading must not initially hide all undated sources behind a 24h filter');
assert.equal(aiReadingInWindow(withoutVerifiedDate,readAiQuery({}).time,nowForReader),true,
  'undated articles must remain browsable in all-time deep reading without claiming a fresh publication');
assert.equal(aiReadingInWindow(withoutVerifiedDate,'24h',nowForReader),false,
  'opt-in 24h window must continue requiring a real publication date');
assert.equal(readAiQuery({time:'24h'}).time,'24h','explicit 24h filter must stay selectable');
assert.equal(buildAiQuery({time:'24h'},{time:'all'}).time,undefined,'Reset must clear the 24-hour URL filter');
assert.equal(buildAiQuery({},{time:'24h'}).time,'24h','opt-in 24-hour URL must remain shareable');
const readingPage=readFileSync('src/views/AiTopic.vue','utf8');
assert.ok(readingPage.includes('class="ai-reading-progress" role="status"'),
  'the reader must report refresh progress while preserving the previous count');
assert.ok(readingPage.includes('{{ boardCopy.supplementing }}'),
  'the reader must announce that supplemental sources are still loading');

const {aiOfficialStatusFailureCode,handleAiIntelligence}=await import('../api/_ai-intelligence.js');
assert.equal(aiOfficialStatusFailureCode(Object.assign(new Error('http'),{httpStatus:403})),'blocked');
assert.equal(aiOfficialStatusFailureCode(Object.assign(new Error('http'),{httpStatus:429})),'rate-limited');
assert.equal(aiOfficialStatusFailureCode(Object.assign(new Error('timeout'),{name:'TimeoutError'})),'timeout');
assert.equal(aiOfficialStatusFailureCode(new TypeError('fetch failed')),'network-error');
assert.equal(aiOfficialStatusFailureCode(Error('invalid_status')),'invalid-response');
const fakeResponse=()=>({headers:{},statusCode:null,payload:null,
  setHeader(key,value){this.headers[key.toLowerCase()]=value;},
  status(code){this.statusCode=code;return this;},
  json(value){this.payload=value;return this;}});
const failedStatusResponse=fakeResponse();
await handleAiIntelligence({req:{method:'GET',query:{}},res:failedStatusResponse,pathValue:'ai-status',
  fetchImpl:async()=>{throw Object.assign(new Error('official upstream access denied'),{httpStatus:403});}});
assert.equal(failedStatusResponse.statusCode,200,'status API remains responsive when upstream blocks two probes');
assert.equal(failedStatusResponse.payload.statuses.length,0,'upstream failure cannot be reported as healthy');
assert.deepEqual(failedStatusResponse.payload.feeds.map(feed=>feed.readFailure),['blocked','blocked'],
  'each provider failure category must be returned without leaking raw exceptions');
assert.match(failedStatusResponse.headers['cache-control'],/s-maxage=5/,'failed probes must not get 60 seconds of stale unknown CDN responses');
const liveStatusResponse=fakeResponse();
await handleAiIntelligence({req:{method:'GET',query:{}},res:liveStatusResponse,pathValue:'ai-status',
  fetchImpl:async()=>({ok:true,json:async()=>({status:{indicator:'none',description:'All Systems Operational'}})})});
assert.equal(liveStatusResponse.payload.statuses.length,2,'independent official status probes may both succeed');
assert.match(liveStatusResponse.headers['cache-control'],/max-age=20/,'healthy status cache retains the normal short TTL');
const statusUi=readFileSync('src/components/AiServiceStatus.vue','utf8');
assert.ok(statusUi.includes('failureExplanation(active.readFailure)') && statusUi.includes("status.indicator==='unknown'"),
  'unknown state details must expose safe provider failure categories without a fake green indicator');
assert.ok(readingPage.includes('statusReadFailures.value') && readingPage.includes("payload.feeds || []"),
  'AI topic must propagate live official status failure signals into user-visible status controls');

assert.ok(readingPage.includes('activeTime.value !== "all"') && readingPage.includes('sort: "smart", time: "all"'),
  'reader must reset to all sources without confusing total collected with 24-hour new publications');
assert.ok(readingPage.includes('readerPreference={...readerPreference,refined:false}'),
  'a non-empty dataset must offer a safe opt-in way to inspect uncurated records when the quality filter excludes all');
assert.ok(readingPage.includes('@click="restoreSources"'),
  'a non-empty dataset must let users restore hidden sources when the reader has no matching items');


const safariView=readFileSync('src/views/AiTopic.vue','utf8');
assert.ok(safariView.includes("fetchAiSameOrigin(url,{signal,timeoutMs:path==='ai-discovery'?10000:12000})"),
  'iPad AI read / status / discovery share compatible cancellation');
assert.ok(!safariView.includes('AbortSignal.any(') && !safariView.includes('AbortSignal.timeout('),
  'Safari before iPadOS 17.4 must not throw before making AI requests');
let nativeFetchCount=0;
await fetchAiSameOrigin('https://example.test/api/ai-status',{
  fetchImpl:async (url,opts)=>{nativeFetchCount++;assert.equal(opts.cache,'no-store');assert.equal(opts.credentials,'same-origin');assert.ok(opts.signal);return {ok:true,status:200};},
});
assert.equal(nativeFetchCount,1,'older Safari must actually issue a status read');
const cancelled=new AbortController();
const pendingCancelled=fetchAiSameOrigin('https://example.test/api/ai-discovery',{
  signal:cancelled.signal,
  fetchImpl:(_,options)=>new Promise((resolve,reject)=>{
    options.signal.addEventListener('abort',()=>reject(Object.assign(new Error('cancelled'),{name:'AbortError'})),{once:true});
  }),
});
cancelled.abort();
await assert.rejects(pendingCancelled,{name:'AbortError'},'route changes must cancel obsolete batches');
const timedOutRead=fetchAiSameOrigin('https://example.test/api/ai-tools',{
  timeoutMs:10,
  fetchImpl:(_,options)=>new Promise((resolve,reject)=>{
    options.signal.addEventListener('abort',()=>reject(Object.assign(new Error('abort'),{name:'AbortError'})),{once:true});
  }),
});
await assert.rejects(timedOutRead,{name:'TimeoutError'},'actual timeouts remain retryable, never confuse cancellation');
console.log('AI_SAFARI_FETCH_COMPAT_OK: status/discovery requests, caller cancellation and timeout without AbortSignal.any/timeout');
