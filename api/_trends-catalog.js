const {recoverWorldsSwissDayFromOfficialStage}=require('./_worlds-riot-bracket-recovery.cjs');
// The 216-source / 766-variant catalog is an end-to-end JSON read.
// A 3.5s deadline can abort its response body during a cold cloud fetch,
// failing production staging even when the upstream is healthy.
// Keep this bounded below the independent 14s staged-health limit;
// no fallback to a less restrictive source or accepting an invalid body.
const CATALOG_PROVIDER_TIMEOUT_MS = 7500;
const value = v => String(Array.isArray(v) ? v[0] || "" : v || "");
const base = v => value(v).replace(/\/$/, "");
const getCatalogEndpoint = (surface, env) => {
  const directory = base(env.VITE_TRENDS_DIRECTORY_API || env.TRENDS_DIRECTORY_API);
  const publicApi = base(env.VITE_TRENDS_PUBLIC_API || env.TRENDS_PUBLIC_API);
  const display = base(env.VITE_TRENDS_DISPLAY_API || env.TRENDS_DISPLAY_API ||
    (publicApi.endsWith("/public/v1") ? publicApi.replace(/\/public\/v1$/, "/display/v1") : directory ? directory + "/display/v1" : ""));
  return {
    directory: directory ? directory + "/catalog.json" : "",
    public: publicApi ? publicApi + "/catalog" : "",
    display: display ? display + "/catalog" : "",
    status: display ? display + "/status" : "",
  }[surface] || "";
};
// Per-function-instance optimization only: an already fully validated
// catalog may be reused for a short, fresh window. Never cache a denial,
// incomplete body, forced refresh or transport failure.
const proxyCatalogCache = new Map();
const proxyCatalogInflight = new Map();
const PROXY_CATALOG_FRESH_MS = 30_000;
// Preserve explicit upstream admission/authorization denials. A 4xx means
// this surface was refused, not that a different or stale catalog is usable.
// Never project upstream error bodies or credentials to the public response.
const catalogUpstreamError = (response) => {
  const error = new Error("catalog_upstream_unavailable");
  if (Number.isInteger(response?.status) && response.status >= 400 && response.status < 500) {
    error.status = response.status;
    error.catalogExplicitDenial = true;
  }
  return error;
};
const readValidatedProxyCatalog = async (key,url,fetchImpl,force,surface) => {
  const cached=proxyCatalogCache.get(key);
  if (!force && cached && Date.now()-cached.at < PROXY_CATALOG_FRESH_MS) return cached.data;
  if (!force && proxyCatalogInflight.has(key)) return proxyCatalogInflight.get(key);
  const read=(async()=>{
    const upstream=await fetchImpl(url,{
      headers:{Accept:"application/json"},
      signal:AbortSignal.timeout(CATALOG_PROVIDER_TIMEOUT_MS),
      cache:force?"no-store":"default",
    });
    if(!upstream.ok)throw catalogUpstreamError(upstream);
    const data=await upstream.json();
    if(!data || (surface!=="status" && !Array.isArray(data.sources)))
      throw new Error("catalog_invalid_schema");
    if(!force)proxyCatalogCache.set(key,{at:Date.now(),data});
    return data;
  })();
  if(!force)proxyCatalogInflight.set(key,read);
  try{return await read}finally{
    if(!force && proxyCatalogInflight.get(key)===read)proxyCatalogInflight.delete(key);
  }
};
const handleTrendsCatalogProxy = async ({req,res,pathValue,fetchImpl=fetch,env=process.env}) => {
  if (pathValue !== "trends-catalog") return false;
  const fail = (status, message) => {
    res.setHeader("cache-control", "no-store");
    res.status(status).json({code:status,message});
    return true;
  };
  if (!["GET","HEAD"].includes(req.method)) {
    res.setHeader("allow","GET, HEAD"); return fail(405,"Method not allowed");
  }
  const surface = value(req.query.surface);
  if (!["directory","public","display","status"].includes(surface)) return fail(400,"Unknown catalog surface");
  const endpoint = getCatalogEndpoint(surface,env);
  if (!endpoint) return fail(503,"Catalog is not configured");
  try {
    const url = new URL(endpoint);
    if (!["https:","http:"].includes(url.protocol)) return fail(503,"Catalog is not configured");
    const force = value(req.query.force) === "1" || surface === "status";
    url.searchParams.set(surface === "status" ? "_status" : "_catalog", String(force ? Date.now() : Math.floor(Date.now()/300000)));
    const key=surface+":"+endpoint;
    const payload=await readValidatedProxyCatalog(key,url,fetchImpl,force,surface);
    res.setHeader("cache-control", force ? "no-store" : "public, max-age=30, stale-while-revalidate=60");
    res.setHeader("vercel-cdn-cache-control", force ? "no-store" : "public, max-age=60, stale-while-revalidate=120");
    res.status(200).json(payload); return true;
  } catch(error) {
    return fail(error?.catalogExplicitDenial===true &&
      Number.isInteger(error.status) && error.status>=400 && error.status<500
      ? error.status : 502,"Catalog read unavailable");
  }
};
const catalogCache = new Map();
const catalogRequests = new Map();
const readSurfaceCatalog = async (endpoint, fetchImpl, force = false) => {
  const cached = catalogCache.get(endpoint);
  if (!force && cached && Date.now() - cached.at < 300000) return cached.data;
  if (catalogRequests.has(endpoint)) return catalogRequests.get(endpoint);
  const request = (async () => {
    const response = await fetchImpl(endpoint,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(CATALOG_PROVIDER_TIMEOUT_MS)});
    if (!response.ok) throw catalogUpstreamError(response);
    const data = await response.json();
    if (!Array.isArray(data?.sources)) throw new Error("catalog_invalid");
    catalogCache.set(endpoint,{at:Date.now(),data});return data;
  })();
  catalogRequests.set(endpoint,request);
  try { return await request; } finally { catalogRequests.delete(endpoint); }
};
const rankingCache = new Map();
const rankingRequests = new Map();
const RANKING_FRESH_MS = 20000;
const RANKING_FALLBACK_MS = 300000;
// A 4xx response is a source-level refusal, not a transient outage.
// Never mask revoked admission, authentication or rate limits with an old 200.
const isRankingClientFailure = status => Number.isInteger(status) && status >= 400 && status < 500;
const readRankingSnapshot = async (url, fetchImpl, force) => {
  const key = String(url);
  const cached = rankingCache.get(key);
  if (!force && cached && Date.now()-cached.at < RANKING_FRESH_MS) return cached.data;
  if (rankingRequests.has(key)) return rankingRequests.get(key);
  const request = (async () => {
    try {
      const response = await fetchImpl(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(5000)});
      if (!response.ok) {
        const error = new Error("ranking_read_failed"); error.status=response.status; throw error;
      }
      const data = await response.json();
      if (!data?.data?.source || !Array.isArray(data?.data?.items)) throw new Error("ranking_invalid");
      rankingCache.delete(key); rankingCache.set(key,{at:Date.now(),data});
      if (rankingCache.size > 250) rankingCache.delete(rankingCache.keys().next().value);
      return data;
    } catch (error) {
      if (isRankingClientFailure(error.status)) rankingCache.delete(key);
      if (cached && Date.now()-cached.at < RANKING_FALLBACK_MS && !isRankingClientFailure(error.status)) {
        return {...cached.data,refreshFallback:true};
      }
      throw error;
    }
  })();
  rankingRequests.set(key,request);
  try {return await request;} finally {rankingRequests.delete(key);}
};
const handleTrendsRankingProxy = async ({req,res,pathValue,fetchImpl=fetch,env=process.env}) => {
  if (!pathValue.startsWith("trends-ranking/")) return false;
  const fail = (code,message) => {res.setHeader("cache-control","no-store");res.status(code).json({code,message});return true};
  if (!["GET","HEAD"].includes(req.method)) {res.setHeader("allow","GET, HEAD");return fail(405,"Method not allowed")}
  const source = pathValue.slice("trends-ranking/".length);
  const surface = value(req.query.surface);
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(source) || !["public","display"].includes(surface)) return fail(400,"Invalid ranking request");
  const endpoint = getCatalogEndpoint(surface,env);
  if (!endpoint) return fail(503,"Ranking provider is not configured");
  try {
    if (!["https:","http:"].includes(new URL(endpoint).protocol)) return fail(503,"Ranking provider is not configured");
    const force = value(req.query.force) === "1";
    const catalog = await readSurfaceCatalog(endpoint,fetchImpl);
    const entry = catalog.sources.find(s=>s.key===source);
    if (!entry) return fail(404,"Ranking is not admitted on this surface");
    const variant = value(req.query.variant) || value(entry.defaultVariant);
    const variants = new Set((entry.variantGroups||[]).flatMap(g=>(g.options||[]).filter(o=>!o.runtimeAvailability||o.runtimeAvailability==="available").map(o=>value(o.key))));
    if (entry.defaultVariant) variants.add(value(entry.defaultVariant));
    if (variant && !variants.has(variant)) return fail(404,"Ranking variant is not admitted");
    const url = new URL(endpoint.replace(/\/catalog$/, "/rankings/") + encodeURIComponent(source));
    const limit = Math.min(100,Math.max(1,Math.floor(Number(value(req.query.limit))||20)));
    url.searchParams.set("limit",String(limit));
    if (variant) url.searchParams.set("variant",variant);
    const data = await readRankingSnapshot(url,fetchImpl,force);
    res.setHeader("cache-control",force || data.refreshFallback ? "no-store" : "public, max-age=20, stale-while-revalidate=40");
    res.setHeader("vercel-cdn-cache-control",force || data.refreshFallback ? "no-store" : "public, max-age=30, stale-while-revalidate=60");
    res.status(200).json(data);return true;
  } catch (error) { return fail(isRankingClientFailure(error.status) ? error.status : 502,"Ranking read unavailable"); }
};
// Same-origin, anonymous public Event Display read surface for isolated previews.
// Scope is deliberately narrower than a general HTTP proxy: only Event Hub
// paths and bounded known query fields; no credentials, cookies or redirects.
const handleTrendsEventProxy = async ({req,res,pathValue,fetchImpl=fetch,env=process.env}) => {
  if (!pathValue.startsWith("trends-event/")) return false;
  const fail = (code,message) => {
    res.setHeader("cache-control","no-store");
    res.status(code).json({code,message});
    return true;
  };
  if (!["GET","HEAD"].includes(req.method)) {
    res.setHeader("allow","GET, HEAD");
    return fail(405,"Method not allowed");
  }
  const match=/^trends-event\/events(?:\/([a-z0-9][a-z0-9-]{0,59})(?:\/(medals|schedule|news|regional-news|briefs))?)?$/.exec(pathValue);
  if (!match) return fail(400,"Invalid event read path");
  const allowed=new Set(["date","discipline","locale","medal_limit","schedule_limit","news_limit","limit","region","_"]);
  const query=new URLSearchParams();
  let force=false;
  for(const [key,raw] of Object.entries(req.query||{})){
    if(key==="path") continue; // Vercel catch-all route metadata, never forwarded.
    if(!allowed.has(key) || typeof raw!=="string" || raw.length>64) return fail(400,"Invalid event query");
    const valid=key==="_" ? /^\d{13,16}$/.test(raw)
      : key==="date" ? /^\d{4}-\d{2}-\d{2}$/.test(raw)
      : key==="locale" ? /^[a-z]{2}(?:-[A-Za-z]{2})?$/.test(raw)
      : ["discipline","region"].includes(key) ? /^[a-z0-9][a-z0-9-]{0,59}$/.test(raw)
      : /^\d{1,4}$/.test(raw) && Number(raw)<=1000;
    if(!valid) return fail(400,"Invalid event query");
    query.set(key,raw);
    if(key==="_") force=true;
  }
  const endpoint=getCatalogEndpoint("display",env);
  if(!endpoint) return fail(503,"Public event display is not configured");
  try{
    const upstreamUrl=new URL(endpoint);
    if(upstreamUrl.protocol!=="https:" || upstreamUrl.username || upstreamUrl.password ||
       upstreamUrl.search || upstreamUrl.hash || !upstreamUrl.pathname.endsWith("/display/v1/catalog") ||
       /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)$/.test(upstreamUrl.hostname))
      return fail(503,"Public event display is not configured");
    upstreamUrl.pathname=upstreamUrl.pathname.replace(/\/catalog$/,"") + "/events"
      + (match[1]?"/"+match[1]:"") + (match[2]?"/"+match[2]:"");
    upstreamUrl.search=query.toString();
    const upstream=await fetchImpl(upstreamUrl.toString(),{
      method:"GET",redirect:"error",headers:{Accept:"application/json"},
      signal:AbortSignal.timeout(12000),
    });
    if(!upstream.ok)
      return fail([401,403,404,429].includes(upstream.status)?upstream.status:502,"Public event read unavailable");
    const raw=await upstream.text();
    if(Buffer.byteLength(raw,"utf8")>2*1024*1024) return fail(502,"Event response too large");
    let payload;
    try{payload=JSON.parse(raw);}catch{return fail(502,"Invalid event response");}
    if(!payload || !Object.hasOwn(payload,"data")) return fail(502,"Invalid event response");
    // An in-progress Riot Swiss match can disappear from the schedule feed.
    // Reconcile ONLY Worlds 2026 single-day fixture gaps from Riot's exact
    // public Swiss bracket; never infer or invent a match ID/team/score.
    if(req.method==="GET" && match[1]==="worlds-2026" &&
       match[2]==="schedule" && query.has("date") &&
       upstreamUrl.hostname==="api.wpbetter.cn")
      payload=await recoverWorldsSwissDayFromOfficialStage(
        payload,query.get("date"),{fetchImpl});
    const cache=force?"no-store":"public, max-age=10, stale-while-revalidate=30";
    res.setHeader("cache-control",cache);
    res.setHeader("vercel-cdn-cache-control",force?"no-store":"public, max-age=20, stale-while-revalidate=30");
    if(req.method==="HEAD"){res.status(200).end();return true;}
    res.status(200).json(payload);
    return true;
  }catch{return fail(502,"Public event read unavailable");}
};

