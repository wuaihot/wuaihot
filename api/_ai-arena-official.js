// First-party Arena CC-BY-4.0 data, never scrape the challenge-protected Arena website.
import {loadArenaPreference} from './_ai-models.js';
const DATASET='https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset';
const ENDPOINT='https://datasets-server.huggingface.co/rows?dataset=lmarena-ai%2Fleaderboard-dataset&config=webdev&split=latest';
const TYPES=Object.freeze({'code-webdev':['overall','WebDev'],'code-webdev-html':['webdev-html','HTML'],'code-webdev-react':['webdev-react','React'],'code-image-to-webdev':['image_to_webdev','Image-to-WebDev']});
const ALLOWED=new Set(['overall','webdev','webdev-html','webdev-react','image_to_webdev']);
const FIELDS=['model_name','rating','rating_lower','rating_upper','vote_count','rank','category','leaderboard_publish_date'];
const PAGE=100,MAX_PAGES=10,MAX_BYTES=600000,TTL=300000,cached=new WeakMap();
const fail=(res,code,message)=>{res.setHeader('cache-control','no-store');res.status(code).json({code,message});return true};
export function validateArenaWebdevPages(pages,now=Date.now()){
 const total=pages?.[0]?.num_rows_total;
 if(!Number.isSafeInteger(total)||total<12||total>MAX_PAGES*PAGE||
    pages.length!==Math.ceil(total/PAGE))throw Error('arena_total_unverified');
 const groups=Object.fromEntries([...ALLOWED].map(k=>[k,[]]));
 // All source pages, offsets, rows and dataset categories must be authentic
 // before any category can be displayed. A broken global envelope fails all.
 for(let i=0;i<pages.length;i++){
  const p=pages[i];
  if(p.partial===true||p.num_rows_total!==total||!Array.isArray(p.features)||
    !FIELDS.every(k=>p.features.some(f=>f?.name===k))||
    !Array.isArray(p.rows)||p.rows.length!==Math.min(PAGE,total-i*PAGE))
   throw Error('arena_page_unverified');
  for(let j=0;j<p.rows.length;j++){
   const item=p.rows[j],r=item?.row;
   if(item?.row_idx!==i*PAGE+j||!r||typeof r!=='object'||
      Array.isArray(r)||!ALLOWED.has(r.category))
    throw Error('arena_page_unverified');
   groups[r.category].push(r);
  }
 }
 // Each published category has its own release, ranks and validity. One stale
 // or malformed category must never blank a different verified category.
 const categoryReleases={},categoryFailures={};
 for(const [category,rows] of Object.entries(groups)){
  let failure=rows.length<4||rows[0]?.rank!==1?'arena_category_incomplete':null;
  let release=null,previousRank=0;
  const seen=new Set();
  if(!failure)for(const r of rows){
   if(typeof r.model_name!=='string'||r.model_name.trim().length<2||
      r.model_name.length>220||!Number.isSafeInteger(r.rank)||r.rank<1||
      !Number.isFinite(r.rating)||r.rating<0||r.rating>5000||
      !Number.isFinite(r.rating_lower)||!Number.isFinite(r.rating_upper)||
      r.rating_lower>r.rating||r.rating_upper<r.rating||
      !Number.isSafeInteger(r.vote_count)||r.vote_count<1){
    failure='arena_row_unverified';break;
   }
   const date=String(r.leaderboard_publish_date||''),at=Date.parse(date+'T00:00:00Z');
   if(!/^20\d{2}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(at)||
      new Date(at).toISOString().slice(0,10)!==date||at>now||now-at>30*86400000){
    failure='arena_release_unverified';break;
   }
   if(release&&release!==date){failure='arena_category_mixed_releases';break;}
   const key=r.rank+':'+r.model_name.toLowerCase().trim();
   if(seen.has(key)){failure='arena_duplicate_model';break;}
   if(r.rank<previousRank){failure='arena_category_incomplete';break;}
   seen.add(key);previousRank=r.rank;release=date;
  }
  if(failure){
   categoryFailures[category]=failure;
   // No partially validated rows may escape to the consumer or cache.
   groups[category]=[];
   categoryReleases[category]=null;
  }else categoryReleases[category]=release;
 }
 if(Object.keys(categoryFailures).length===ALLOWED.size)
  throw Error('arena_no_verifiable_categories');
 return {version:categoryReleases.overall,categoryReleases,categoryFailures,total,groups};
}
export async function loadArenaWebdevOfficial(fetchImpl=fetch,{force=false,now=Date.now()}={}){
 const prior=cached.get(fetchImpl);
 if(!force&&prior&&Date.now()-prior.at<TTL)return prior.promise;
 const at=Date.now();
 const promise=(async()=>{
  const page=async off=>{
   const r=await fetchImpl(ENDPOINT+'&offset='+off+'&length='+PAGE,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(7500)});
   if(!r.ok||Number(r.headers?.get?.('content-length'))>MAX_BYTES)throw Error('arena_upstream_unavailable');
   const text=await r.text();
   if(Buffer.byteLength(text)>MAX_BYTES)throw Error('arena_upstream_oversize');
   return JSON.parse(text);
  };
  const first=await page(0),total=first.num_rows_total;
  if(!Number.isSafeInteger(total)||total<12||total>MAX_PAGES*PAGE)throw Error('arena_total_unverified');
  const pages=[first,...await Promise.all(Array.from({length:Math.ceil(total/PAGE)-1},(_,i)=>page((i+1)*PAGE)))];
  return {...validateArenaWebdevPages(pages,now),checkedAt:new Date(now).toISOString()};
 })();
 cached.set(fetchImpl,{at,promise});
 promise.catch(()=>{if(cached.get(fetchImpl)?.promise===promise)cached.delete(fetchImpl)});
 return promise;
}
export async function handleAiOfficialArena({req,res,pathValue,fetchImpl=fetch,now=Date.now()}){
 if(pathValue!=='arena-ai')return false;
 const type=String(req.query?.type||'');
 if(!Object.hasOwn(TYPES,type)&&type!=='text')return false;
 if(!['GET','HEAD'].includes(req.method)){res.setHeader('allow','GET, HEAD');return fail(res,405,'Method not allowed')}
 if(Object.keys(req.query||{}).some(k=>!['type','path','cache','locale'].includes(k)))
  return fail(res,400,'Unsupported query');
 try{
  if(type==='text'){
   const result=await loadArenaPreference(fetchImpl,{force:req.query.cache==='false'});
   const link='https://arena.ai/leaderboard/text';
   const data=result.items.map(row=>({id:'arena-official:text:'+row.rank+':'+row.model,
     title:row.model,originalTitle:row.model,noAutoTranslate:true,rank:row.rank,url:link,
     publishedAt:result.version+'T00:00:00Z',desc:row.description,
     displayMetric:{kind:'score',label:'Arena Score',value:+row.arenaRating.toFixed(1)},
     extra:{ranking:{source:'official-arena-cc-by-4.0',category:'text',
       release:result.version,sourceUrl:DATASET,votes:row.arenaVotes}}
   }));
   res.setHeader('cache-control','public,max-age=120,stale-while-revalidate=300');
   res.status(200).json({code:200,name:'arena-ai',title:'Arena · Text',
     type:'Text',selectedType:type,link,sourceUrl:DATASET,
     attribution:'Arena leaderboard dataset · CC BY 4.0',
     description:'Arena Text 官方 Top 100 评分，区别于 WebDev 等独立榜单。',
     updateTime:result.version+'T00:00:00Z',checkedAt:result.checkedAt,
     sourceRelease:result.version,coverage:'top-100',total:data.length,data});
   return true;
  }
  const info=await loadArenaWebdevOfficial(fetchImpl,{force:req.query.cache==='false',now});
  const [category,label]=TYPES[type],rows=info.groups[category];
  if(!rows?.length)return fail(res,503,'Official Arena category unavailable');
  const link='https://arena.ai/leaderboard/code/webdev',release=info.categoryReleases[category];
  const data=rows.map(r=>({id:'arena-official:'+category+':'+r.rank+':'+r.model_name,
   title:r.model_name,originalTitle:r.model_name,noAutoTranslate:true,rank:r.rank,
   url:link,publishedAt:release+'T00:00:00Z',
   desc:'Arena Score '+r.rating.toFixed(1)+' · '+r.vote_count+' 次投票 · '+release,
   displayMetric:{kind:'score',label:'Arena Score',value:+r.rating.toFixed(1)},
   extra:{ranking:{category,release:release,source:'official-arena-cc-by-4.0',
    sourceUrl:DATASET,votes:r.vote_count,scoreLower:r.rating_lower,scoreUpper:r.rating_upper}}}));
  res.setHeader('cache-control',req.query.cache==='false'?'no-store':'public,max-age=120,stale-while-revalidate=300');
  res.status(200).json({code:200,name:'arena-ai',title:'Arena · '+label,
   type:label,selectedType:type,link,sourceUrl:DATASET,
   attribution:'Arena leaderboard dataset · CC BY 4.0',
   description:'Arena 官方 WebDev 数据集；按独立类别排序，不混入 Text/Agent 榜单。',
   updateTime:release+'T00:00:00Z',checkedAt:info.checkedAt,
   sourceRelease:release,sourceRows:info.total,total:data.length,data,
   params:{type:{name:'类别',type:Object.fromEntries(Object.entries(TYPES).map(([k,v])=>[k,v[1]]))}}});
  return true;
 }catch{return fail(res,503,'Official Arena dataset temporarily unverifiable');}
}
