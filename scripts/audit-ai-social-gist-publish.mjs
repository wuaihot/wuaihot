import assert from 'node:assert/strict';
import {publishAiSocialGist} from './lib/ai-social-publish.mjs';
import {readFileSync} from 'node:fs';

const gistId='a17ad727368e33ce9ed7c025e34186d2';
const updatePath='/safe/tmp/ai-social.json.publish';
let attempts=[],cleanup=[],delays=[],events=[];
const success=()=>null;
const temporary=(stderr,code)=>Object.assign(new Error('gh_error'),{stderr:Buffer.from(stderr),code});
const options=(exec)=>({
  gistId,updatePath,exec,remove:async(path)=>cleanup.push(path),
  delay:async(ms)=>delays.push(ms),logger:(event,details)=>events.push({event,details})
});
const result=await publishAiSocialGist(options((cmd,args,opts)=>{
  attempts.push({cmd,args,opts});
  if(attempts.length===1)throw temporary('Patch "https://api.github.com/gists/abc": net/http: TLS handshake timeout');
  return success();
}));
assert.deepEqual(result,{published:true,attempt:2});
assert.equal(attempts.length,2);
assert.equal(attempts[0].cmd,'gh');
assert.deepEqual(attempts[0].args,['api','--method','PATCH','/gists/'+gistId,'--input',updatePath,'--silent']);
assert.equal(attempts[0].opts.timeout,15000);
assert.deepEqual(delays,[1200]);
assert.deepEqual(cleanup,[updatePath]);
assert.equal(events[0].details.retryable,true);
assert.equal(events[1].event,'AI_SOCIAL_GIST_PUBLISH_RECOVERED');

attempts=[];cleanup=[];events=[];
await assert.rejects(publishAiSocialGist(options(()=>{
  attempts.push(1);
  throw temporary('HTTP 401 Unauthorized',1);
})),/ai_social_gist_publish_failed/);
assert.equal(attempts.length,1,'auth and authorization failures MUST NOT retry');
assert.deepEqual(cleanup,[updatePath]);
assert.equal(events[0].details.retryable,false);

attempts=[];cleanup=[];delays=[];events=[];
await assert.rejects(publishAiSocialGist(options(()=>{
  attempts.push(1);
  throw temporary('Patch TLS handshake timeout');
})),/ai_social_gist_publish_failed/);
assert.equal(attempts.length,3,'bounded transient Gist retries');
assert.deepEqual(delays,[1200,3000]);
assert.deepEqual(cleanup,[updatePath]);
assert.ok(events.every(e=>!JSON.stringify(e).includes('https://api.github.com/')),
  'safe logs must not dump raw output, access credentials or local paths');

await assert.rejects(publishAiSocialGist({...options(success),gistId:'../../evil'}),/invalid_gist_id/);
await assert.rejects(publishAiSocialGist({...options(success),updatePath:'/unsafe/path.json'}),/invalid_publish_path/);

const collector=readFileSync('scripts/collect-ai-social.mjs','utf8');
assert.ok(collector.includes('await publishAiSocialGist({gistId,updatePath'));
assert.ok(!collector.includes("execFileSync('gh',"));
assert.ok(collector.includes('await save(statePath,state)'),'independent durable state saved before publish');
assert.ok(collector.includes('await save(outputPath,payload)'),'latest local snapshot retained if Gist publication fails');

console.log('AI_SOCIAL_GIST_PUBLISH_OK: transient retry, bounded attempts, no auth retry, idempotent exact PATCH, cleanup, safe logs');
