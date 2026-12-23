import {SOURCES,corroborateDraw} from '../src/utils/worlds2026DrawBulletin.js';

let lastGood=null,inFlight=null;
const FRESH=15*60_000,STALE=2*3600_000;
const MAX_BYTES={gamebeacon:500_000,yahoo:1_250_000,official:500_000};
const fail=(res,status,message)=>{
  res.setHeader('cache-control','no-store');
  res.status(status).json({code:status,message});
  return true;
};
async function readBoundedSource(key,fetchImpl){
  const max=MAX_BYTES[key];
  const response=await fetchImpl(SOURCES[key],{
    headers:{Accept:'text/html'},redirect:'error',signal:AbortSignal.timeout(11_000)
  });
  if(response.status!==200||!/html/i.test(response.headers?.get?.('content-type')||'text/html'))
    throw Error('draw_source_unavailable');
  const length=Number(response.headers?.get?.('content-length')||0);
  if(length>max)throw Error('draw_html_too_large');
  const html=await response.text();
  if(Buffer.byteLength(html)>max)throw Error('draw_html_too_large');
  return html;
}
export async function handleWorldsSwissDraw({req,res,pathValue,fetchImpl=fetch,now=Date.now()}){
  if(pathValue!=='worlds-swiss-draw-2026')return false;
  if(!['GET','HEAD'].includes(req.method)){
    res.setHeader('allow','GET, HEAD');
    return fail(res,405,'Method not allowed');
  }
  if(Object.keys(req.query||{}).some(key=>key!=='path'))
    return fail(res,400,'Unsupported query');
  let item=lastGood?.item,stale=false;
  if(!lastGood||now-lastGood.at>=FRESH){
    if(!inFlight)inFlight=(async()=>{
      const [gamebeacon,yahoo,official]=await Promise.all(
        ['gamebeacon','yahoo','official'].map(key=>readBoundedSource(key,fetchImpl)));
      const result=corroborateDraw(gamebeacon,yahoo,official);
      lastGood={at:now,item:{...result,observedAt:new Date(now).toISOString()}};
      return lastGood.item;
    })().finally(()=>{inFlight=null});
    try{item=await inFlight}
    catch{
      if(!lastGood||now-lastGood.at>STALE)
        return fail(res,502,'Official draw evidence unavailable');
      item=lastGood.item;stale=true;
    }
  }
  res.setHeader('cache-control',stale?'no-store':'public, max-age=300, stale-while-revalidate=900');
  res.status(200).json({code:200,data:{...item,stale}});
  return true;
}