// Only an explicitly admitted public Worlds historic source slice may be proxied.
// Do not widen this path to arbitrary topics, hosts, or provider credentials.
const handleTrendsTopicArchiveProxy = async ({req,res,pathValue,fetchImpl=fetch,env=process.env}) => {
  if (!pathValue.startsWith("trends-topic-archive/")) return false;
  const fail=(status,message)=>{
    res.setHeader("cache-control","no-store");
    res.status(status).json({code:status,message});
    return true;
  };
  if (!["GET","HEAD"].includes(req.method)) {
    res.setHeader("allow","GET, HEAD");
    return fail(405,"Method not allowed");
  }
  if (pathValue!=="trends-topic-archive/worlds-2026") return fail(400,"Invalid historic topic");
  const query=new URLSearchParams();
  let force=false;
  for(const [key,raw] of Object.entries(req.query||{})){
    if(key==="path")continue;
    if(typeof raw!=="string" || !["limit","_"].includes(key))return fail(400,"Invalid historic query");
    if(key==="limit" && (!/^\d{1,3}$/.test(raw) || Number(raw)<1 || Number(raw)>100))
      return fail(400,"Invalid historic limit");
    if(key==="_" && !/^\d{13,16}$/.test(raw))return fail(400,"Invalid historic refresh");
    query.set(key,raw);
    if(key==="_")force=true;
  }
  const displayEndpoint=getCatalogEndpoint("display",env);
  const publicEndpoint=getCatalogEndpoint("public",env);
  if(!displayEndpoint && !publicEndpoint)return fail(503,"Historic source not configured");
  try{
    const urlFor=(endpoint,surface)=>{
      const url=new URL(endpoint);
      if(url.protocol!=="https:" || url.username || url.password || url.search || url.hash ||
         !url.pathname.endsWith("/"+surface+"/v1/catalog") ||
         /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)$/.test(url.hostname))
        throw Error("invalid historic provider identity");
      url.pathname=url.pathname.replace(/\/catalog$/,"/topics/worlds-2026/archive");
      url.search=query.toString();
      return url.toString();
    };
    const fetchArchive=endpoint=>fetchImpl(endpoint,{
      method:"GET",redirect:"error",headers:{Accept:"application/json"},
      signal:AbortSignal.timeout(20000),
    });
    // Display v1 explicitly authorizes historic source navigation; the older
    // Public Feed remains a Douyin-only compatibility read. Fallback only
    // when the new Display route is not yet implemented (HTTP 404).
    const displayUrl=displayEndpoint?urlFor(displayEndpoint,"display"):null;
    let upstream=displayUrl?await fetchArchive(displayUrl):null;
    if(!upstream || upstream.status===404){
      if(!publicEndpoint)return fail(503,"Historic Display unavailable");
      upstream=await fetchArchive(urlFor(publicEndpoint,"public"));
    }
    if(!upstream.ok)
      return fail([401,403,404,429].includes(upstream.status)?upstream.status:502,"Historic source unavailable");
    const raw=await upstream.text();
    if(Buffer.byteLength(raw,"utf8")>512*1024)return fail(502,"Historic archive too large");
    let payload;try{payload=JSON.parse(raw);}catch{return fail(502,"Invalid historic archive");}
    const coverage=payload?.data?.coverage;
    // A verified bounded Display archive is a different contract from the
    // transitional legacy Public slice. Never accept an arbitrary sample label.
    const validWorldsSample=coverage?.sample==="materialized-complete-nonstale-observations" ||
      (coverage?.sample==="bounded-latest-complete-nonstale-observations" &&
       coverage.completeness==="historical-multi-source-slice" &&
       coverage.observationsCappedAtPerTarget===96 &&
       coverage.rankingEvidenceDays===3 &&
       typeof coverage.rankingEvidenceFrom==="string" &&
       /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(coverage.rankingEvidenceFrom) &&
       Number.isFinite(Date.parse(coverage.rankingEvidenceFrom)));
    if(payload?.data?.schema!=="topic-archive-v1" || payload?.data?.topic!=="worlds-2026" ||
       !Array.isArray(payload.data.events) || !payload.data.window?.from ||
       !validWorldsSample || coverage?.noFullCoverageClaim!==true)
      return fail(502,"Invalid historic archive");
    const cache=force?"no-store":"public, max-age=30, stale-while-revalidate=120";
    res.setHeader("cache-control",cache);
    res.setHeader("vercel-cdn-cache-control",cache);
    if(req.method==="HEAD"){res.status(200).end();return true;}
    res.status(200).json(payload);
    return true;
  }catch(error){
    return fail(error?.message==="invalid historic provider identity"?503:502,"Historic source unavailable");
  }
};

