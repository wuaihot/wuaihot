import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LPL_WORLDS_2026_SNAPSHOT_URL,normalizeLplWorlds2026Snapshot,isLplWorlds2026Outdated} from '../src/utils/worldsLplSchedule.mjs';
import {handleWorldsLplSchedule} from '../api/_worlds-lpl.js';

const serverLoader=readFileSync('api/_worlds-lpl.js','utf8');
assert.ok(serverLoader.includes("../src/utils/worldsLplSchedule.js"),
  'Vercel Node 22 Serverless must import the .js implementation');
assert.ok(!serverLoader.includes('worldsLplSchedule.mjs'),
  'requiring .mjs from Vercel-transpiled CJS crashes the entire shared API function');
assert.ok(readFileSync('src/utils/worldsLplSchedule.mjs','utf8').includes("from './worldsLplSchedule.js'"),
  'legacy ESM consumers must use the same canonical .js logic');
const sourceAt='2026-10-16 10:10:09';
const sample=(id,status,other={})=>({
  GameId:'246',bMatchId:id,bMatchName:'C9 vs KC',
  MatchDate:'2026-10-16 02:00:00',GameTypeName:'入围赛',
  TeamShortNameA:'C9',TeamShortNameB:'KC',
  ScoreA:'2',ScoreB:'3',MatchStatus:status,NewsId:'0',...other
});
const fixture={status:'0',lastUpTime:sourceAt,msg:[
  sample('13608','3'),sample('13609','3',{NewsId:'7654321',TeamShortNameB:'FUR'}),
  sample('13610','2',{MatchDate:'2026-10-16 12:00:00'}),
  sample('13611','1',{MatchDate:'2026-10-17 02:00:00',TeamShortNameB:''})
]};
const normalized=normalizeLplWorlds2026Snapshot(fixture,'2026-10-16T08:00:00Z');
assert.equal(normalized.sourceUpdatedAt,'2026-10-16T10:10:09+08:00');
assert.equal(normalized.observedAt,'2026-10-16T08:00:00Z');
assert.equal(normalized.total,4);
assert.equal(normalized.matches[0].dataUrl,'https://lpl.qq.com/web202301/stats.shtml?bmid=13608');
assert.equal(normalized.matches[0].replayUrl,null,'Video3 and Chat3 must NEVER masquerade as official NewsId');
assert.equal(normalized.matches[1].replayUrl,'https://lpl.qq.com/web202301/video_detail.shtml?nid=7654321');
assert.equal(normalized.matches[2].liveUrl,'https://lpl.qq.com/web202301/live.html?bgid=246&bmid=13610');
assert.equal(normalized.matches[2].scoreA,null);
assert.equal(normalized.matches[3].dataUrl,null);
assert.equal(normalized.matches[3].teamB,'KC','missing short name may use verified bMatchName');
for (const bad of [
  {...fixture,lastUpTime:'not a date'},
  {...fixture,msg:[sample('13608','3',{GameId:'245'})]},
  {...fixture,msg:[sample('13608','3'),sample('13608','3')]},
  {...fixture,msg:[sample('13608','9')]},
  {...fixture,msg:[sample('13608','3',{ScoreA:'not a number'})]},
  {...fixture,msg:[sample('../../','3')]},
])assert.throws(()=>normalizeLplWorlds2026Snapshot(bad),/lpl_/);

const response=()=>({headers:{},code:0,body:null,setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.body=v;return this}});
let fetchCount=0,sourceUrl='';
const fetchImpl=async url=>{
  fetchCount++;sourceUrl=String(url);
  return {ok:true,headers:{get:()=>null},text:async()=>JSON.stringify(fixture)};
};
const a=response();
assert.equal(await handleWorldsLplSchedule({req:{method:'GET',query:{}},res:a,pathValue:'worlds-lpl-2026',fetchImpl,now:Date.now()}),true);
assert.equal(a.code,200);assert.equal(a.body.data.matches.length,4);
assert.equal(sourceUrl,LPL_WORLDS_2026_SNAPSHOT_URL,'no attacker-controlled proxy target');
const cached=response();
await handleWorldsLplSchedule({req:{method:'GET',query:{}},res:cached,pathValue:'worlds-lpl-2026',fetchImpl,now:Date.now()+1000});
assert.equal(fetchCount,1,'read-through cache avoids per-visit scraping and API churn');
const invalid=response();
await handleWorldsLplSchedule({req:{method:'GET',query:{url:'https://evil.test'}},res:invalid,pathValue:'worlds-lpl-2026',fetchImpl});
assert.equal(invalid.code,400);
const method=response();
await handleWorldsLplSchedule({req:{method:'POST',query:{}},res:method,pathValue:'worlds-lpl-2026',fetchImpl});
assert.equal(method.code,405);
assert.equal(fetchCount,1);
assert.equal(await handleWorldsLplSchedule({req:{method:'GET',query:{}},res:response(),pathValue:'unrelated',fetchImpl}),false);

