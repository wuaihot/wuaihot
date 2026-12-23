import { readAiInput, cachedAiInput, readAiProvider, aiRankingQueryError } from './_ai-intake.js';
import { parseAiCsv, scoreLiveBench, scoreLiveBench2, buildModelConsensus } from '../src/utils/aiModels.js';
import {loadOfficialLiveBench2} from './_ai-livebench2.js';
import { AI_MODEL_OPTIONS } from '../src/config/ai-intake.js';
import {parseModelBoardView,summarizeModelBoards,modelBoardPage} from '../src/utils/aiModelBoardPaging.js';
// The retired LiveBench/new-livebench path is no longer publicly accessible.
// Read results only from the benchmark's official LiveBench organization.
// Fail closed if the published default release and explicit latest claim drift.
const RAW='https://raw.githubusercontent.com/LiveBench/livebench.github.io/main/';
export function officialLiveBenchRelease(app,now=Date.now()){
  if(typeof app!=='string'||app.length>200000||!Number.isFinite(now))throw Error('invalid_release');
  const selected=[...app.matchAll(/const\s*\[\s*selectedDate\s*,\s*setSelectedDate\s*\]\s*=\s*useState\(\s*['"](20\d{2}-\d{2}-\d{2})['"]\s*\)/g)].map(x=>x[1]);
  const announced=[...app.matchAll(/most recent version is\s*<strong>\s*LiveBench-(20\d{2}-\d{2}-\d{2})\s*<\/strong>/gi)].map(x=>x[1]);
  if(selected.length!==1||announced.length!==1||selected[0]!==announced[0])throw Error('invalid_release');
  const version=selected[0],date=new Date(version+'T00:00:00Z');
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==version||date.getTime()>now)
    throw Error('invalid_release');
  return version;
}
export async function loadLiveBench(fetchImpl=fetch,{force=false}={}) {
  return cachedAiInput('livebench:official-site-v1',async()=>{
    const app=await readAiInput(RAW+'src/App.js',fetchImpl);
    const version=officialLiveBenchRelease(app),name=version.replace(/-/g,'_');
    const [csv,categories]=await Promise.all([
      readAiInput(RAW+'public/table_'+name+'.csv',fetchImpl),
      readAiInput(RAW+'public/categories_'+name+'.json',fetchImpl,true),
    ]);
    const rows=parseAiCsv(csv);
    if(!rows.length||!categories||typeof categories!=='object'||Array.isArray(categories)||
       !Object.values(categories).every(cols=>Array.isArray(cols)&&cols.length))
      throw Error('livebench_official_results_invalid');
    return {rows,categories,version,checkedAt:new Date().toISOString(),
      dataUrl:RAW+'public/table_'+name+'.csv'};
  },fetchImpl,force?0:1800000);
}

// Official Arena preference scores (not LiveBench capability scores).
// The independent five-minute Trends producer is neither this data source nor
// an admission shortcut: read the Arena organization's publicly licensed,
// ungated Hugging Face default style-controlled text leaderboard (since 2025-05-16).
const ARENA_DATA_URL='https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset';
const ARENA_LATEST_URL='https://datasets-server.huggingface.co/rows?dataset=lmarena-ai%2Fleaderboard-dataset&config=text_style_control&split=latest&offset=0&length=100';
// Both requests target the same authoritative text_style_control/latest split and release.
// Reduced top-page is a bounded transport fallback, never a different board.
const ARENA_FALLBACK_URL=ARENA_LATEST_URL.replace('length=100','length=50');
const ARENA_STALE_LIMIT=14*86400000;
// Bound retries to transport failures only. Parsing, official schema, rank,
// provenance and release checks must never be retried or weakened.
export function isArenaTransportUnavailable(error) {
  return error?.message==='input_unavailable' ||
    error?.name==='TimeoutError' || error?.name==='AbortError' ||
    (error?.name==='TypeError' && /fetch|network/i.test(String(error?.message||'')));
}
export function officialArenaRows(payload,now=Date.now()){
  if(!Number.isFinite(now)||!payload||payload.partial===true||
    !Array.isArray(payload.features)||
    !['model_name','rating','rating_lower','rating_upper','vote_count','rank','category','leaderboard_publish_date']
      .every(name=>payload.features.some(col=>col?.name===name))||
    !Array.isArray(payload.rows)||payload.rows.length<12||payload.rows.length>100||
    !Number.isSafeInteger(payload.num_rows_total)||payload.num_rows_total<payload.rows.length)
    throw Error('arena_official_schema_invalid');
  const items=[],seen=new Set();
  let previousRank=0,version='';
  for(const [index,entry] of payload.rows.entries()){
    const row=entry?.row,model=String(row?.model_name||'').trim();
    const day=String(row?.leaderboard_publish_date||'');
    const date=/^20\d{2}-\d{2}-\d{2}$/.test(day)?Date.parse(day+'T00:00:00Z'):NaN;
    if(!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==day||
      date>now||now-date>ARENA_STALE_LIMIT||version&&version!==day)
      throw Error('arena_official_release_unverified');
    version=day;
    const rank=row?.rank,rating=row?.rating,votes=row?.vote_count;
    if(entry.row_idx!==index||row?.category!=='overall'||model.length<2||model.length>180||
      /[\u0000-\u001f\u007f]/.test(model)||seen.has(model.toLowerCase())||
      !Number.isSafeInteger(rank)||rank<1||rank>100000||rank<previousRank||
      !Number.isFinite(rating)||rating<0||rating>5000||
      !Number.isSafeInteger(votes)||votes<=0||
      !Number.isFinite(row.rating_lower)||!Number.isFinite(row.rating_upper)||
      row.rating_lower>rating||row.rating_upper<rating)
      throw Error('arena_official_rank_invalid');
    previousRank=rank;seen.add(model.toLowerCase());
    items.push({model,rank,score:null,arenaRating:rating,arenaVotes:votes,url:'https://arena.ai/leaderboard/text',
      description:'Arena 用户偏好（Style Control）评分 '+rating.toFixed(1)+' · '+votes+' 次投票 · 榜单日期 '+version});
  }
  if(items[0].rank!==1)throw Error('arena_official_rank_invalid');
  return {items,version};
}
export async function loadArenaPreference(fetchImpl=fetch,{force=false}={}){
  return cachedAiInput('arena:official-hf-text-style-control-latest-v1',async()=>{
    let payload,sourceRowLimit=100;
    try {
      payload=await readAiInput(ARENA_LATEST_URL,fetchImpl,true);
    } catch(error) {
      // Only bounded HTTP input unavailability may use the same source with
      // a smaller page. Invalid schema, rankings and dates still fail closed.
      if(!isArenaTransportUnavailable(error))throw error;
      try {
        payload=await readAiInput(ARENA_FALLBACK_URL,fetchImpl,true);
        sourceRowLimit=50;
      } catch(fallbackError) {
        // A cold Function may encounter two transient transport failures
        // while a warm Function has an official source cache. Give the exact
        // original official page ONE final chance; never change the dataset,
        // parse unverified rows, or enter an unbounded retry loop.
        if(!isArenaTransportUnavailable(fallbackError))throw fallbackError;
        await new Promise(resolve=>setTimeout(resolve,350));
        payload=await readAiInput(ARENA_LATEST_URL,fetchImpl,true);
        sourceRowLimit=100;
      }
    }
    const verified=officialArenaRows(payload);
    return {...verified,checkedAt:new Date().toISOString(),
      dataUrl:ARENA_DATA_URL,sourceConfiguration:'text_style_control',
      scoringMethod:'Arena Bradley-Terry user preference (Style Control)',sourceRowLimit,
      reducedOfficialPage:sourceRowLimit!==100};
  },fetchImpl,force?0:1800000);
}

function rankRows(payload) {
  if(payload.code!==200 || !Array.isArray(payload.data) || !payload.data.length)throw Error('invalid_ranking');
  return payload.data.slice(0,500).map((item,i)=>({model:String(item.originalTitle||item.title||''),rank:i+1,url:item.url,description:item.desc||'',score:null})).filter(i=>i.model);
}
export async function loadAiModelBoards(fetchImpl=fetch,env=process.env,{force=false}={}) {
  const base=String(env.INTERNAL_API_BASE_URL || env.INTERNAL_API_FALLBACK_BASE_URL || '').replace(/\/+$/,'');
  const getAa=()=>cachedAiInput('model:'+base+':aa',async()=>({payload:await readAiProvider('artificialanalysis?type=models'+(force?'&cache=false':''),fetchImpl,env),checkedAt:new Date().toISOString()}),fetchImpl,force?0:300000);
  const results=await Promise.allSettled([loadOfficialLiveBench2(fetchImpl,{force}),getAa(),loadArenaPreference(fetchImpl,{force})]);
  const lb=results[0].status==='fulfilled'?results[0].value:null;
  const boards=['livebench','coding','reasoning','analysis'].map(key=>({key,label:AI_MODEL_OPTIONS.find(o=>o.value===key).label,role:'capability',status:lb?'ok':'failed',generation:'LiveBench 2.0',version:lb?.version||'',releaseId:lb?.releaseId||'',sourceUpdatedAt:lb?.version||'',checkedAt:lb?.checkedAt||'',url:'https://livebench.ai/',dataUrl:lb?.dataUrl||'',scoringMethod:lb?.method||null,overallWeights:lb?.overallWeights??null,items:lb?scoreLiveBench2(lb.items,key):[]}));
  for(const [index,key,label,url,role] of [[1,'aa','Artificial Analysis','https://artificialanalysis.ai/leaderboards/models','capability'],[2,'arena','Arena 用户偏好','https://arena.ai/leaderboard/text','preference']]) {
    const result=results[index];let items=[];
    try{if(result.status==='fulfilled')items=key==='arena'?result.value.items:rankRows(result.value.payload);}catch{}
    const data=result.status==='fulfilled'?result.value:null;
    boards.push({key,label,url,role,status:items.length?'ok':'failed',
      version:key==='arena'?data?.version||'':'',
      checkedAt:items.length?data?.checkedAt||'':'',
      sourceUpdatedAt:key==='arena'?data?.version||'':data?.payload?.updateTime||'',
      dataUrl:key==='arena'?data?.dataUrl||'':'',
      ...(key==='arena'?{sourceConfiguration:data?.sourceConfiguration||null,
        scoringMethod:data?.scoringMethod||null,sourceRowLimit:data?.sourceRowLimit||null,
        reducedOfficialPage:data?.reducedOfficialPage===true}:{}),items});
  }
  const consensus=buildModelConsensus(boards.filter(b=>['livebench','aa'].includes(b.key)));
  return {code:200,boards,consensus,methodVersion:3,composition:{owner:'wuaihot',unit:'model-version',configuration:'best-ranked-per-source',missing:'excluded',sources:['livebench','aa'],benchmarkGeneration:'LiveBench 2.0',comparableToLegacy:false,rankingMethod:'shared-cohort-percentile'},checkedAt:new Date().toISOString()};
}
export async function handleAiModels({req,res,pathValue,fetchImpl=fetch,env=process.env}) {
  if(!['ai-model-board','livebench'].includes(pathValue))return false;
  const fail=(code,message)=>{res.setHeader('cache-control','no-store');res.status(code).json({code,message});return true;};
  if(!['GET','HEAD'].includes(req.method)){res.setHeader('allow','GET, HEAD');return fail(405,'Method not allowed');}
  const queryError=aiRankingQueryError(Object.fromEntries(Object.entries(req.query||{}).filter(([key])=>!['view','offset','limit'].includes(key))));if(queryError)return fail(400,queryError);
  const window=parseModelBoardView(req.query||{});if(window.error)return fail(400,window.error);
  if(pathValue==='livebench'&&window.view!=='full')return fail(400,'Full-detail ranking does not accept board pagination');
  const force=String(req.query.cache)==='false';
  const type=String(req.query.type||(pathValue==='livebench'?'livebench':'consensus'));const historical=pathValue==='livebench'&&type==='legacy';
  if((!historical&&!AI_MODEL_OPTIONS.some(o=>o.value===type)) || pathValue==='livebench' && !['livebench','coding','reasoning','analysis','legacy'].includes(type))return fail(400,'Unknown ranking');
  try {
    // Standalone LiveBench doesn't wait on unrelated providers.
    let payload;
    if(pathValue==='livebench') {
      const lb=historical?await loadLiveBench(fetchImpl,{force}):await loadOfficialLiveBench2(fetchImpl,{force});
      payload={boards:[{key:type,role:'capability',status:'ok',
        label:historical?'LiveBench 1.0 历史归档':'LiveBench 2.0',
        generation:historical?'LiveBench 1.0':'LiveBench 2.0',historical,
        items:historical?scoreLiveBench(lb.rows,lb.categories):scoreLiveBench2(lb.items,type),
        version:lb.version,releaseId:lb.releaseId||'',sourceUpdatedAt:lb.version,
        checkedAt:lb.checkedAt,url:historical?'https://livebench.ai/v1/':'https://livebench.ai/',
        dataUrl:lb.dataUrl||'',scoringMethod:historical?null:lb.method,
        overallWeights:historical?null:lb.overallWeights??null}]};
    }
    else payload=await cachedAiInput('ai-model-computed:'+String(env.INTERNAL_API_BASE_URL||env.INTERNAL_API_FALLBACK_BASE_URL||''),()=>loadAiModelBoards(fetchImpl,env,{force}),fetchImpl,force?0:60000);
    if(payload.boards.every(b=>b.status==='failed'))return fail(503,'Model benchmarks temporarily unavailable');
    if(pathValue==='ai-model-board'&&type==='consensus'&&payload.boards.filter(b=>['livebench','aa'].includes(b.key)&&b.status==='ok').length<2)
      return fail(503,'Independent capability source unready; historical results are not a substitute');
    if(pathValue==='ai-model-board' && window.view!=='full') {
      const projection=window.view==='summary'?summarizeModelBoards(payload):modelBoardPage(payload,{...window,type});
      if(!projection)return fail(400,'Unknown ranking');
      res.setHeader('cache-control',force?'no-store':'public, max-age=60, stale-while-revalidate=120');
      res.status(200).json(projection);
      return true;
    }
    const board=payload.boards.find(b=>b.key===type),items=type==='consensus'?payload.consensus:board?.items||[];
    const data=items.map(row=>({id:'ai-model:'+type+':'+row.model,title:row.model,originalTitle:row.model,noAutoTranslate:true,url:row.url||board?.url||'https://livebench.ai/',rank:row.rank,
      desc:type==='consensus'?'本站位置指数 '+row.score.toFixed(1)+' · '+row.coverage+' 个能力源 · LiveBench 2.0 / AA 最佳配置'+(row.configurationVaries?'不同':'一致')+'，证据见原榜':row.score!==null?(historical?'LiveBench 1.0 历史成绩 · ':'LiveBench 2.0 官方成绩 · ')+row.score.toFixed(2)+' / 100 · 版本 '+(board?.version||'未知'):row.description,
      extra:{aiModel:row,ranking:{type,version:board?.version||'',checkedAt:board?.checkedAt||payload.checkedAt}},displayMetric:row.score!==null?{kind:'score',value:row.score}:undefined}));
    res.setHeader('cache-control',force?'no-store':'public, max-age=60, stale-while-revalidate=120');res.status(200).json({...payload,code:200,name:pathValue,title:pathValue==='livebench'?'LiveBench':'全球 AI 模型榜',type:historical?'LiveBench 1.0 · 历史归档':AI_MODEL_OPTIONS.find(o=>o.value===type).label,selectedType:type,description:'独立测试与跨榜比较，保留配置、覆盖和原始证据。',link:type==='arena'?ARENA_DATA_URL:type==='aa'?'https://artificialanalysis.ai/leaderboards/models':board?.url||'https://livebench.ai/',data,total:data.length,updateTime:board?.version?board.version+'T00:00:00Z':payload.checkedAt,sourceRelease:board?.version||null,sourceCheckedAt:board?.checkedAt||null,
      ...(type==='arena'?{sourceConfiguration:board?.sourceConfiguration||null,
        scoringMethod:board?.scoringMethod||null}:{}),
      comparableToLegacy:false,params:{type:{name:'榜单',type:Object.fromEntries([...AI_MODEL_OPTIONS.filter(o=>pathValue!=='livebench'||['livebench','coding','reasoning','analysis'].includes(o.value)),...(pathValue==='livebench'?[{value:'legacy',label:'LiveBench 1.0 · 历史归档'}]:[])].map(o=>[o.value,o.label]))}}});return true;
  }catch{return fail(503,'Model benchmarks temporarily unavailable');}
}
