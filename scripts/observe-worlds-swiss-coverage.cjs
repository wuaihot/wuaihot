"use strict";
// Advisory-only, bounded public HTTP observation for Riot Worlds 2026 Swiss
// fixtures. No credentials, Gist mutations, database writes or release gate.
// Compare each real Chicago matchday on production AND its public upstream,
// and preserve the distinction between partial source vs transient read errors.
const {appendFileSync}=require("node:fs");
const DAYS=Object.freeze([
 ["2026-10-23",8],["2026-10-24",8],
 ["2026-10-25",4],["2026-10-26",4],
 ["2026-10-28",2],["2026-10-29",2],
 ["2026-10-30",2],["2026-10-31",3]
]);
const ORIGINS=Object.freeze({
 production:"https://hot.wuaishare.cn",
 provider:"https://api.wpbetter.cn"
});
const LIMIT=100_000;
// First verified UTC kickoff on each Riot Chicago-local matchday. Needed to
// detect a complete 0/2 disappearance *during* live play, when both public
// schedule surfaces no longer provide even one startAt to infer activity.
const KICKOFFS=Object.freeze({
 '2026-10-23':'2026-10-23T17:00:00Z','2026-10-24':'2026-10-24T17:00:00Z',
 '2026-10-25':'2026-10-25T17:00:00Z','2026-10-26':'2026-10-26T17:00:00Z',
 '2026-10-28':'2026-10-28T20:00:00Z','2026-10-29':'2026-10-29T20:00:00Z',
 '2026-10-30':'2026-10-30T20:00:00Z','2026-10-31':'2026-10-31T17:00:00Z'
});
const URL_FOR=(surface,date)=>surface==="production"
 ?ORIGINS.production+"/api/trends-event/events/worlds-2026/schedule?date="+date+"&locale=zh-CN&limit=0"
 :ORIGINS.provider+"/trends/display/v1/events/worlds-2026/schedule?date="+date+"&locale=zh-CN&limit=0";