const hub=readFileSync('src/views/EventHub.vue','utf8');
const component=readFileSync('src/components/Worlds2026LplPulse.vue','utf8');
const routes=readFileSync('api/[...path].js','utf8');
assert.ok(routes.includes('handleWorldsLplSchedule({ req, res, pathValue })'));
assert.ok(hub.includes("<Worlds2026LplPulse v-if=\"eventSlug === 'worlds-2026' && worldsSection === 'schedule'\""));
assert.ok(component.includes("'/api/worlds-lpl-2026'"));
assert.ok(component.includes('sourceUpdatedAt')&&!component.includes('observedAt') ,'shown source time is collection time, not gateway read');
assert.ok(component.includes('match.replayUrl')&&component.includes('match.dataUrl'));
assert.ok(component.includes('回放待更新'),'missing NewsId must be clearly pending, not a fabricated replay');
assert.ok(component.includes('LoL Esports'),'Riot stays primary schedule');
// A successful Vercel response does not mean a live upstream scoreboard is fresh.
// Preserve the six-hour idle budget but treat stale in-progress games earlier.
const clock=Date.parse('2026-10-19T03:00:00+08:00');
const liveSource={sourceUpdatedAt:new Date(clock-90*60_000).toISOString(),matches:[{status:'live'}]};
assert.equal(isLplWorlds2026Outdated(liveSource,clock),false);
assert.equal(isLplWorlds2026Outdated(liveSource,clock+1),true);
assert.equal(isLplWorlds2026Outdated({...liveSource,matches:[{status:'completed'}]},clock+1),false,
  'idle tournaments retain the original six-hour source freshness policy');
assert.equal(isLplWorlds2026Outdated({...liveSource,sourceUpdatedAt:new Date(clock-6*3600_000).toISOString(),matches:[]},clock),false);
assert.equal(isLplWorlds2026Outdated({...liveSource,sourceUpdatedAt:new Date(clock-6*3600_000-1).toISOString(),matches:[]},clock),true);
assert.equal(isLplWorlds2026Outdated({sourceUpdatedAt:'not-a-date',matches:[{status:'live'}]},clock),true);
assert.equal(isLplWorlds2026Outdated(null,clock),true);
// Safari background and BFCache return must not wait for a paused 120s timer.
for(const token of [
  'isLplWorlds2026Outdated(snapshot.value,currentTime.value)',
  "document.addEventListener('visibilitychange',refreshOnResume)",
  "document.removeEventListener('visibilitychange',refreshOnResume)",
  "window.addEventListener('pageshow',onPageShow)",
  "window.removeEventListener('pageshow',onPageShow)",
  'if(event.persisted)refreshOnResume()',
  'void load({force:true})',
  'const LOAD_TIMEOUT_MS=12_000',
  'if(controller!==request)return',
  'if(controller===request){controller=null;loading.value=false}',
  'clearTimeout(deadline)',
])assert.ok(component.includes(token),'LPL foreground read / bounded timeout contract missing '+token);
// A failed network refresh must never erase a previously verified LPL
// scoreboard. Keep the cached facts visible and explicitly say they are old.
assert.ok(component.includes('v-if="!snapshot" class="wlpl-note"'),
  'an error alone must not replace the last known verified result');
assert.ok(!component.includes('v-if="error || !snapshot"'),
  'showing the generic unavailable branch hides still-valid previous facts');
assert.ok(component.includes('v-if="error" class="wlpl-note" role="status"'));
for(const token of [
  "refreshFailed:'本次更新失败",
  "refreshFailed:'本次更新失敗",
  "refreshFailed:'Refresh failed.",
  'snapshot.value=body.data;error.value=false',
  'if(controller===request&&(timedOut||e?.name!==',
])assert.ok(component.includes(token),'LPL failure retention disclosure missing '+token);
console.log('WORLDS_LPL_2026_OK: verified event246/46-match schema, source timestamp, conditional replay & stats, API exact host, bounded read cache, UI Riot primary');
