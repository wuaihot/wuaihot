import {LPL_WORLDS_2026_SNAPSHOT_URL,normalizeLplWorlds2026Snapshot} from '../src/utils/worldsLplSchedule.js';

let lastSuccess=null,readInFlight=null;
const TTL=60_000,STALE_TTL=10*60_000,MAX_BYTES=200_000;
const fail=(res,code,message)=>{res.setHeader('cache-control','no-store');res.status(code).json({code,message});return true};
export async function handleWorldsLplSchedule({req,res,pathValue,fetchImpl=fetch,now=Date.now()}) {
  if(pathValue!=='worlds-lpl-2026')return false;
  if(!['GET','HEAD'].includes(req.method)){res.setHeader('allow','GET, HEAD');return fail(res,405,'Method not allowed')}
  if(Object.keys(req.query||{}).some(key=>key!=='path'))return fail(res,400,'Unsupported query');
  let snapshot=lastSuccess?.snapshot,stale=false;
  if(!lastSuccess||now-lastSuccess.at>=TTL){
    if(!readInFlight) {
      readInFlight=(async()=>{
        const response=await fetchImpl(LPL_WORLDS_2026_SNAPSHOT_URL,{
          headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(6500)});
        if(!response.ok)throw Error('lpl_http_unavailable');
        const length=Number(response.headers?.get?.('content-length')||0);
        if(length>MAX_BYTES)throw Error('lpl_source_oversized');
        const bytes=await response.text();
        if(Buffer.byteLength(bytes)>MAX_BYTES)throw Error('lpl_source_oversized');
        const normalized=normalizeLplWorlds2026Snapshot(JSON.parse(bytes),new Date(now).toISOString());
        lastSuccess={at:now,snapshot:normalized};
        return normalized;
      })().finally(()=>{readInFlight=null});
    }
    try{snapshot=await readInFlight}
    catch{
      if(!lastSuccess||now-lastSuccess.at>STALE_TTL)return fail(res,502,'LPL schedule unavailable');
      snapshot=lastSuccess.snapshot;stale=true;
    }
  }
  res.setHeader('cache-control',stale?'no-store':'public, max-age=30, stale-while-revalidate=60');
  res.status(200).json({code:200,data:{...snapshot,stale}});
  return true;
}
