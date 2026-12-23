// Recover one transient first-party Event Hub supplement failure on mobile.
// Do not retry permission/rate-limit failures or obsolete route/locale work.
export function isTransientEventReadFailure(error) {
  if(error instanceof TypeError || error?.name === 'AbortError' || error?.name === 'TimeoutError')return true;
  const code=String(error?.code || error?.message || '');
  return /^event_hub_http_50[234]$/.test(code);
}
export async function readEventSupplement(read,{isCurrent=()=>true}={}) {
  try{return await read();}
  catch(error){
    if(!isCurrent() || !isTransientEventReadFailure(error))throw error;
    return read();
  }
}
