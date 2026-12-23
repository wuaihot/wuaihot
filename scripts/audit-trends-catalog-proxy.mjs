import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
const {handleTrendsCatalogProxy,handleTrendsRankingProxy,handleTrendsTopicProxy,getCatalogEndpoint,CATALOG_PROVIDER_TIMEOUT_MS}=
  createRequire(import.meta.url)("../api/_trends-catalog.js");
// Both admission reads must bound the whole upstream JSON body. The 14s
// separate protected-staging probe is never extended or softened.
assert.ok(CATALOG_PROVIDER_TIMEOUT_MS >= 6500 && CATALOG_PROVIDER_TIMEOUT_MS <= 9000);
const source=readFileSync("api/_trends-catalog.js","utf8");
assert.equal((source.match(/signal:AbortSignal.timeout\(CATALOG_PROVIDER_TIMEOUT_MS\)/g)||[]).length,2,
  "direct Catalog and ranking-admission Catalog need the same bounded deadline");
assert.ok(!source.includes("AbortSignal.timeout(3500)"),"retire the cold-Function 3.5s budget");
const env={VITE_TRENDS_DIRECTORY_API:"https://provider.test/trends",VITE_TRENDS_PUBLIC_API:"https://provider.test/trends/public/v1"};
assert.equal(getCatalogEndpoint("display",env),"https://provider.test/trends/display/v1/catalog");
const makeRes=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(v){this.body=v}});
let target;
for(const surface of ["directory","public","display","status"]) {
 const res=makeRes();
 await handleTrendsCatalogProxy({req:{method:"GET",query:{surface}},res,pathValue:"trends-catalog",env,fetchImpl:async url=>{target=url;return {ok:true,json:async()=>surface==="status"?{sources:1,variants:1}:{sources:[{key:"sina",publicAvailable:false}]}}}});
 assert.equal(res.code,200); assert.equal(target.hostname,"provider.test");
 assert.equal(surface==="status"?res.headers["cache-control"]==="no-store":Array.isArray(res.body.sources),true);
}
for(const [method,surface,status] of [["POST","public",405],["GET","https://attacker.test",400]]) {
 const res=makeRes();await handleTrendsCatalogProxy({req:{method,query:{surface}},res,pathValue:"trends-catalog",env,fetchImpl:()=>assert.fail("invalid input reached network")});assert.equal(res.code,status);
}
// Fresh verified cache is intentionally reused, but an explicit forced
// refresh must never turn an upstream failure into a false success.
const res=makeRes();await handleTrendsCatalogProxy({req:{method:"GET",query:{surface:"display",force:"1"}},res,pathValue:"trends-catalog",env,fetchImpl:async()=>{throw new Error("private transport detail")}});assert.equal(res.code,502);assert.equal(JSON.stringify(res.body).includes("private transport"),false);
const forgedStatus=Object.assign(new Error("transport did not return HTTP"),{status:403});
const spoofed=makeRes();
await handleTrendsCatalogProxy({req:{method:"GET",query:{surface:"display",force:"1"}},
 res:spoofed,pathValue:"trends-catalog",env,
 fetchImpl:async()=>{throw forgedStatus;}});
assert.equal(spoofed.code,502,
 "an exception with an arbitrary status property cannot masquerade as an HTTP denial");
