import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import riotBracket from '../api/_worlds-riot-bracket-recovery.cjs';
const {parseRiotSwissStagePage,reconcileRiotSwissDay,recoverWorldsSwissDayFromOfficialStage,RIOT_SWISS_STAGE_2026}=riotBracket;
const date='2026-10-26';
const rows=[
  ['115660540726095049','17:00:00','completed','T1','CFO',1,0],
  ['115660540726095051','18:00:00','completed','KC','BLG',0,1],
  ['115660540726095053','19:00:00','inProgress','TSW','LOS',0,1],
  ['115660540726095057','22:00:00','unstarted','AL','TLAW',0,0]
];
const matches=rows.map(([id,t,state,home,away,homeScore,awayScore])=>({
  __typename:'Match',id,startTime:date+'T'+t+'Z',
  description:id.endsWith('53')?'M7 (0-2)':'M5 (1-1)',state,
  matchTeams:[{code:home,result:{gameWins:homeScore,
    outcome:state==='completed'?(homeScore>awayScore?'win':'loss'):null}},
    {code:away,result:{gameWins:awayScore,
    outcome:state==='completed'?(awayScore>homeScore?'win':'loss'):null}}]
}));
const snapshot=Object.fromEntries(matches.map((m,i)=>
  ['match_'+i.toString(16).padStart(10,'a'),m]));
const flight=JSON.stringify({round3:snapshot});
const page='<html><script>self.__next_f.push('+JSON.stringify([1,flight])+
  ')</script></html>';
const parsed=parseRiotSwissStagePage(page);
assert.equal(parsed.length,4);
assert.equal(parsed[2].id,'115660540726095053');
const existing=matches.filter(m=>m.id!=='115660540726095053').map(m=>({
  id:m.id,phase:'swiss',startAt:m.startTime,status:m.state==='completed'?'OFFICIAL':'SCHEDULED',
  home:{name:m.matchTeams[0].code},away:{name:m.matchTeams[1].code}
}));
const initial={data:{profile:'event-hub-schedule-v1',event:'worlds-2026',
  date,total:3,items:existing,completedCount:2,upcomingCount:1,liveCount:0}};
const repaired=reconcileRiotSwissDay(initial,date,parsed);
assert.equal(repaired.data.items.length,4);
assert.deepEqual(repaired.data.sourceIntegrity.recoveredIds,['115660540726095053']);
const missing=repaired.data.items.find(row=>row.id==='115660540726095053');
assert.equal(missing.status,'RUNNING');
assert.equal(missing.home.name,'TSW');
assert.equal(missing.away.name,'LOS');
assert.equal(missing.isLive,true);
assert.equal(missing.unitName,'TSW vs LOS · BO3');
assert.equal(missing.startAt,'2026-10-26T19:00:00Z');
assert.equal(repaired.data.total,4);
assert.equal(repaired.data.liveCount,1);
assert.equal(repaired.data.completedCount,2);
assert.strictEqual(reconcileRiotSwissDay(repaired,date,parsed),repaired,
  'complete provider day never performs another source fetch/repair');
assert.strictEqual(reconcileRiotSwissDay(initial,'2026-10-27',parsed),initial);
for(const altered of [
  parsed.slice(0,3),parsed.concat(parsed[2]),
  parsed.map((x,i)=>i===2?{...x,id:'fake-id'}:x),
  parsed.map((x,i)=>i===2?{...x,matchTeams:[{...x.matchTeams[0],code:'T1'},x.matchTeams[1]]}:x),
  parsed.map((x,i)=>i===2?{...x,id:'115660540726095099'}:x).slice(1),
])assert.strictEqual(reconcileRiotSwissDay(initial,date,altered),initial,
  'incomplete, conflicting, foreign or duplicate official stage data cannot fabricate a match');
const mismatch={data:{...initial.data,items:[{...existing[0],id:'different-id'},...existing.slice(1)]}};
assert.strictEqual(reconcileRiotSwissDay(mismatch,date,parsed),mismatch,
  'primary Riot ID outside the bracket must reject the entire reconciliation');
assert.deepEqual(parseRiotSwissStagePage(page.replaceAll('115660540726095053','invalid-id')).length,3);
assert.deepEqual(parseRiotSwissStagePage('x'.repeat(800001)),[]);
assert.deepEqual(parseRiotSwissStagePage('<script>eval(location.href)</script>'),[]);
let requests=0;
const mockFetch=async url=>{
  requests++;
  assert.equal(url,RIOT_SWISS_STAGE_2026,'only the pinned public Riot stage may be fetched');
  return new Response(page,{status:200,headers:{'content-type':'text/html'}});
};
const direct=await recoverWorldsSwissDayFromOfficialStage(initial,date,{fetchImpl:mockFetch});
assert.equal(direct.data.total,4);
assert.equal(requests,1);
await recoverWorldsSwissDayFromOfficialStage(repaired,date,{fetchImpl:mockFetch});
assert.equal(requests,1,'a complete source day must not refetch stage');
const denied=await recoverWorldsSwissDayFromOfficialStage(initial,date,{fetchImpl:async()=>{
  throw Error('source unavailable');
}});
assert.strictEqual(denied,initial,'Riot downtime cannot erase existing official schedule');
const damaged=await recoverWorldsSwissDayFromOfficialStage(initial,date,{fetchImpl:async()=>
  new Response('<script>malformed</script>',{status:200})});