// Same-origin public topic read for Worlds 2026. No arbitrary topic/host proxy:
// Safari, protected Previews and production share one bounded read contract.
const topicSnapshots = new WeakMap();
const TOPIC_FRESH_MS = 30_000;
const TOPIC_STALE_MS = 60 * 60_000;

async function readPublicTopic(url, topic, fetchImpl) {
  const upstream = await fetchImpl(url.toString(), {
    method: "GET", redirect: "error", headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(topic === "chigua" ? 18000 : 12000),
  });
  if (!upstream.ok) {
    const code = [401, 403, 404, 429].includes(upstream.status) ? upstream.status : 502;
    return { code, message: "Public topic unavailable" };
  }
  const raw = await upstream.text();
  if (Buffer.byteLength(raw, "utf8") > (topic === "chigua" ? 1024 * 1024 : 256 * 1024)) {
    return { code: 502, message: "Topic too large" };
  }
  let payload;
  try { payload = JSON.parse(raw); } catch { return { code: 502, message: "Invalid topic response" }; }
  if (payload?.data?.schema !== "topic-feed-v1" || payload?.data?.topic?.key !== topic ||
      !Array.isArray(payload.data.events) || !payload.data.coverage) {
    return { code: 502, message: "Invalid topic response" };
  }
  return { code: 200, payload };
}

