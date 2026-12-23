import assert from 'node:assert/strict';
import fs from 'node:fs';
let active=0,max=0,calls=0,failed=false,failureStatus=502;
const stub=async()=>{
 calls++;active++;max=Math.max(max,active);
 await new Promise(resolve=>setTimeout(resolve,10));active--;
 if(failed)throw new Error('trends_display_http_'+failureStatus);
 return {result:{code:200,updateTime:'2026-10-09T01:00:00Z',data:[{title:'cached'}]}};
};
globalThis.__rankingRefreshStub=stub;
const code=fs.readFileSync('src/utils/rankingCollection.js','utf8').replace(/import \{ getHotListsWithFallback \} from ["']@\/api["'];?/, 'const getHotListsWithFallback = globalThis.__rankingRefreshStub;');
const collection=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
delete globalThis.__rankingRefreshStub;
await Promise.all(Array.from({length:18},(_,i)=>collection.getSharedRanking('source-'+i)));
assert.equal(max,5,'background directory work must reserve one of six slots for navigation');
const before=calls;
await Promise.all([collection.getSharedRanking('same',true),collection.getSharedRanking('same',true),collection.getSharedRanking('same',false)]);
assert.equal(calls-before,1,'fresh and ordinary simultaneous requests must coalesce');
failed=true;
const recovered=await collection.getSharedRanking('same',true);
assert.equal(recovered.result.refreshFallback,true);
assert.equal(recovered.result.updateTime,'2026-10-09T01:00:00Z','fallback cannot pretend it updated');
await assert.rejects(()=>collection.getSharedRanking('never-loaded',true));
await assert.rejects(()=>collection.getSharedRanking('same',true,{type:'another-period'}),'do not reuse other period cache');
failureStatus=403;
await assert.rejects(()=>collection.getSharedRanking('same',true),'revoked admission must not use successful cache');
await assert.rejects(()=>collection.getSharedRanking('same',false),'revocation evicts ordinary cache too');
assert.equal(collection.isRankingAdmissionFailure({response:{status:404}}),true);
assert.equal(collection.isRankingAdmissionFailure(new Error('trends_variant_not_enabled')),true);
assert.equal(collection.getRankingCollectionStats().pending,0);
// A fast scroll may move a card into view *after* its request was queued.
 // On the next free slot the visible card must run before older offscreen work.
const blockers=[],sequence=[];
globalThis.__rankingPriorityStub=source=>{
  sequence.push(source);
  if(source.startsWith('block-'))return new Promise(resolve=>blockers.push(resolve));
  return Promise.resolve({result:{code:200,data:[{title:source}]}});
};
const priorityCode=code.replace('globalThis.__rankingRefreshStub','globalThis.__rankingPriorityStub');
const priorityCollection=await import('data:text/javascript;base64,'+Buffer.from(priorityCode).toString('base64'));
const running=Array.from({length:6},(_,i)=>priorityCollection.getSharedRanking('block-'+i,false,{},{priority:1}));
await new Promise(resolve=>setTimeout(resolve,5));
assert.equal(blockers.length,6);
let isVisible=false;
const farA=priorityCollection.getSharedRanking('far-a',false,{},{priority:0});
const farB=priorityCollection.getSharedRanking('far-b',false,{},{priority:0});
const near=priorityCollection.getSharedRanking('now-visible',false,{},{priority:()=>isVisible?1000:0});
isVisible=true;
blockers.shift()({result:{code:200,data:[{title:'ok'}]}});
await near;
assert.equal(sequence[6],'now-visible','visible card must bypass old offscreen queue');
while(blockers.length)blockers.shift()({result:{code:200,data:[{title:'ok'}]}});
await Promise.all([...running,farA,farB]);
assert.equal(priorityCollection.getRankingCollectionStats().pending,0);
// Bind the previously audited shared request queue's live priority API to
// the actual source-page loader. Otherwise navigation remains FIFO/aging-only.
const stream=fs.readFileSync('src/components/CategoryStream.vue','utf8');
assert.match(stream,/priority:\s*\(\)\s*=>\s*sourcePageMode\.value\s*&&\s*props\.sourcePageSource\s*===\s*source\.name\s*\?\s*1000\s*:\s*0/,
 'visible rank source must use live queue priority; directory cards remain 0');

// Interactive navigation must not wait behind six ongoing slow directory reads.
// Keep one of the six total provider slots available to a visible source page.
const reservedCalls=[],reservedBlockers=[];
globalThis.__rankingPriorityStub=source=>{
  reservedCalls.push(source);
  if(source.startsWith('background-')&&source!=='background-5')return new Promise(resolve=>reservedBlockers.push(resolve));
  return Promise.resolve({result:{code:200,data:[{title:source}]}});
};
const reserveModule=await import('data:text/javascript;base64,'+Buffer.from(priorityCode).toString('base64')+'#reserved-visible');
const waitingBackground=Array.from({length:6},(_,i)=>reserveModule.getSharedRanking('background-'+i));
await new Promise(resolve=>setTimeout(resolve,40));
const visibleRequest=reserveModule.getSharedRanking('foreground-navigation',false,{},{priority:()=>1000});
const foregroundOutcome=await Promise.race([
  visibleRequest.then(()=>true),
  new Promise(resolve=>setTimeout(()=>resolve(false),1200)),
]);
assert.equal(foregroundOutcome,true,'visible source page must start without releasing blocked directory requests');
assert.ok(reservedBlockers.length<=5,'directory work must not claim the reserved foreground slot');
for(const release of reservedBlockers.splice(0))release({result:{code:200,data:[{title:'released'}]}});
await Promise.all(waitingBackground);
assert.equal(reserveModule.getRankingCollectionStats().pending,0);
delete globalThis.__rankingPriorityStub;
console.log('RANKING_REFRESH_OK: bounded directory concurrency, pending dedupe, correct stale marker and period isolation');