assert.strictEqual(damaged,initial,'unverified stage bytes must be rejected');
const proxy=readFileSync('api/_trends-catalog.js','utf8');
assert.match(proxy,/recoverWorldsSwissDayFromOfficialStage/);
assert.match(proxy,/match\[1\]==="worlds-2026"/);
assert.match(proxy,/match\[2\]==="schedule"/);
assert.match(proxy,/upstreamUrl\.hostname==="api\.wpbetter\.cn"/);
// Full first-party proxy integration: the site must return the recovered
// Riot match through its existing publicly bounded GET route, not just a
// direct internal helper call.
const {createRequire}=await import('node:module');
const require=createRequire(import.meta.url);
const {handleTrendsEventProxy}=require('../api/_trends-catalog.js');
const res={statusCode:null,body:null,headers:{},
  setHeader(k,v){this.headers[k]=v;},
  status(code){this.statusCode=code;return this;},
  json(value){this.body=value;return this;},
  end(){return this;}
};
const fetched=[];
const fetchImpl=async(url)=>{
  fetched.push(String(url));
  if(String(url).startsWith('https://api.wpbetter.cn/'))
    return new Response(JSON.stringify(initial),{status:200,headers:{'content-type':'application/json'}});
  if(url===RIOT_SWISS_STAGE_2026)
    return new Response(page,{status:200,headers:{'content-type':'text/html'}});
  throw Error('unapproved_url');
};
const pathValue='trends-event/events/worlds-2026/schedule';
assert.equal(await handleTrendsEventProxy({
  req:{method:'GET',query:{path:pathValue,date,limit:'0',locale:'zh-CN'}},
  res,pathValue,fetchImpl,env:{
    VITE_TRENDS_DISPLAY_API:'https://api.wpbetter.cn/trends/display/v1'
  }
}),true);
assert.equal(res.statusCode,200);
assert.equal(res.body.data.items.length,4);
assert.equal(res.body.data.items.find(x=>x.id==='115660540726095053').status,'RUNNING');
assert.deepEqual(fetched,[new URL(
  '/trends/display/v1/events/worlds-2026/schedule?date=2026-10-26&limit=0&locale=zh-CN',
  'https://api.wpbetter.cn'
).toString(),RIOT_SWISS_STAGE_2026]);
assert.strictEqual(reconcileRiotSwissDay({...initial,data:{...initial.data,
  items:initial.data.items.map((r,i)=>i===0?{...r,home:{name:'LOS'}}:r)}},
  date,parsed).data.items.length,3,'official primary and bracket must agree on team identity');

const completelyAbsent={data:{...initial.data,items:[],total:0,
  liveCount:0,completedCount:0,upcomingCount:0}};
const rescuedEmpty=reconcileRiotSwissDay(completelyAbsent,date,parsed);
assert.equal(rescuedEmpty.data.items.length,4,
  'a zero-fixture official schedule must recover ONLY with an entire verified Riot bracket');
assert.deepEqual(rescuedEmpty.data.sourceIntegrity.recoveredIds,
  ['115660540726095049','115660540726095051','115660540726095053','115660540726095057']);
assert.strictEqual(reconcileRiotSwissDay(completelyAbsent,date,parsed.slice(0,3)),
  completelyAbsent,'an incomplete or ambiguous bracket cannot populate an empty day');
const wrongEnvelope={data:{...completelyAbsent.data,event:'different-event'}};
assert.strictEqual(reconcileRiotSwissDay(wrongEnvelope,date,parsed),wrongEnvelope);
const wrongDay={data:{...completelyAbsent.data,date:'2026-10-28'}};
assert.strictEqual(reconcileRiotSwissDay(wrongDay,date,parsed),wrongDay);
const zeroRecovered=await recoverWorldsSwissDayFromOfficialStage(completelyAbsent,date,{
  fetchImpl:async()=>new Response(page,{status:200,headers:{'content-type':'text/html'}})
});
assert.equal(zeroRecovered.data.items.length,4,
  'bounded official recovery must run on an authenticated-shaped empty source day');
const emptyUntrusted=await recoverWorldsSwissDayFromOfficialStage(completelyAbsent,date,{
  fetchImpl:async()=>new Response('<html>unverified source</html>',{status:200})
});
assert.strictEqual(emptyUntrusted,completelyAbsent,
  'no Riot evidence leaves empty official day unchanged');
// Round 4 consists of two fully verified Riot matches per Chicago day.
// Zero provider matches must be recoverable when both official bracket
// identities exist, including the future (already announced) schedule.
const fourthRound=[
 ['115660540726095061','2026-10-28T20:00:00Z','MKOI','T1'],
 ['115660540726095065','2026-10-28T23:00:00Z','LYON','IG']
].map(([id,startTime,h,a])=>({
 id,startTime,__typename:'Match',state:'unstarted',description:'M4 (2-1)',
 matchTeams:[{code:h,result:{gameWins:0}},{code:a,result:{gameWins:0}}]
}));
const emptyFourth={data:{...completelyAbsent.data,date:'2026-10-28'}};
assert.equal(reconcileRiotSwissDay(emptyFourth,'2026-10-28',fourthRound).data.items.length,2,
 'Round 4 may safely recover 0/2 from two distinct official match IDs');
assert.equal(reconcileRiotSwissDay({...emptyFourth,data:{...emptyFourth.data,items:[
 {id:'115660540726095061',phase:'swiss',startAt:'2026-10-28T20:00:00Z',
  home:{name:'MKOI'},away:{name:'T1'}}
 ]}},'2026-10-28',fourthRound).data.items.length,2,
 'Round 4 must still recover 1/2 without inventing identities');
assert.strictEqual(reconcileRiotSwissDay(emptyFourth,'2026-10-28',
 [fourthRound[0],{...fourthRound[1],id:'invalid'}]),emptyFourth,
 'injected unverified match ID cannot fill an absent day');

console.log('WORLDS_RIOT_BRACKET_RECOVERY_OK: complete trusted proxy GET, strict live source, 3/4=>4/4');