async function readChiguaSnapshot(url, fetchImpl, force) {
  let entry = topicSnapshots.get(fetchImpl);
  const key = url.origin + url.pathname;
  if (!entry || entry.key !== key) {
    entry = { key, snapshot: null, pending: null, forced: null, sequence: 0, published: 0 };
    topicSnapshots.set(fetchImpl, entry);
  }
  const age = entry.snapshot ? Date.now() - entry.snapshot.at : Infinity;
  if (!force && age < TOPIC_FRESH_MS) return entry.snapshot.result;

  const requestSlot = force ? "forced" : "pending";
  if (!entry[requestSlot]) {
    const sequence = ++entry.sequence;
    entry[requestSlot] = readPublicTopic(url, "chigua", fetchImpl).then(result => {
      if (sequence > entry.published &&
          (result.code === 200 || [401, 403, 404, 429].includes(result.code))) {
        entry.published = sequence;
        entry.snapshot = result.code === 200 ? { result, at: Date.now() } : null;
      }
      return result;
    }).finally(() => { entry[requestSlot] = null; });
  }
  if (!force && age < TOPIC_STALE_MS) {
    void entry.pending.catch(() => {});
    const result = entry.snapshot.result;
    return { ...result, payload: { ...result.payload, data: { ...result.payload.data, snapshotStale: true } } };
  }
  return await entry[requestSlot];
}

