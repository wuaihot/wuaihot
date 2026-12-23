// Separate LiveBench 2.0 scoring. Never combine with 1.0, AA, or Arena.
import {readAiInput,cachedAiInput} from './_ai-intake.js';
import {parseAiCsv} from '../src/utils/aiModels.js';
const SITE='https://livebench.ai/';
const CATS={'Long Agentic':'long_agentic',Reasoning:'reasoning',Coding:'coding',
  Browser:'browser','Data Analysis':'data_analysis',Research:'research',Design:'design'};
const KEYS=Object.keys(CATS);
// LiveBench's 2026-10-25 official categories.json added explicit overall
// weights. Pin the witnessed contract rather than silently ignore unknown
// weights or re-use legacy arithmetic scores.
const WEIGHTED_RELEASE='20261025';
const WEIGHTS=Object.freeze({'Long Agentic':2,Coding:1.5,Design:1.5});
export const LIVEBENCH2_PLAIN_METHOD='mean of reported suite scores; missing suites excluded';
export const LIVEBENCH2_WEIGHTED_METHOD='official weighted mean of reported suite scores; missing suites excluded';
function fail(s){throw Error(s)}
export function officialLiveBench2Release(html,bundle,now=Date.now()){
  if(typeof html!=='string'||html.length>30000||!Number.isFinite(now))fail('livebench2-home-invalid');
  const tags=[...html.matchAll(/<script\b[^>]*src=["'](\.\/static\/js\/main\.[a-f0-9]{8}\.js)["']/g)];
  if(tags.length!==1||typeof bundle!=='string'||bundle.length<10000||bundle.length>800000||
     !bundle.includes('./data/')||!bundle.includes('Two releases share a date on the timeline'))
    fail('livebench2-release-unverified');
  const hits=[...bundle.matchAll(/(?:^|[,;])[$A-Za-z_][$A-Za-z0-9_]*=\[((?:"20\d{6}"(?:,"20\d{6}")*))\]/g)];
  if(hits.length!==1)fail('livebench2-release-unverified');
  const dates=JSON.parse('['+hits[0][1]+']');
  if(!dates.length||dates.length>20||new Set(dates).size!==dates.length||
     dates.some((v,i)=>i>0&&v<=dates[i-1]))fail('livebench2-release-invalid');
  const id=dates.at(-1),version=id.slice(0,4)+'-'+id.slice(4,6)+'-'+id.slice(6,8);
  const time=Date.parse(version+'T00:00:00Z');
  if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==version||
     time>now)fail('livebench2-release-invalid');
  return {id,version,scriptSrc:tags[0][1]};
}
export function officialLiveBench2Rows(csv,categories,release){
  if(!/^20\d{6}$/.test(String(release))||typeof csv!=='string'||csv.length>160000||
      !categories||typeof categories!=='object'||Array.isArray(categories))
    fail('livebench2-data-contract-invalid');
  const weighted=release>=WEIGHTED_RELEASE;
  const { _overall_weights:actualWeights,...suites }=categories;
  if(Object.keys(suites).length!==KEYS.length||
     (weighted && (!actualWeights||typeof actualWeights!=='object'||
       Array.isArray(actualWeights)||Object.keys(actualWeights).length!==3||
       Object.keys(actualWeights).some(k=>!Object.hasOwn(WEIGHTS,k)||actualWeights[k]!==WEIGHTS[k])))||
     (!weighted && actualWeights!==undefined))
    fail('livebench2-overall-weights-unverified');
  for(const key of KEYS)if(!Array.isArray(categories[key])||categories[key].length!==1||
      categories[key][0]!==CATS[key])fail('livebench2-category-contract-invalid');
  const header=csv.split(/\r?\n/,1)[0].replace(/^\uFEFF/,'').split(',');
  if(header.length!==8||header[0]!=='model'||KEYS.some(k=>!header.includes(CATS[k])))
    fail('livebench2-column-contract-invalid');
  const rows=parseAiCsv(csv),seen=new Set();
  if(rows.length<12||rows.length>130)fail('livebench2-row-count-invalid');
  const items=rows.map(row=>{
    const model=String(row.model||'').trim();
    if(model.length<2||model.length>150||/[\u0000-\u001f\u007f]/.test(model)||
      seen.has(model.toLowerCase()))fail('livebench2-model-identity-invalid');
    seen.add(model.toLowerCase());
    const suiteScores={};let sum=0,n=0,totalWeight=0;
    for(const key of KEYS){
      const v=row[CATS[key]];
      if(v===undefined)fail('livebench2-suite-missing');
      if(v===''){suiteScores[key]=null;continue}
      const score=Number(v);
      if(!Number.isFinite(score)||score<0||score>100)fail('livebench2-score-invalid');
      const weight=weighted?(WEIGHTS[key]||1):1;
      suiteScores[key]=score;sum+=score*weight;totalWeight+=weight;n++;
    }
    if(!n)fail('livebench2-unscored-row');
    return {model,overall:Math.round(sum/totalWeight*100)/100,suitesScored:n,suiteScores};
  }).sort((a,b)=>b.overall-a.overall||a.model.localeCompare(b.model));
  return items.map((item,i)=>({...item,rank:i+1}));
}
export async function loadOfficialLiveBench2(fetchImpl=fetch,{force=false}={}){
  return cachedAiInput('livebench2:official-site-r1',async()=>{
    const html=await readAiInput(SITE,fetchImpl);
    const tags=[...html.matchAll(/<script\b[^>]*src=["'](\.\/static\/js\/main\.[a-f0-9]{8}\.js)["']/g)];
    if(tags.length!==1)fail('livebench2-home-invalid');
    const bundle=await readAiInput(new URL(tags[0][1],SITE).href,fetchImpl);
    const {id,version}=officialLiveBench2Release(html,bundle);
    const dataUrl=SITE+'data/'+id+'/table.csv';
    const [csv,categories]=await Promise.all([
      readAiInput(dataUrl,fetchImpl),
      readAiInput(SITE+'data/'+id+'/categories.json',fetchImpl,true)
    ]);
    return {schema:'wuaihot-livebench2-standalone-v1',version,releaseId:id,
      generation:'LiveBench 2.0',sourceUrl:SITE,dataUrl,
      method:id>=WEIGHTED_RELEASE?LIVEBENCH2_WEIGHTED_METHOD:LIVEBENCH2_PLAIN_METHOD,
      overallWeights:id>=WEIGHTED_RELEASE?{...WEIGHTS}:null,
      comparableToLegacy:false,
      checkedAt:new Date().toISOString(),items:officialLiveBench2Rows(csv,categories,id)};
  },fetchImpl,force?0:20*60*1000);
}
export async function handleAiLiveBench2({req,res,pathValue,fetchImpl=fetch}){
  if(pathValue!=='livebench2')return false;
  const reject=(code,message)=>{
    res.setHeader('cache-control','no-store');res.status(code).json({code,message});return true;
  };
  if(!['GET','HEAD'].includes(req.method)){
    res.setHeader('allow','GET, HEAD');return reject(405,'Method not allowed');
  }
  const query=req.query||{};
  if(Object.keys(query).some(k=>!['path','cache'].includes(k))||
     query.cache!==undefined&&!['true','false'].includes(String(query.cache)))
    return reject(400,'Unsupported query');
  const force=String(query.cache)==='false';
  try{
    const result=await loadOfficialLiveBench2(fetchImpl,{force});
    res.setHeader('cache-control',force?'no-store':'public, max-age=60, stale-while-revalidate=120');
    res.status(200).json({code:200,title:'LiveBench 2.0 · 独立能力基准',
      ...result,total:result.items.length,sourceStatus:'official-verified'});
  }catch{return reject(503,'LiveBench 2.0 official data temporarily unverifiable')}
  return true;
}