// Concurrent anonymous readers must share one fully validated directory
// result. A forced failure must still fail closed, never consume cached data.
const singleflightEnv={VITE_TRENDS_PUBLIC_API:"https://singleflight.test/trends/public/v1"};
let singleflightCalls=0;
const singleflightFetch=async()=>{singleflightCalls++;await new Promise(resolve=>setTimeout(resolve,15));return {
  ok:true,json:async()=>({sources:[{key:"verified-public"}],version:1}),
}};
const readSingleflight=async(query={surface:"public"})=>{
 const res=makeRes();
 await handleTrendsCatalogProxy({req:{method:"GET",query},res,pathValue:"trends-catalog",env:singleflightEnv,fetchImpl:singleflightFetch});
 return res;
};
const many=await Promise.all(Array.from({length:8},()=>readSingleflight()));
assert.equal(singleflightCalls,1,"one live cold read must serve eight concurrent requests");
assert.ok(many.every(x=>x.code===200&&x.body.sources[0].key==="verified-public"));
assert.equal((await readSingleflight()).code,200);
assert.equal(singleflightCalls,1,"validated fresh response must be reused");
const forced=makeRes();
await handleTrendsCatalogProxy({req:{method:"GET",query:{surface:"public",force:"1"}},res:forced,
 pathValue:"trends-catalog",env:singleflightEnv,fetchImpl:async()=>{throw Error("offline")}});
assert.equal(forced.code,502,"forced network failure cannot become a cached success");
assert.equal((await readSingleflight()).code,200,"failed forced read must not poison fresh valid cached catalog");
assert.equal(singleflightCalls,1);
// Rejected or malformed responses must never poison an admission cache, even
// when several callers were waiting on the same in-flight provider read.
const failureEnv={VITE_TRENDS_PUBLIC_API:"https://failed-catalog-read.test/trends/public/v1"};
const callFailedCatalog=async fetchImpl=>{
 const result=makeRes();
 await handleTrendsCatalogProxy({req:{method:"GET",query:{surface:"public"}},res:result,
  pathValue:"trends-catalog",env:failureEnv,fetchImpl});
 return result;
};
let deniedCalls=0;
const deniedReads=await Promise.all(Array.from({length:4},()=>callFailedCatalog(async()=>{
 deniedCalls++;await new Promise(resolve=>setTimeout(resolve,10));
 return {ok:false,status:429,json:async()=>({private:"must-never-leak"})};
})));
assert.equal(deniedCalls,1,"concurrent refused catalog reads are coalesced");
assert.ok(deniedReads.every(r=>r.code===429 && r.headers["cache-control"]==="no-store"),
 "upstream rate-limit refusal must retain its status and never become a false 502");
