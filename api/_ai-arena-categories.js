// Fixed Arena Hugging Face source for non-WebDev, non-Text official leaderboards.
// All categories use their own config; Agent IPS signed net-improvement is NOT a success rate or Arena rating.
const DATASET='https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset';
const OPTIONS=Object.freeze({
  agent:['agent','Agent'],vision:['vision','Vision'],
  document:['document','Document'],search:['search','Search'],
  'text-to-image':['text_to_image','Text-to-Image'],
  'image-edit':['image_edit','Image Edit'],
  'text-to-video':['text_to_video','Text-to-Video'],
  'image-to-video':['image_to_video','Image-to-Video'],
  'video-edit':['video_edit','Video Edit']
});
const cache=new WeakMap(),TTL=300000,MAX_SIZE=600000;
export const officialArenaCategoryTypes=Object.keys(OPTIONS);
export function validateOfficialArenaCategory(payload,type,now=Date.now()){
 const option=OPTIONS[type];if(!option)throw Error('arena_category_unsupported');
 const agent=type==='agent';
 const fields=['model_name','rank','category','leaderboard_publish_date',
  ...(agent?['score','score_ci_lower','score_ci_upper','observation_count','session_count']:
     ['rating','rating_lower','rating_upper','vote_count'])];
 const total=payload?.num_rows_total;
 if(payload?.partial===true||!Number.isSafeInteger(total)||total<4||total>30000||
   !Array.isArray(payload.features)||!fields.every(n=>payload.features.some(f=>f?.name===n))||
   !Array.isArray(payload.rows)||payload.rows.length!==Math.min(100,total))
   throw Error('arena_category_schema_unverified');
 let version='',previousRank=0,sawOtherCategory=false;
 const data=payload.rows.flatMap((entry,i)=>{
  const r=entry?.row;
  if(entry?.row_idx!==i||!r||typeof r.category!=='string')
    throw Error('arena_category_row_unverified');
  // Official latest subsets concatenate Overall + distinct task categories.
  // Source totals therefore cannot be presented as the Overall model count.
  if(r.category!=='overall'){sawOtherCategory=true;return [];}
  if(sawOtherCategory)throw Error('arena_category_order_unverified');
  const date=String(r?.leaderboard_publish_date||''),at=Date.parse(date+'T00:00:00Z');
  const rating=agent?r?.score:r?.rating;
  const lo=agent?r?.score_ci_lower:r?.rating_lower;
  const hi=agent?r?.score_ci_upper:r?.rating_upper;
  const votes=agent?r?.session_count:r?.vote_count;
  if(typeof r.model_name!=='string'||r.model_name.trim().length<2||r.model_name.length>220||
     !Number.isSafeInteger(r.rank)||r.rank<1||r.rank<previousRank||
     !Number.isFinite(rating)||(agent?rating<-1||rating>1:rating<0||rating>5000)||
     !Number.isFinite(lo)||!Number.isFinite(hi)||lo>rating||hi<rating||
     !Number.isSafeInteger(votes)||votes<1||
     !/^20\d{2}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(at)||
     new Date(at).toISOString().slice(0,10)!==date||at>now||now-at>90*86400000||
     version&&version!==date)throw Error('arena_category_row_unverified');
  previousRank=r.rank;version=date;
  const score=agent?+(rating*100).toFixed(2):+rating.toFixed(1);
  const title=r.model_name;
  return [{id:'arena-official:'+type+':'+r.rank+':'+title,title,originalTitle:title,
    noAutoTranslate:true,rank:r.rank,url:'https://arena.ai/leaderboard/'+(agent?'agent':type),
    publishedAt:date+'T00:00:00Z',
    desc:(agent?'Agent 净改善 ':'Arena Score ')+score+(agent?'%':'')+
      ' · '+votes+(agent?' 场会话':' 次投票')+' · 官方榜单 '+date,
    displayMetric:{kind:'score',label:agent?'净改善 (%)':'Arena Score',value:score},
    extra:{ranking:{source:'official-arena-cc-by-4.0',category:option[0],
      release:date,scoreType:agent?'ips-net-improvement':'rating',
      sourceUrl:DATASET,observations:agent?r.observation_count:undefined,
      sessions:agent?votes:undefined,votes:agent?undefined:votes,
      lower:lo,upper:hi}}}];
 });
 if(data.length<4||data[0].rank!==1)throw Error('arena_category_first_rank_invalid');
 return {type,label:option[1],version,total,
  coverage:total>100?'official-first-100-rows':'complete',
  categoryRows:data.length,data};
}
export async function loadOfficialArenaCategory(type,fetchImpl=fetch,{force=false}={}){
 const option=OPTIONS[type];if(!option)throw Error('arena_category_unsupported');
 let local=cache.get(fetchImpl);if(!local){local=new Map();cache.set(fetchImpl,local)}
 const prior=local.get(type),at=Date.now();
 if(!force&&prior&&at-prior.at<TTL)return prior.promise;
 const promise=(async()=>{
  const u='https://datasets-server.huggingface.co/rows?dataset=lmarena-ai%2Fleaderboard-dataset&config='+
    option[0]+'&split=latest&offset=0&length=100';
  const r=await fetchImpl(u,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(8000)});
  if(!r.ok||Number(r.headers?.get?.('content-length'))>MAX_SIZE)throw Error('arena_category_transport_unavailable');
  const text=await r.text();
  if(Buffer.byteLength(text)>MAX_SIZE)throw Error('arena_category_payload_too_large');
  return {...validateOfficialArenaCategory(JSON.parse(text),type),checkedAt:new Date().toISOString()};
 })();
 local.set(type,{at,promise});
 promise.catch(()=>{if(local.get(type)?.promise===promise)local.delete(type)});
 return promise;
}
export async function handleArenaOfficialCategory({req,res,pathValue,fetchImpl=fetch}){
 if(pathValue!=='arena-ai'||!Object.hasOwn(OPTIONS,String(req.query?.type||'')))return false;
 const type=String(req.query.type);
 const fail=(n,message)=>{res.setHeader('cache-control','no-store');res.status(n).json({code:n,message});return true};
 if(!['GET','HEAD'].includes(req.method)){res.setHeader('allow','GET, HEAD');return fail(405,'Method not allowed')}
 if(Object.keys(req.query||{}).some(k=>!['path','type','cache','locale'].includes(k)))return fail(400,'Unsupported query');
 try{
  const data=await loadOfficialArenaCategory(type,fetchImpl,{force:req.query.cache==='false'});
  res.setHeader('cache-control',req.query.cache==='false'?'no-store':'public,max-age=120,stale-while-revalidate=300');
  res.status(200).json({code:200,name:'arena-ai',title:'Arena · '+data.label,
   type:data.label,selectedType:type,link:'https://arena.ai/leaderboard/'+type,sourceUrl:DATASET,
   attribution:'Arena leaderboard dataset · CC BY 4.0',
   description:'Arena 官方独立 '+data.label+' 分类；依据官方发布日期显示，Agent IPS 净改善（可能为负）不与其他类 Arena Rating 混算。',
   updateTime:data.version+'T00:00:00Z',checkedAt:data.checkedAt,
   sourceRelease:data.version,sourceRows:data.total,coverage:data.coverage,
   categoryRows:data.categoryRows,total:data.data.length,data:data.data,
   params:{type:{name:'类别',type:Object.fromEntries(Object.entries(OPTIONS).map(([k,v])=>[k,v[1]]))}}});
  return true;
 }catch{return fail(503,'Official Arena category temporarily unverifiable');}
}
