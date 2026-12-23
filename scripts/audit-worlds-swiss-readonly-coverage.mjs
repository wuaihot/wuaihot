import assert from "node:assert/strict";
import observer from "./observe-worlds-swiss-coverage.cjs";
const {DAYS,readDay,summarize,observeWorldsSwissCoverage}=observer;
assert.deepEqual(DAYS.map(([date,count])=>[date,count]),[
 ["2026-10-23",8],["2026-10-24",8],["2026-10-25",4],["2026-10-26",4],
 ["2026-10-28",2],["2026-10-29",2],["2026-10-30",2],["2026-10-31",3]
]);
const now=Date.parse("2026-10-27T10:00:00Z"); // Chicago Oct 27
const initial=115660540726095001n;
const fixture=Object.fromEntries(DAYS.map(([day,count],dateIndex)=>[
 day,Array.from({length:count},(_,i)=>({
  id:String(initial+BigInt(dateIndex*25+i)),phase:"swiss",unitName:"BO1",
  startAt:day+"T18:00:00Z",status:"OFFICIAL",showResults:true,
  home:{name:"H"+i,result:"1",winner:true},
  away:{name:"A"+i,result:"0"}
 }))
]));
const wrap=(date,items)=>({data:{event:"worlds-2026",date,total:items.length,items}});
const response=(date,items)=>new Response(JSON.stringify(wrap(date,items)),{
 status:200,headers:{"content-type":"application/json"}
});
let count=0;const readRequests=[];
const good=async(url,opts)=>{
 count++;readRequests.push(url);
 assert.equal(opts.method,"GET");
 assert.equal(opts.redirect,"error");
 assert.equal(opts.cache,"no-store");
 assert.equal(opts.headers.Accept,"application/json");
 const target=new URL(url),day=target.searchParams.get("date");
 assert.equal(target.searchParams.get("limit"),"0");
 assert.ok(["api.wpbetter.cn","hot.wuaishare.cn"].includes(target.hostname));
 assert.ok(fixture[day],"unexpected day");
 return response(day,fixture[day]);
};
const result=await observeWorldsSwissCoverage({fetchImpl:good,now});
assert.equal(result.schema,"wuaihot-worlds-swiss-coverage-observation-v1");
assert.equal(result.advisoryOnly,true);
assert.equal(result.checkedDays,4);
assert.equal(result.complete,4);
assert.equal(result.requiresReview,0);
assert.equal(count,8,"only four already-started Chicago days should be probed");
assert.equal(readRequests.some(x=>x.includes("2026-10-28")),false,"future day not polled");
assert.deepEqual(result.days.map(r=>[r.date,r.expected,r.production.actual,r.provider.actual]),[
 ["2026-10-23",8,8,8],["2026-10-24",8,8,8],["2026-10-25",4,4,4],["2026-10-26",4,4,4]
]);
const missing=async(url)=>{
 const {hostname,searchParams}=new URL(url),day=searchParams.get("date");
 return response(day,hostname==="api.wpbetter.cn"&&day==="2026-10-26"?
  fixture[day].slice(0,3):fixture[day]);
};
const upstreamShortfall=await observeWorldsSwissCoverage({fetchImpl:missing,now});
assert.equal(upstreamShortfall.requiresReview,1);
assert.deepEqual(upstreamShortfall.days.at(-1).reasons.sort(),[
 "primary-vs-provider-identity-drift","provider-completed-results-3-of-4",
 "provider-count-3-of-4","provider-teams-6-of-8"
].sort());
const siteMissing=async(url)=>{
 const {hostname,searchParams}=new URL(url),day=searchParams.get("date");
 return response(day,hostname==="hot.wuaishare.cn"&&day==="2026-10-26"?
  fixture[day].slice(0,3):fixture[day]);
};
const prodShortfall=await observeWorldsSwissCoverage({fetchImpl:siteMissing,now});
assert.ok(prodShortfall.days.at(-1).reasons.includes("production-count-3-of-4"));
assert.equal(prodShortfall.days.at(-1).production.actual,3);
const networkFault=async(url)=>{
 const {hostname,searchParams}=new URL(url),day=searchParams.get("date");
 if(hostname==="hot.wuaishare.cn"&&day==="2026-10-23")
  return new Response("no gateway",{status:502});
 return response(day,fixture[day]);
};
const transient=await observeWorldsSwissCoverage({fetchImpl:networkFault,now});
assert.ok(transient.days[0].reasons.includes("production-unavailable"));
assert.deepEqual(transient.days[0].production,{reason:"http-502"});
assert.equal(transient.days[0].provider.actual,8,"HTTP 502 not confused with upstream fixture loss");
// Historical fixtures with an intact match ID but a missing or wrong score
// must not be accepted as complete, and real disagreements stay advisory.
const lostScore=[...fixture["2026-10-26"]];
lostScore[2]={...lostScore[2],home:{name:"H2"},away:{name:"A2"}};
const lostScoreFeed=async url=>{
 const {hostname,searchParams}=new URL(url),day=searchParams.get("date");
 return response(day,hostname==="hot.wuaishare.cn"&&day==="2026-10-26"?
   lostScore:fixture[day]);
};
const missingResult=await observeWorldsSwissCoverage({fetchImpl:lostScoreFeed,now});
assert.ok(missingResult.days.at(-1).reasons.includes("production-invalid-completed-results-1"));
assert.ok(missingResult.days.at(-1).reasons.includes("production-completed-results-3-of-4"));
assert.ok(missingResult.days.at(-1).reasons.includes("primary-vs-provider-result-drift"));
assert.equal(missingResult.days.at(-1).production.actual,4,
  "all four match IDs remain, but the score is still missing");