assert.ok(deniedReads.every(r=>!JSON.stringify(r.body).includes("must-never-leak")));
// Catalog is an admission authority, not a generic best-effort feed. A
// rejected surface must never masquerade as a transient 502 and be retried
// using a weaker surface, cached old data or the upstream error body.
for (const status of [400,401,403,404,409,418,422,429]) {
 const isolatedEnv={VITE_TRENDS_PUBLIC_API:
  `https://catalog-refusal-${status}.test/trends/public/v1`};
 let fetches=0;
 const get=async fetchImpl=>{
  const out=makeRes();
  await handleTrendsCatalogProxy({req:{method:"GET",query:{surface:"public"}},
   res:out,pathValue:"trends-catalog",env:isolatedEnv,fetchImpl});
  return out;
 };
 const denied=await get(async()=>{fetches++;return {ok:false,status,
  json:async()=>assert.fail("denied JSON body must never be read")};});
 assert.equal(denied.code,status,"preserve explicit 4xx catalog refusal");
 assert.equal(denied.headers["cache-control"],"no-store");
 assert.equal(denied.headers["vercel-cdn-cache-control"],undefined);
 assert.equal(JSON.stringify(denied.body).includes("private"),false);
 const recovered=await get(async()=>{fetches++;return {ok:true,
  json:async()=>({sources:[{key:"verified-new-admission"}]})};});
 assert.equal(recovered.code,200,"a refusal must not negatively cache a later grant");
 assert.equal(recovered.body.sources[0].key,"verified-new-admission");
 assert.equal(fetches,2);
}
for (const status of [500,502,503]) {
 const isolatedEnv={VITE_TRENDS_PUBLIC_API:
  `https://catalog-server-${status}.test/trends/public/v1`};
 const out=makeRes();
 await handleTrendsCatalogProxy({req:{method:"GET",query:{surface:"public"}},
  res:out,pathValue:"trends-catalog",env:isolatedEnv,
  fetchImpl:async()=>({ok:false,status})});
 assert.equal(out.code,502,"server outage still fails closed as 502");
 assert.equal(out.headers["cache-control"],"no-store");
}
const malformed=await callFailedCatalog(async()=>({ok:true,json:async()=>({sources:null})}));
assert.equal(malformed.code,502,"malformed catalog cannot become trusted cache");
let recoveredCatalogCalls=0;
const recoveredCatalog=await callFailedCatalog(async()=>{
 recoveredCatalogCalls++;return {ok:true,json:async()=>({sources:[{key:"verified-after-denial"}]})};
});
assert.equal(recoveredCatalog.code,200,"valid post-denial response must get a fresh provider read");
assert.equal(recoveredCatalogCalls,1);
// Ranking admission reads the very same surface Catalog. A refusal here
// must stop before making any ranking request; no Public->Display escalation.
for (const status of [401,403,404,429]) {
 let callsOnDenied=0;
 const rejectedEnv={VITE_TRENDS_DISPLAY_API:
  `https://rank-admission-${status}.test/trends/display/v1`};
 const result=makeRes();
 await handleTrendsRankingProxy({
  req:{method:"GET",query:{surface:"display",variant:"hot"}},
  res:result,pathValue:"trends-ranking/weibo",env:rejectedEnv,
  fetchImpl:async()=>{callsOnDenied++;return {ok:false,status,
   json:async()=>assert.fail("denied admission cannot parse private data")};},
 });
 assert.equal(result.code,status,"a rejected ranking admission preserves 4xx");
 assert.equal(callsOnDenied,1,"never request ranking after a denied catalog");
 assert.equal(result.headers["cache-control"],"no-store");
}
const calls=[];
const rankingFetch=async url=>{
 const target=new URL(url); calls.push(target);
 return {ok:true,json:async()=>target.pathname.endsWith("/catalog")
   ? {sources:[{key:"weibo",defaultVariant:"hot",variantGroups:[{options:[{key:"hot"},{key:"entertainment"},{key:"disabled",runtimeAvailability:"unavailable"}]}]}]}
   : {data:{source:{key:"weibo"},items:[{rank:1,title:"真实榜单"}]}}};
};
const ranking=async (query={},pathValue="trends-ranking/weibo",method="GET",fetchImpl=rankingFetch)=>{
 const result=makeRes();await handleTrendsRankingProxy({req:{method,query:{surface:"display",...query}},res:result,pathValue,env,fetchImpl});return result;
};
assert.equal((await ranking({variant:"entertainment",limit:1000})).code,200);
assert.equal(calls.at(-1).pathname,"/trends/display/v1/rankings/weibo");
assert.equal(calls.at(-1).searchParams.get("variant"),"entertainment");
assert.equal(calls.at(-1).searchParams.get("limit"),"100");
const cachedCatalogCalls=calls.filter(c=>c.pathname.endsWith("/catalog")).length;
assert.equal((await ranking()).code,200);
assert.equal(calls.filter(c=>c.pathname.endsWith("/catalog")).length,cachedCatalogCalls,"same surface must reuse bounded catalog cache");
for(const variant of ["disabled","unknown","https://attacker.test"]) assert.equal((await ranking({variant})).code,404);
assert.equal((await ranking({},"trends-ranking/unknown")).code,404);
assert.equal((await ranking({},"trends-ranking/../secret")).code,400);
assert.equal((await ranking({surface:"private"})).code,400);
assert.equal((await ranking({},"trends-ranking/weibo","POST")).code,405);
assert.equal((await ranking({force:"1"})).headers["cache-control"],"no-store");
const failedRanking=await ranking({force:"1"},"trends-ranking/weibo","GET",async()=>{throw new Error("private credentials")});
assert.equal(failedRanking.code,200);assert.equal(failedRanking.body.refreshFallback,true);assert.equal(JSON.stringify(failedRanking.body).includes("private credentials"),false);
console.log("[catalog-proxy] bounded surfaces and rankings, variant admission, cache/status, methods and sanitized failure verified");