const handleTrendsTopicProxy = async ({req,res,pathValue,fetchImpl=fetch,env=process.env}) => {
  if(!pathValue.startsWith("trends-topic/"))return false;
  const fail=(status,message)=>{
    res.setHeader("cache-control","no-store");res.status(status).json({code:status,message});return true;
  };
  if(!["GET","HEAD"].includes(req.method)){
    res.setHeader("allow","GET, HEAD");return fail(405,"Method not allowed");
  }
  const topic=pathValue.slice("trends-topic/".length);
  if(!["worlds-2026","chigua"].includes(topic))return fail(400,"Invalid topic path");
  const query=new URLSearchParams();
  let force=false;
  for(const [key,raw] of Object.entries(req.query||{})){
    if(key==="path")continue;
    if(typeof raw!=="string" || !["limit","max_rank","min_sources","_"].includes(key))
      return fail(400,"Invalid topic query");
    if(key==="_"){
      if(!/^\d{13,16}$/.test(raw))return fail(400,"Invalid topic refresh");
      force=true;
    }else{
      const max=key==="limit"?160:key==="max_rank"?100:10;
      if(!/^\d{1,3}$/.test(raw) || Number(raw)<1 || Number(raw)>max)
        return fail(400,"Invalid topic limit");
    }
    query.set(key,raw);
  }
  const endpoint=getCatalogEndpoint("public",env);
  if(!endpoint)return fail(503,"Public topic is not configured");
  try{
    const url=new URL(endpoint);
    if(url.protocol!=="https:" || url.username || url.password || url.search || url.hash ||
       !url.pathname.endsWith("/public/v1/catalog") ||
       /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+\.\d+)$/.test(url.hostname))
      return fail(503,"Public topic is not configured");
    url.pathname=url.pathname.replace(/\/catalog$/,"/topics/"+topic);
    url.search=query.toString();
    const isDefaultChigua = topic === "chigua" && query.get("limit") === "160" &&
      query.get("max_rank") === "80" && query.get("min_sources") === "1";
    const result = isDefaultChigua
      ? await readChiguaSnapshot(url, fetchImpl, force)
      : await readPublicTopic(url, topic, fetchImpl);
    if (result.code !== 200) return fail(result.code, result.message);
    const { payload } = result;
    const cache=force || payload.data.snapshotStale ? "no-store" : "public, max-age=10, stale-while-revalidate=30";
    res.setHeader("cache-control",cache);
    res.setHeader("vercel-cdn-cache-control",cache);
    if(req.method==="HEAD"){res.status(200).end();return true;}
    res.status(200).json(payload);return true;
  }catch{return fail(502,"Public topic unavailable");}
};

module.exports = {handleTrendsCatalogProxy,handleTrendsRankingProxy,handleTrendsEventProxy,handleTrendsTopicArchiveProxy,handleTrendsTopicProxy,getCatalogEndpoint,CATALOG_PROVIDER_TIMEOUT_MS};