// A matching official match ID alone does not prove completed score/winner
// integrity. Keep BO1/BO3 values tied to each authenticated schedule item.
function verifiedResult(item){
 if(item?.status!=="OFFICIAL"||item?.showResults!==true)return null;
 const home=String(item?.home?.result??""),away=String(item?.away?.result??"");
 if(!/^[0-3]$/.test(home)||!/^[0-3]$/.test(away))return null;
 const a=Number(home),b=Number(away);
 const homeWon=item?.home?.winner===true,awayWon=item?.away?.winner===true;
 if(a===b||homeWon===awayWon||homeWon!==(a>b))return null;
 const bo=/\\bBO([135])\\b/i.exec(String(item?.unitName||""));
 const winning=Math.max(a,b),losing=Math.min(a,b);
 if(bo && (winning!==(Number(bo[1])+1)/2||losing>=winning))return null;
 return home+"-"+away+":"+(homeWon?"home":"away");
}
const chicagoDate=(value)=>{
 const p=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",
 year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(value));
 const v=type=>p.find(x=>x.type===type)?.value||"";
 return [v("year"),v("month"),v("day")].join("-");
};
async function readDay(surface,date,fetchImpl=fetch) {
 if(!Object.hasOwn(ORIGINS,surface)||!DAYS.some(x=>x[0]===date))
   throw Error("unapproved-worlds-schedule-url");
 const url=URL_FOR(surface,date);
 const response=await fetchImpl(url,{method:"GET",redirect:"error",cache:"no-store",
   headers:{Accept:"application/json"},signal:AbortSignal.timeout(11_000)});
 if(response.status!==200)return {ok:false,reason:"http-"+response.status};
 const size=Number(response.headers?.get?.("content-length")||0);
 if(size>LIMIT)return {ok:false,reason:"response-oversized"};
 let raw;try{raw=await response.text();}catch{return {ok:false,reason:"body-unavailable"}}
 if(Buffer.byteLength(raw,"utf8")>LIMIT)return {ok:false,reason:"response-oversized"};
 let payload;try{payload=JSON.parse(raw);}catch{return {ok:false,reason:"invalid-json"}}
 if(!Array.isArray(payload?.data?.items)||payload.data.event!=="worlds-2026"||
    payload.data.date!==date)return {ok:false,reason:"unexpected-provider-envelope"};
 const items=payload.data.items;
 const ids=new Set(),teams=new Set(),duplicates=[],scores=new Map(),lineups=new Map();
 let invalidResults=0;
 for(const item of items){
   const id=String(item?.id||"");
   const home=String(item?.home?.name||"").trim().toUpperCase();
   const away=String(item?.away?.name||"").trim().toUpperCase();
   if(id)lineups.set(id,home+":"+away);
   if(!/^\d{15,21}$/.test(id)||ids.has(id)||
      item?.phase!=="swiss"||chicagoDate(item?.startAt)!==date)
      duplicates.push(id||"invalid");
   else ids.add(id);
   if(home&&home!=="TBD"){if(teams.has(home))duplicates.push("team:"+home);teams.add(home)}
   if(away&&away!=="TBD"){if(teams.has(away)||home===away)duplicates.push("team:"+away);teams.add(away)}
   const result=verifiedResult(item);
   if(result)scores.set(id,result);
   else if(item?.status==="OFFICIAL"||item?.showResults===true)invalidResults++;
 }
 const kicks=items.map(i=>Date.parse(i?.startAt)).filter(Number.isFinite).sort((a,b)=>a-b);
 return {ok:true,actual:ids.size,total:items.length,ids:[...ids].sort(),
   distinctTeams:teams.size,duplicateCount:duplicates.length,
   scored:scores.size,invalidResults,results:[...scores].sort((a,b)=>a[0].localeCompare(b[0])),
   lineups:[...lineups].sort((a,b)=>a[0].localeCompare(b[0])),
   earliest:kicks[0]||null,latest:kicks.at(-1)||null,
   restored:payload.data?.sourceIntegrity?.state==="riot-official-stage-reconciled"};
}
function summarize(days,now=Date.now()) {
 if(!Number.isFinite(now))throw Error("invalid-observation-time");
 const current=chicagoDate(now),report=[];
 for(const row of days){
   const {date,expected,production,provider}=row;
   const started=date<current || date===current &&
     (Date.parse(KICKOFFS[date])<=now ||
      [production,provider].some(v=>v?.ok&&v.earliest!==null&&v.earliest<=now));
   if(!started)continue;
   const issue=[];
   for(const [key,data] of [["production",production],["provider",provider]]){
     if(!data?.ok)issue.push(key+"-unavailable");
     else{
       if(data.actual!==expected)issue.push(key+"-count-"+data.actual+"-of-"+expected);
       if(data.duplicateCount)issue.push(key+"-duplicate-fixtures");
       if(data.distinctTeams!==expected*2)issue.push(key+"-teams-"+data.distinctTeams+"-of-"+(expected*2));
       if(data.invalidResults)issue.push(key+"-invalid-completed-results-"+data.invalidResults);
       // Never require a scheduled BO3 to be final immediately after kickoff.
       // After the day's LAST official start + six hours, missing finals
       // are a content completeness problem even if all match IDs exist.
       if(data.latest&&now>=data.latest+6*3600_000&&data.scored!==expected)
         issue.push(key+"-completed-results-"+data.scored+"-of-"+expected);
     }
   }
   if(production?.ok&&provider?.ok){
     if(production.ids.join("|")!==provider.ids.join("|"))
       issue.push("primary-vs-provider-identity-drift");
     else {
       if(JSON.stringify(production.lineups)!==JSON.stringify(provider.lineups))
         issue.push("primary-vs-provider-team-drift");
       if(JSON.stringify(production.results)!==JSON.stringify(provider.results))
         issue.push("primary-vs-provider-result-drift");
     }
   }
   report.push({date,expected,production:production?.ok?
       {actual:production.actual,teams:production.distinctTeams,
        scored:production.scored,invalidResults:production.invalidResults,
        restored:production.restored}:
       {reason:production?.reason||"read-unavailable"},
     provider:provider?.ok?{actual:provider.actual,teams:provider.distinctTeams,
        scored:provider.scored,invalidResults:provider.invalidResults}:
       {reason:provider?.reason||"read-unavailable"},
     state:issue.length?"review":"ok",reasons:issue});
 }
 return {schema:"wuaihot-worlds-swiss-coverage-observation-v1",
  observedAt:new Date(now).toISOString(),checkedDays:report.length,
  complete:report.filter(x=>x.state==="ok").length,
  requiresReview:report.filter(x=>x.state!=="ok").length,
  // No deployment authorization or production-health mutation follows this data.
  advisoryOnly:true,days:report};
}
async function observeWorldsSwissCoverage({fetchImpl=fetch,now=Date.now()}={}){
 if(!Number.isFinite(now))throw Error('invalid-observation-time');
 // Never request a future Riot matchday just to count placeholder fixtures.
 const eligible=DAYS.filter(([date])=>date<=chicagoDate(now));
 const all=[];let cursor=0;
 const work=async()=>{
   while(cursor<eligible.length){
     const [date,expected]=eligible[cursor++];
     const settled=await Promise.allSettled(["production","provider"].map(async surface=>{
       try{return await readDay(surface,date,fetchImpl)}catch{return {ok:false,reason:"transport-unavailable"}}
     }));
     const data=settled.map(r=>r.status==="fulfilled"?r.value:{ok:false,reason:"transport-unavailable"});
     all.push({date,expected,production:data[0],provider:data[1]});
   }
 };
 await Promise.all([work(),work(),work()]);
 all.sort((a,b)=>a.date.localeCompare(b.date));
 return summarize(all,now);
}
async function main(){
 try{
   const report=await observeWorldsSwissCoverage();
   console.log("WORLDS_SWISS_READONLY_COVERAGE "+JSON.stringify(report));
   if(report.requiresReview)console.log("::warning::Worlds Swiss provider/production matchday coverage requires review; see WORLDS_SWISS_READONLY_COVERAGE.");
   if(process.env.GITHUB_STEP_SUMMARY){
     const table=["### Worlds 2026 · 官方比赛日只读完整性",
       "这是内容巡检，不会影响发布或触发回滚。",
       "| Riot 比赛日 | 应有 | 主站 | 上游 | 结论 |",
       "|---|---:|---:|---:|---|",...report.days.map(r=>
         "| "+r.date+" | "+r.expected+" | "+(r.production.actual===undefined?"不可读":
         r.production.actual+"场 / "+r.production.scored+"场比分")+
         " | "+(r.provider.actual===undefined?"不可读":
         r.provider.actual+"场 / "+r.provider.scored+"场比分")+" | "+r.state+
         (r.reasons.length?" ("+r.reasons.join(", ")+")":"")+" |")].join("\n")+"\n";
     try{appendFileSync(process.env.GITHUB_STEP_SUMMARY,table,{encoding:"utf8"})}catch{}
   }
 }catch(e){
   console.log("WORLDS_SWISS_READONLY_COVERAGE_UNVERIFIABLE "+
     String(e?.message||"error").slice(0,90));
 }
}
if(require.main===module)main();
module.exports={DAYS,ORIGINS,URL_FOR,chicagoDate,readDay,summarize,observeWorldsSwissCoverage};