const newVariantFailure=await ranking({variant:"entertainment",limit:99,force:"1"},"trends-ranking/weibo","GET",async()=>{throw new Error("upstream unavailable")});
assert.equal(newVariantFailure.code,502,"never borrow another period/limit snapshot");
for (const status of [400,401,403,404,409,418,422,429]) {
 assert.equal((await ranking({force:"1"},"trends-ranking/weibo","GET",rankingFetch)).code,200,"seed an authorized snapshot before testing revocation");
 const denied=await ranking({force:"1"},"trends-ranking/weibo","GET",async()=>({ok:false,status,json:async()=>({private:"must-not-leak"})}));
 assert.equal(denied.code,status,"client rejection must not borrow a cached success or be disguised as 502");
 assert.equal(denied.headers["cache-control"],"no-store","rejected responses must not become CDN cache entries");
 assert.equal(denied.body.refreshFallback,undefined,"client rejection is not a stale-success fallback");
 assert.equal(JSON.stringify(denied.body).includes("must-not-leak"),false,"do not expose upstream rejection bodies");
 assert.equal((await ranking({},"trends-ranking/weibo","GET",async()=>({ok:false,status}))).code,status,"client rejection evicts fresh in-process cache too");
}
assert.equal((await ranking({force:"1"},"trends-ranking/weibo","GET",rankingFetch)).code,200);
const transientRanking=await ranking({force:"1"},"trends-ranking/weibo","GET",async()=>({ok:false,status:503}));
assert.equal(transientRanking.code,200,"a bounded stale snapshot remains available on server failures");
assert.equal(transientRanking.body.refreshFallback,true);
assert.equal(transientRanking.headers["cache-control"],"no-store");
assert.equal(calls.filter(c=>c.pathname.endsWith("/catalog")).length,cachedCatalogCalls,"ranking refresh must not force re-read admission catalog");

const topicQuery = { limit:"160", max_rank:"80", min_sources:"1" };
const topicNow = Date.now;
let topicTime = 1796184000000;
let topicCalls = 0;
let releaseTopic;
const topicFetcher = async () => {
  const responseIndex = ++topicCalls;
  if (responseIndex === 2) await new Promise(resolve => { releaseTopic = resolve; });
  if (responseIndex === 4) return new Response(null, {status:403});
  return Response.json({code:200,data:{
    schema:"topic-feed-v1",topic:{key:"chigua"},events:[],coverage:{},generatedAt:responseIndex,
  }});
};
const readTopic = async (query = topicQuery) => {
  const res = makeRes();
  await handleTrendsTopicProxy({req:{method:"GET",query},res,pathValue:"trends-topic/chigua",env,fetchImpl:topicFetcher});
  return res;
};
try {
  Date.now = () => topicTime;
  assert.equal((await readTopic()).body.data.generatedAt,1);
  assert.equal((await readTopic()).body.data.generatedAt,1);
  topicTime += 31_000;
  const stale = await readTopic();
  assert.equal(stale.body.data.snapshotStale,true);
  assert.equal(stale.body.data.generatedAt,1);
  assert.equal(stale.headers["cache-control"],"no-store");
  await readTopic();
  assert.equal(topicCalls,2,"overlapping stale reads trigger only one refresh");
  topicTime++;
  const forced = await readTopic({...topicQuery,_:String(topicTime)});
  assert.equal(forced.body.data.generatedAt,3);
  releaseTopic();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal((await readTopic()).body.data.generatedAt,3,"older completion cannot overwrite forced refresh");
  topicTime++;
  assert.equal((await readTopic({...topicQuery,_:String(topicTime)})).code,403);
  assert.equal((await readTopic()).body.data.generatedAt,5,"denial clears the cached topic");
} finally {
  Date.now = topicNow;
}