const newTeam=[...fixture["2026-10-26"]];
newTeam[0]={...newTeam[0],home:{...newTeam[0].home,name:"Z7"}};
const swappedTeamFeed=async url=>{
 const {hostname,searchParams}=new URL(url),day=searchParams.get("date");
 return response(day,hostname==="api.wpbetter.cn"&&day==="2026-10-26"?
   newTeam:fixture[day]);
};
const teamDrift=await observeWorldsSwissCoverage({fetchImpl:swappedTeamFeed,now});
assert.deepEqual(teamDrift.days.at(-1).reasons,["primary-vs-provider-team-drift"],
  "all match IDs and results remain, but a team was assigned to the wrong fixture");
const revised=[...fixture["2026-10-26"]];
revised[1]={...revised[1],home:{name:"H1",result:"0"},
  away:{name:"A1",result:"1",winner:true}};
const wrongWinner=async url=>{
 const {hostname,searchParams}=new URL(url),day=searchParams.get("date");
 return response(day,hostname==="api.wpbetter.cn"&&day==="2026-10-26"?
   revised:fixture[day]);
};
const differentWinner=await observeWorldsSwissCoverage({fetchImpl:wrongWinner,now});
assert.deepEqual(differentWinner.days.at(-1).reasons,
  ["primary-vs-provider-result-drift"],
  "different valid score and winner must not look like a transport or ID failure");
// The first BO3 can still be scheduled while the day is live.
// Flag unresolved results only after the FINAL kickoff plus a generous grace.
const scheduledDay=fixture["2026-10-28"].map(row=>({
 ...row,status:"SCHEDULED",showResults:false,
 home:{name:row.home.name},away:{name:row.away.name}
}));
const inProgress=async url=>{
 const day=new URL(url).searchParams.get("date");
 return response(day,day==="2026-10-28"?scheduledDay:fixture[day]);
};
const early=await observeWorldsSwissCoverage({fetchImpl:inProgress,
  now:Date.parse("2026-10-28T21:00:00Z")});
assert.equal(early.days.at(-1).state,"ok",
  "do not demand completed results while today's matches can still be live");
const late=await observeWorldsSwissCoverage({fetchImpl:inProgress,
  now:Date.parse("2026-10-29T03:00:00Z")});
assert.ok(late.days.find(x=>x.date==="2026-10-28").reasons.includes(
  "production-completed-results-0-of-2"),
  "after the day's final kickoff + six hours two unchanged SCHEDULED results must be noticed");
const duplicate=[...fixture["2026-10-26"]];
duplicate[3]={...duplicate[3],id:duplicate[2].id,home:{name:duplicate[0].home.name}};
const dup=await readDay("production","2026-10-26",async()=>response("2026-10-26",duplicate));
assert.ok(dup.duplicateCount>0);
const overlarge=await readDay("production","2026-10-26",async()=>new Response("{}",{
 status:200,headers:{"content-length":"100001"}}));
assert.deepEqual(overlarge,{ok:false,reason:"response-oversized"});
const malformed=await readDay("production","2026-10-26",async()=>new Response("{}",{status:200}));
assert.deepEqual(malformed,{ok:false,reason:"unexpected-provider-envelope"});
const later=await observeWorldsSwissCoverage({fetchImpl:good,now:Date.parse("2026-10-28T21:00:00Z")});
assert.equal(later.checkedDays,5,"same-day matches already started must be monitored");
assert.equal(later.complete,5);
assert.equal(summarize([],now).requiresReview,0);
const emptyDay=async(url)=>{
 const {searchParams}=new URL(url),day=searchParams.get('date');
 return response(day,day==='2026-10-28'?[]:fixture[day]);
};
const beforeFourth=await observeWorldsSwissCoverage({
 fetchImpl:emptyDay,now:Date.parse('2026-10-28T19:59:00Z')});
assert.equal(beforeFourth.checkedDays,4,'do not report an empty day before official first kickoff');
const duringFourth=await observeWorldsSwissCoverage({
 fetchImpl:emptyDay,now:Date.parse('2026-10-28T20:01:00Z')});
assert.equal(duringFourth.checkedDays,5);
assert.equal(duringFourth.requiresReview,1,
 'an entirely empty 0/2 source day must raise a live-day observation immediately');
assert.ok(duringFourth.days.at(-1).reasons.includes('production-count-0-of-2'));
assert.ok(duringFourth.days.at(-1).reasons.includes('provider-count-0-of-2'));

console.log("WORLDS_SWISS_READONLY_OBSERVER_OK: 8/8 + 4/4, upstream vs site, 502, dup, future guard");
