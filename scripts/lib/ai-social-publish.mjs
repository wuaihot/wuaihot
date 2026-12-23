import {execFileSync} from 'node:child_process';
import {unlink} from 'node:fs/promises';

// Gist PATCH is idempotent for the same immutable snapshot. Retry only
// transient transport / throttling errors: never retry auth or invalid payloads.
const TRANSIENT_GH_ERROR=/TLS handshake timeout|ETIMEDOUT|ESOCKETTIMEDOUT|ECONNRESET|EAI_AGAIN|EOF|context deadline exceeded|HTTP\s*(?:429|500|502|503|504)\b|(?:status|code)\s*(?:429|500|502|503|504)\b|connection (?:reset|refused)|remote end hung up|network is unreachable/i;
const MAX_ATTEMPTS=3;
const MAX_GIST_BYTES=1_000_000;
const defaultDelay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const stderrMessage=error=>{
  const raw=error?.stderr;
  return Buffer.isBuffer(raw)?raw.toString('utf8').slice(0,2048):
    typeof raw==='string'?raw.slice(0,2048):String(error?.message||'').slice(0,2048);
};

// No external address/user credentials are accepted; only the known Gist API
// path and the previously created bounded, local .publish payload file.
export async function publishAiSocialGist({
  gistId,updatePath,exec=execFileSync,remove=unlink,
  delay=defaultDelay,logger=()=>{}
}) {
  if(!/^[a-f0-9]{20,40}$/i.test(String(gistId||'')))throw Error('invalid_gist_id');
  if(typeof updatePath!=='string'||!updatePath.endsWith('.publish')||updatePath.includes('\0'))
    throw Error('invalid_publish_path');
  let lastError=null;
  try {
    for(let attempt=1;attempt<=MAX_ATTEMPTS;attempt++){
      try {
        exec('gh',['api','--method','PATCH','/gists/'+gistId,'--input',updatePath,'--silent'],{
          timeout:15000,maxBuffer:MAX_GIST_BYTES,stdio:['ignore','ignore','pipe']
        });
        if(attempt>1)logger('AI_SOCIAL_GIST_PUBLISH_RECOVERED',{attempt});
        return {published:true,attempt};
      }catch(error){
        lastError=error;
        const retryable=TRANSIENT_GH_ERROR.test(stderrMessage(error))||
          ['ETIMEDOUT','ECONNRESET','EAI_AGAIN'].includes(String(error?.code||''));
        logger('AI_SOCIAL_GIST_PUBLISH_FAILURE',{
          attempt,retryable,code:typeof error?.status==='number'?error.status:null
        });
        if(!retryable||attempt===MAX_ATTEMPTS)break;
        await delay(attempt===1?1200:3000);
      }
    }
    const e=new Error('ai_social_gist_publish_failed');
    e.cause=lastError;
    throw e;
  }finally{
    await remove(updatePath).catch(()=>{});
  }
}
