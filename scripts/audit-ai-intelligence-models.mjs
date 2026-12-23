import assert from 'node:assert/strict';
import {aiModelIdentity,aiModelVersion,parseAiCsv,scoreLiveBench,buildModelConsensus,modelCoverageGaps} from '../src/utils/aiModels.js';
import {projectVendorModels,projectBlueskyPosts,loadAiIntake,readAiInput,handleAiIntake} from '../api/_ai-intake.js';
import {handleAiModels,loadLiveBench,officialLiveBenchRelease,officialArenaRows,loadArenaPreference,isArenaTransportUnavailable} from '../api/_ai-models.js';
import {AI_VENDOR_MODELS,AI_EXTRA_PUBLICATIONS,AI_PEOPLE} from '../src/config/ai-intake.js';
import {evaluateAiQuality} from '../src/utils/aiQuality.js';
import {buildAiBoard,aiBoardEvidence} from '../src/utils/aiCuration.mjs';
const now=Date.UTC(2026,9,8),vendor=AI_VENDOR_MODELS[0];
assert.notEqual(aiModelIdentity('GPT-6.1 Sol (max)'),aiModelIdentity('GPT-6.1 Sol (high)'));
assert.notEqual(aiModelIdentity('Claude 5.5 max with fallback'),aiModelIdentity('Claude 5.5 max'));
assert.notEqual(aiModelIdentity('gpt-61-sol-max'),aiModelIdentity('gpt-6.1-sol-max'));
assert.equal(aiModelIdentity('GPT-6.1 Sol (max)'),aiModelIdentity('gpt-6.1-sol-max'));
assert.deepEqual(parseAiCsv('model,a,b\r\n"model,1",0,40\r\n"a""b",20,60\r\n')[0],{model:'model,1',a:'0',b:'40'});
assert.throws(()=>parseAiCsv('model,a\n"x,2'));assert.throws(()=>parseAiCsv('model,a,a\nx,2,4'));
const scored=scoreLiveBench([{model:'x',a:'0',b:'40'},{model:'missing',a:'20',b:''},{model:'invalid',a:'201',b:'0'}],{Reasoning:['a'],Coding:['b']});
assert.equal(scored.length,1);assert.equal(scored[0].score,20);assert.equal(scored[0].categoryScores.Reasoning,0);
const mk=(key,models,role='capability')=>({key,label:key,status:'ok',role,items:models.map(([model,rank])=>({model,rank,score:null}))});
const a=mk('a',[['A max',1],['B high',2],['C',3]]),b=mk('b',[['B high',1],['A max',3],['D',2]]);
const composite=buildModelConsensus([a,b,mk('usage',[['C',1]],'preference')]);
assert.deepEqual(buildModelConsensus([a,b,mk('coding',[['C',1],['A max',2]])]),buildModelConsensus([a,b]),'LiveBench subdomains are not independent sources');
assert.equal(composite.length,2);assert.equal(composite[0].score,50);assert.equal(composite[1].score,50);assert.equal(composite[0].rank,1);assert.equal(composite[1].rank,1);
assert.equal(buildModelConsensus([a,{...b,status:'failed'}]).length,0);
assert.equal(buildModelConsensus([a,mk('b',[['A high',1],['B max',2]])]).length,0);
const models=projectVendorModels([{id:'Qwen/NewModel',createdAt:now-1000},{id:'evil/NewModel',createdAt:now-1000},{id:'Qwen/Test-GGUF',createdAt:now-1000},{id:'Qwen/Future',createdAt:now+1000},{id:'Qwen/Private',createdAt:now-1000,private:true}],vendor,now);
assert.equal(models.length,1);assert.equal(models[0].publishedAt,undefined,'repository creation is not official model release');
assert.equal(models[0].extra.modelRepository.createdAt,new Date(now-1000).toISOString());
const person=AI_PEOPLE[0],post={uri:'at://did:plc:test/app.bsky.feed.post/abc',author:{handle:person.actor,did:'did:plc:test'},record:{$type:'app.bsky.feed.post',text:'Codex coding workflow evaluation',createdAt:new Date(now-1000).toISOString()},likeCount:8};
assert.equal(projectBlueskyPosts({feed:[{post},{post:{...post,author:{handle:'impersonator'}}},{post,reason:{}},{post:{...post,record:{...post.record,reply:{}}}}]},person,now).length,1);
assert.equal(projectBlueskyPosts({feed:[{post:{...post,record:{...post.record,text:'Hello world'}}}]},person,now).length,0);
assert.equal(evaluateAiQuality({title:'Weekly AI megathread',url:'https://reddit.com/x',extra:{aiSignal:{primarySource:'reddit-artificial'}}},{now}).eligible,false);
assert.equal(evaluateAiQuality({title:'Codex debug reproduction with source code',url:'https://reddit.com/x',extra:{aiSignal:{primarySource:'reddit-artificial'}}},{now}).eligible,true);
let calls=0;
const fixtureOfficial=url=>url===AI_EXTRA_PUBLICATIONS.find(f=>f.key==='minimax-blog').url?'<a href="/blog/minimax-m3"><span>2026-06-01</span><h3>MiniMax M3 released</h3></a>':'<a href="/en/blog/kimi-k3"></a><h4>Kimi K3</h4><p class="card-date">2026-07-16</p>';
const fetcher=async url=>{calls++;if(url.includes('huggingface.co/api'))return new Response('[]');if(url.includes('bsky'))return new Response('{"feed":[]}');if(url===AI_EXTRA_PUBLICATIONS.find(f=>f.key==='gemini-blog').url)return new Response('secret failure',{status:503});if(AI_EXTRA_PUBLICATIONS.some(f=>f.parser && f.url===url))return new Response(fixtureOfficial(url));return new Response('<rss><channel></channel></rss>');};
const intake=await loadAiIntake(fetcher,{env:{}}),count=calls;
assert.equal(intake.feeds.filter(f=>f.status==='failed').length,1);assert.equal(intake.feeds.filter(f=>f.status==='empty').length,AI_EXTRA_PUBLICATIONS.length+AI_VENDOR_MODELS.length+AI_PEOPLE.length-3);
await loadAiIntake(fetcher,{env:{}});assert.equal(calls,count+1,'cached successes coalesced, failures retried');
const hostedIntake=await loadAiIntake(fetcher,{env:{AI_SOCIAL_FEED_URL:'https://example.test/processed-social.json'}});
assert.equal(hostedIntake.feeds.length,intake.feeds.length-AI_PEOPLE.length,'configured social collector owns the person feed without duplicate native intake');
assert.ok(hostedIntake.feeds.every(f=>f.source!=='simon-bluesky'));
assert.equal(JSON.stringify(intake).includes('secret failure'),false);
await assert.rejects(readAiInput('https://fixed.test',async()=>new Response('x'.repeat(2000001))));
const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body}};
await handleAiModels({req:{method:'POST',query:{}},res,pathValue:'ai-model-board'});assert.equal(res.code,405);
await handleAiModels({req:{method:'GET',query:{type:'https://evil.test'}},res,pathValue:'livebench'});assert.equal(res.code,400);
await handleAiIntake({req:{method:'GET',query:{}},res,pathValue:'ai-official-intake',fetchImpl:async()=>new Response('',{status:503})});assert.equal(res.code,503);assert.equal(res.body.code,503);
const officialApp=`const [selectedDate, setSelectedDate] = useState('2026-06-25');
The most recent version is <strong>LiveBench-2026-06-25</strong>.`;
assert.equal(officialLiveBenchRelease(officialApp,Date.parse('2026-10-19')), '2026-06-25');
for(const invalid of [
  officialApp.replace('most recent version is','historically popular version is'),
  officialApp.replace('LiveBench-2026-06-25','LiveBench-2026-01-08'),
  officialApp.replace('2026-06-25','2026-99-25'),
  officialApp.replaceAll('2026-06-25','2027-01-25'),
  officialApp+officialApp,
  'export const RELEASES = ["2026-06-25"];',
])assert.throws(()=>officialLiveBenchRelease(invalid,Date.parse('2026-10-19')),/invalid_release/,
   'the official publication must be unique, valid and not silently replaced');
const lbFetcher=async url=>new Response(url.endsWith('src/App.js')?officialApp:
  url.endsWith('.csv')?'model,a,b,c\nTest max,0,38,42':
  JSON.stringify({Reasoning:['a'],Coding:['b'],'Agentic Coding':['c']}));
const lbOfficial=await loadLiveBench(lbFetcher,{force:true});
assert.equal(lbOfficial.version,'2026-06-25');
assert.ok(lbOfficial.dataUrl.startsWith('https://raw.githubusercontent.com/LiveBench/livebench.github.io/main/public/'));
assert.equal(scoreLiveBench(lbOfficial.rows,lbOfficial.categories,'coding')[0].score,40);
await assert.rejects(loadLiveBench(async url=>new Response(
  url.endsWith('src/App.js')?officialApp.replace('2026-06-25','2026-01-08'):'not found',
  {status:url.endsWith('src/App.js')?200:404}),{force:true}),/invalid_release|input_unavailable/);
const officialArenaFixture={features:['model_name','rating','rating_lower','rating_upper','vote_count','rank','category','leaderboard_publish_date'].map(name=>({name})),
  num_rows_total:11033,partial:false,
  rows:Array.from({length:12},(_,i)=>({row_idx:i,row:{
    model_name:'Arena Model '+(i+1),organization:'test',license:'Apache 2.0',
    rating:1500-i*2,rating_lower:1480-i*2,rating_upper:1520-i*2,
    vote_count:1000+i,rank:i+1,category:'overall',
    leaderboard_publish_date:'2026-10-15'
  }}))};
const arenaValidated=officialArenaRows(officialArenaFixture,Date.parse('2026-10-19'));
assert.equal(arenaValidated.items.length,12);
assert.equal(arenaValidated.items[0].rank,1);
assert.equal(arenaValidated.items[0].score,null,'user preference rating is not an ability score');
assert.equal(arenaValidated.items[0].arenaRating,1500);
assert.equal(arenaValidated.items[0].arenaVotes,1000);
assert.equal(arenaValidated.version,'2026-10-15','never relabel an observed snapshot as updated just now');
assert.ok(arenaValidated.items[0].description.includes('榜单日期 2026-10-15'));
for(const invalid of [
  {...officialArenaFixture,partial:true},
  {...officialArenaFixture,features:[{name:'model_name'}]},
  {...officialArenaFixture,rows:officialArenaFixture.rows.slice(0,1)},
  {...officialArenaFixture,rows:officialArenaFixture.rows.map((x,i)=>i===3?{...x,row:{...x.row,category:'coding'}}:x)},
  {...officialArenaFixture,rows:officialArenaFixture.rows.map((x,i)=>i===2?{...x,row:{...x.row,rank:0}}:x)},
  {...officialArenaFixture,rows:officialArenaFixture.rows.map((x,i)=>i===2?{...x,row:{...x.row,rating:NaN}}:x)},
  {...officialArenaFixture,rows:officialArenaFixture.rows.map((x,i)=>i===1?{...x,row:{...x.row,model_name:'Arena Model 1'}}:x)},
  {...officialArenaFixture,rows:officialArenaFixture.rows.map((x,i)=>i===11?{...x,row:{...x.row,leaderboard_publish_date:'2026-10-14'}}:x)},
])assert.throws(()=>officialArenaRows(invalid,Date.parse('2026-10-19')),/arena_official_/,
  'official source contract, rank, score, provenance and one-release policy fail closed');
assert.throws(()=>officialArenaRows(officialArenaFixture,Date.parse('2026-10-30')),/arena_official_release_unverified/,'old leaderboard is not current');
assert.throws(()=>officialArenaRows(officialArenaFixture,Date.parse('2026-10-14')),/arena_official_release_unverified/,'future leaderboard cannot be shown');
// Successful loadArenaPreference fixtures must stay fresh against the real clock.
const freshArenaDate = new Date(Date.now() - 86400000).toISOString().slice(0,10);
const freshArenaFixture = {...officialArenaFixture,rows:officialArenaFixture.rows.map(x=>({...x,row:{...x.row,leaderboard_publish_date:freshArenaDate}}))};
const arenaOfficial=await loadArenaPreference(async url=>{
  assert.ok(url.startsWith('https://datasets-server.huggingface.co/rows?dataset=lmarena-ai%2Fleaderboard-dataset&config=text_style_control&split=latest&offset=0&length=100'));
  return new Response(JSON.stringify(freshArenaFixture));
},{force:true});
assert.equal(arenaOfficial.version,freshArenaDate);
assert.equal(arenaOfficial.items.length,12);
assert.equal(arenaOfficial.dataUrl,'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset');
assert.equal(arenaOfficial.sourceRowLimit,100);
assert.equal(arenaOfficial.sourceConfiguration,'text_style_control');
assert.match(arenaOfficial.scoringMethod,/Style Control/);
assert.ok(arenaOfficial.items[0].description.includes('Style Control'));
assert.ok(!arenaOfficial.items.some(row=>row.score!==null),
  'user preference is not a capability benchmark');
assert.equal(arenaOfficial.reducedOfficialPage,false);
let arenaRequestCount=0;
const fallbackArena=await loadArenaPreference(async url=>{
  arenaRequestCount++;
  assert.ok(url.includes('config=text_style_control&split=latest'),
    'only same official text_style_control/latest split is eligible for fallback');
  if(url.endsWith('length=100'))return new Response('upstream unavailable',{status:503});
  assert.ok(url.endsWith('length=50'),'one bounded official top-page fallback');
  return new Response(JSON.stringify(freshArenaFixture));
},{force:true});
assert.equal(arenaRequestCount,2,'one failed primary and one bounded fallback only');
assert.equal(fallbackArena.items.length,12);
assert.equal(fallbackArena.sourceRowLimit,50);
assert.equal(fallbackArena.reducedOfficialPage,true);
assert.equal(fallbackArena.version,freshArenaDate,'never invent a newer release date');
assert.equal(fallbackArena.items[0].score,null,'arena preference never becomes capability');
let coldTransportCalls=0;
const coldRecovered=await loadArenaPreference(async url=>{
  coldTransportCalls++;
  assert.ok(url.includes('config=text_style_control&split=latest&offset=0'),'no cross-source fallback');
  if(coldTransportCalls<=2)return new Response('transient unavailable',{status:503});
  assert.ok(url.endsWith('length=100'),'last cold retry must use original official top page');
  return new Response(JSON.stringify(freshArenaFixture));
},{force:true});
assert.equal(coldTransportCalls,3,'exactly one final official-source recovery probe');
assert.equal(coldRecovered.sourceRowLimit,100);
assert.equal(coldRecovered.reducedOfficialPage,false);
assert.equal(coldRecovered.version,freshArenaDate,'retry must not invent a newer release date');
for(const [name,message] of [['TimeoutError','deadline exceeded'],['AbortError','request aborted'],['TypeError','fetch failed']]){
  let transportCalls=0;
  const recovered=await loadArenaPreference(async()=>{
    transportCalls++;
    if(transportCalls<3)throw Object.assign(Error(message),{name});
    return new Response(JSON.stringify(freshArenaFixture));
  },{force:true});
  assert.equal(transportCalls,3,name+' recovers after bounded official retries');
  assert.equal(recovered.items.length,12);
}
assert.equal(isArenaTransportUnavailable(Error('input_unavailable')),true);
assert.equal(isArenaTransportUnavailable(Object.assign(Error('fetch failed'),{name:'TypeError'})),true);
assert.equal(isArenaTransportUnavailable(Object.assign(Error('invalid json'),{name:'SyntaxError'})),false);
assert.equal(isArenaTransportUnavailable(Object.assign(Error('unexpected schema'),{name:'TypeError'})),false);
let invalidFallbackCalls=0;
await assert.rejects(loadArenaPreference(async url=>{
  invalidFallbackCalls++;
  if(url.endsWith('length=100'))return new Response('unavailable',{status:503});
  return new Response(JSON.stringify({...officialArenaFixture,features:[]}));
},{force:true}),/arena_official_schema_invalid/);
assert.equal(invalidFallbackCalls,2,'invalid official reduced page must fail rather than re-fetch');
let rejectedCalls=0;
await assert.rejects(loadArenaPreference(async url=>{
  rejectedCalls++;return new Response('unavailable',{status:503});
},{force:true}),/input_unavailable/);
assert.equal(rejectedCalls,3,'primary, reduced official page, and one final original page only');
let invalidCalls=0;
await assert.rejects(loadArenaPreference(async url=>{
  invalidCalls++;return new Response(JSON.stringify({...officialArenaFixture,features:[]}));
},{force:true}),/arena_official_schema_invalid/);
assert.equal(invalidCalls,1,'malformed primary schema must not trigger an alternative page');

await assert.rejects(loadArenaPreference(async()=>new Response('gone',{status:404}),{force:true}),/input_unavailable/);
// Two benchmark generations must be served by distinct official contracts.
const fixtureV2Html='<html><script defer="defer" src="./static/js/main.074b2ee8.js"></script></html>';
const fixtureV2Bundle='x'.repeat(11000)+',_e=["20261014"],Me=function(){};const s="./data/";'+
  '"Two releases share a date on the timeline"';
const fixtureV2Categories={'Long Agentic':['long_agentic'],Reasoning:['reasoning'],Coding:['coding'],
  Browser:['browser'],'Data Analysis':['data_analysis'],Research:['research'],Design:['design']};
const fixtureV2Table='model,long_agentic,reasoning,coding,browser,data_analysis,research,design\n'+
  Array.from({length:12},(_,i)=>i===0?'Test max,10,20,40,30,50,60,70':
    'official-model-'+i+',10,10,10,10,10,10,10').join('\n');
let clientCalls=0;
const clientFetcher=async url=>{
  clientCalls++;
  return new Response(url==='https://livebench.ai/'?fixtureV2Html:
    url.includes('/static/js/main.074b2ee8.js')?fixtureV2Bundle:
    url.includes('/data/20261014/table.csv')?fixtureV2Table:
    url.includes('/data/20261014/categories.json')?JSON.stringify(fixtureV2Categories):
    url.includes('datasets-server.huggingface.co/rows?')?
    JSON.stringify(freshArenaFixture):url.includes('huggingface.co/api')?
    JSON.stringify([{id:'Qwen/NewModel',createdAt:new Date(now-1000).toISOString()}]):
    url.endsWith('src/App.js')?officialApp:
    url.endsWith('.csv')?'model,a,b,c\nTest max,0,38,42':
    JSON.stringify({Reasoning:['a'],Coding:['b'],'Agentic Coding':['c']}));
};
const cardHints={locale:'zh-CN',translate_limit:'20',translate_offset:'0',translate_nonce:'1-1791430208000'};
await handleAiIntake({req:{method:'GET',query:{cache:'true',type:'qwen',...cardHints}},res,pathValue:'ai-official-intake',fetchImpl:clientFetcher});assert.equal(res.code,200);assert.equal(res.body.data.length,1);
let before=clientCalls;
await handleAiIntake({req:{method:'GET',query:{cache:'false',type:'qwen'}},res,pathValue:'ai-official-intake',fetchImpl:clientFetcher});assert.equal(res.code,200);assert.equal(clientCalls,before+1,'uncached intake refresh reads again');
await handleAiModels({req:{method:'GET',query:{cache:'true',type:'coding',...cardHints}},res,pathValue:'livebench',fetchImpl:clientFetcher});assert.equal(res.code,200);assert.equal(res.body.data[0].displayMetric.value,40);
before=clientCalls;
await handleAiModels({req:{method:'GET',query:{cache:'true',type:'coding'}},res,pathValue:'livebench',fetchImpl:clientFetcher});assert.equal(clientCalls,before);
await handleAiModels({req:{method:'GET',query:{cache:'false',type:'coding'}},res,pathValue:'ai-model-board',fetchImpl:clientFetcher,env:{}});assert.equal(res.code,200);assert.ok(clientCalls>=before+4&&clientCalls<=before+6,'refresh must fetch current LiveBench 2.0 official files, not reuse 1.0; plus independent providers');
assert.equal(res.body.boards.find(x=>x.key==='livebench').version,'2026-10-14');
assert.equal(res.body.boards.find(x=>x.key==='livebench').generation,'LiveBench 2.0');
await handleAiModels({req:{method:'GET',query:{type:'arena'}},res,pathValue:'ai-model-board',fetchImpl:clientFetcher,env:{}});
assert.equal(res.code,200);
assert.equal(res.body.link,'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset',
  'Arena detail credits the actual public licensed source, not LiveBench');
assert.equal(res.body.sourceConfiguration,'text_style_control');
assert.match(res.body.scoringMethod,/Style Control/);
assert.equal(res.body.data[0].extra.aiModel.arenaRating,1500);
assert.equal(res.body.data[0].extra.aiModel.arenaVotes,1000);
assert.equal(res.body.data[0].displayMetric,undefined,
  'Arena user preference is distinct from capability scoring metric');
await handleAiModels({req:{method:'GET',query:{type:'legacy',cache:'false'}},res,pathValue:'livebench',fetchImpl:lbFetcher});
assert.equal(res.code,200);
assert.equal(res.body.sourceRelease,'2026-06-25');
assert.equal(res.body.selectedType,'legacy');
assert.ok(res.body.data[0].desc.includes('历史成绩'));
await handleAiModels({req:{method:'GET',query:{cache:'invalid'}},res,pathValue:'livebench',fetchImpl:clientFetcher});assert.equal(res.code,400);
await handleAiModels({req:{method:'GET',query:{translate_limit:'999999'}},res,pathValue:'livebench',fetchImpl:clientFetcher});assert.equal(res.code,400);
const freshOfficial={title:'How Jump Trading uses ChatGPT for research',url:'https://openai.com/index/jump-trading',publishedAt:new Date(now-1000).toISOString(),extra:{aiSignal:{primarySource:'openai-news'}}};
assert.equal(evaluateAiQuality(freshOfficial,{now}).eligible,true,'routine official case studies remain readable');
assert.equal(aiBoardEvidence(freshOfficial,{now}).eligible,false,'freshness alone does not make marketing a highlight');
assert.equal(aiBoardEvidence({...freshOfficial,title:'Introducing our new GPT model'},{now}).eligible,true);
assert.equal(evaluateAiQuality({title:'Anti-Patterns in Software Blogging',desc:'Writing advice for blogs. '.repeat(10)+'Claude mentioned.',url:'https://simonwillison.net/article',extra:{aiSignal:{primarySource:'simon-blog'}}},{now}).eligible,false);
const subjectFeed='<rss><channel><item><title>Anti-Patterns in Software Blogging</title><link>https://simonwillison.net/blogging/</link><description>'+('Writing advice for blogs. '.repeat(10))+'Claude mentioned.</description><pubDate>Thu, 08 Oct 2026 00:00:00 GMT</pubDate></item><item><title>Claude coding evaluation</title><link>https://simonwillison.net/claude-test/</link><description>Reproduction and results.</description><pubDate>Thu, 08 Oct 2026 00:00:00 GMT</pubDate></item></channel></rss>';
const subjectIntake=await loadAiIntake(async()=>new Response(subjectFeed),{type:'simon-blog'});
assert.deepEqual(subjectIntake.data.map(i=>i.title),['Claude coding evaluation'],'raw category and refined topic share personal-feed relevance');
const {restoreRankingEntityTitles}=await import('../src/utils/rankingEntityTitles.mjs');
const {aiOfficialModelRelease}=await import('../src/utils/aiReleaseSignals.mjs');
const {aiStatusDetails,aiStatusTooltip}=await import('../src/utils/aiServiceStatus.js');
const {parseAiOfficialPage}=await import('../api/_ai-official-pages.js');
const {mergeAiServiceStatuses}=await import('../src/utils/aiTopicLoading.mjs');
const original='Claude Opus 5.5 (max with fallback)';
assert.equal(restoreRankingEntityTitles({data:[{title:'乱译配置',originalTitle:original}]},'ai-model-board').data[0].title,original);
assert.equal(restoreRankingEntityTitles({data:[{title:'译后',originalTitle:'Exact Identifier',noAutoTranslate:true}]},'news').data[0].title,'Exact Identifier');
assert.equal(restoreRankingEntityTitles({data:[{title:'新闻翻译',originalTitle:'English news'}]},'news').data[0].title,'新闻翻译');
const lbGap=mk('livebench',[['Claude Opus 5.5 max effort',1],['A max',2],['B high',3]]),aaGap=mk('aa',[[original,1],['Claude Fable 5.1 (max with fallback)',2],['A max',3],['B high',4]]);
const cohort=buildModelConsensus([lbGap,aaGap]),gaps=modelCoverageGaps([lbGap,aaGap],cohort);
assert.equal(cohort.length,3);assert.ok(cohort.some(r=>r.model==='Claude Opus 5.5'&&r.configurationVaries));assert.ok(gaps[1].items.some(r=>r.model.includes('Fable')));assert.equal(gaps[1].items[0].rank,2);
assert.equal(aiModelVersion('claude-fable-5-1-max-effort').id,aiModelVersion('Claude Fable 5.1 (max with fallback)').id);
assert.notEqual(aiModelVersion('Claude Fable 5.1 (max)').id,aiModelVersion('Claude Fable 5 (max)').id);
assert.notEqual(aiModelVersion('claude-opus-4-5-20251101-thinking-64k-high-effort').id,aiModelVersion('Claude Opus 4.5 (max)').id,'explicit release dates stay distinct');
const v2=buildModelConsensus([mk('livebench',[['claude-fable-5-1-max-effort',1],['claude-opus-5-5-max-effort',2],['claude-opus-5-5-xhigh-effort',3]]),mk('aa',[['Claude Opus 5.5 (max with fallback)',1],['Claude Fable 5.1 (max with fallback)',2]])]);
assert.equal(v2.length,2);assert.ok(v2.every(r=>r.coverage===2&&r.configurationVaries));assert.equal(v2.find(r=>r.model==='Claude Opus 5.5').evidence[0].originalRank,2,'one best configuration per source, no duplicate weighting');
const release={...freshOfficial,title:'GPT-6 and Intelligent UI for everyone',desc:'GPT-6 is rolling out globally in ChatGPT.',publishedAt:new Date(now-1000).toISOString()};
assert.equal(aiOfficialModelRelease(release,now),true);assert.equal(aiOfficialModelRelease({...release,title:'GPT-6 model guide'},now),false,'a new guide is not a new model release');assert.equal(aiOfficialModelRelease({...release,extra:{aiSignal:{primarySource:'36kr-ai'}}},now),false);
assert.equal(aiOfficialModelRelease({...release,title:'GPT-7 will launch next month'},now),false);assert.equal(aiOfficialModelRelease({...release,publishedAt:new Date(now-73*3600000).toISOString()},now),false);
const {mergeAiArticles}=await import('../src/utils/aiContent.js');
const officialRelease={...release,extra:{...release.extra,publicationEvidence:{url:'https://openai.com/news/rss.xml'}}};
const mergedRelease=mergeAiArticles([{...release,title:'GPT-6',desc:'Hacker News discussion',hot:900,extra:{aiSignal:{primarySource:'hackernews-ai'}}}],[officialRelease])[0];
assert.equal(mergedRelease.extra.aiSignal.primarySource,'openai-news');assert.equal(mergedRelease.desc,officialRelease.desc);assert.equal(mergedRelease.hot,undefined);assert.equal(aiOfficialModelRelease(mergedRelease,now),true,'primary feed wins exact original URL over earlier discussion');
const releases=buildAiBoard([freshOfficial,release],{now}).find(l=>l.key==='launches');assert.equal(releases.items[0].item.title,release.title);assert.equal(releases.items[0].evidence.reasons[0].code,'model-release');
const details=aiStatusDetails({incidents:[{id:'test',name:'Work errors',status:'investigating',incident_updates:[{body:'Investigating APAC errors.',created_at:new Date(now).toISOString()}]}],components:[{name:'Work',status:'partial_outage'},{name:'API',status:'operational'}]});
const verified={source:'openai-status',indicator:'minor',description:'Partial degradation',checkedAt:new Date(now).toISOString(),...details};
assert.equal(details.affectedComponents.length,1);const retainedStatus=mergeAiServiceStatuses([verified],[])[0];assert.equal(retainedStatus.stale,true);assert.ok(aiStatusTooltip(retainedStatus).includes('APAC errors'));
assert.equal(aiStatusDetails({incidents:[{name:'x'.repeat(600),incident_updates:[{body:'y'.repeat(2500)}]}]}).incidentDetails[0].updates[0].body.length,2000);
const pageFeed=AI_EXTRA_PUBLICATIONS.find(f=>f.key==='minimax-blog');assert.equal(parseAiOfficialPage(fixtureOfficial(pageFeed.url),pageFeed,now)[0].publishedAt,'2026-06-01');
const minimaxV2Card='<a href="/blog/m4"><article class="BlogList_article__jrZFY"><div class="BlogList_image__063KZ"><img src="/_next/image?url=https%3A%2F%2Ffile.cdn.minimax.io%2Fpublic%2Fm4-film-20261202%2Ffinal.jpg" alt=""/></div><div class="BlogList_content__4NGmZ"><h2 class="BlogList_title__lcCuN">MiniMax M4: The Intelligence Frontier Under Compute Constraints</h2><footer><time dateTime="2026-10-08T12:00:00.000Z">2026-10-08</time><span>Learn More &gt;</span></footer></div></article></a>';
const parsedMiniMaxV2=parseAiOfficialPage(minimaxV2Card,pageFeed,now);
assert.equal(parsedMiniMaxV2.length,1);
assert.equal(parsedMiniMaxV2[0].url,'https://www.minimax.io/blog/m4');
assert.equal(parsedMiniMaxV2[0].title,'MiniMax M4: The Intelligence Frontier Under Compute Constraints');
assert.equal(parsedMiniMaxV2[0].publishedAt,'2026-10-08');
assert.equal(parsedMiniMaxV2[0].desc,'','wrapper article card must not duplicate title/CTA into desc');
const {matchAiContent,aiContentTopic}=await import('../src/utils/aiContent.js');
assert.equal(matchAiContent({title:'MiniMax发布M4模型'}),'MiniMax');
const minimaxM4Item={...parsedMiniMaxV2[0],extra:{aiSignal:{primarySource:'minimax-blog',timestampKind:'published'}}};
assert.equal(aiContentTopic(minimaxM4Item),'models');
assert.equal(aiOfficialModelRelease(minimaxM4Item,now),true,'official MiniMax M4 blog title triggers official model-release signal');
assert.equal(aiOfficialModelRelease({...minimaxM4Item,title:'Forge V2.0: Cluster-Scale Agentic RL Systems Behind MiniMax M4'},now),false,'supporting system post does not trigger duplicate model-release badge');
assert.equal(aiBoardEvidence(minimaxM4Item,{now}).lane,'launches');
const kimiFeed=AI_EXTRA_PUBLICATIONS.find(f=>f.key==='kimi-blog');
const kimiRscHtml='{\\"id\\":\\"kimi-k3-1-pro\\",\\"title\\":\\"Kimi K3.1 Pro\\",\\"description\\":\\"Flagship open-weight MoE\\",\\"image\\":\\"https://example.test/20260901/cover.webp\\",\\"href\\":\\"/en/blog/kimi-k3-1-pro\\",\\"date\\":\\"2026-10-08\\"}';
const parsedKimiRsc=parseAiOfficialPage(kimiRscHtml,kimiFeed,now);
assert.equal(parsedKimiRsc.length,1);
assert.equal(parsedKimiRsc[0].url,'https://www.kimi.com/en/blog/kimi-k3-1-pro');
assert.equal(parsedKimiRsc[0].title,'Kimi K3.1 Pro');
assert.equal(parsedKimiRsc[0].publishedAt,'2026-10-08','Kimi RSC parser must use explicit date field, not image URL date');
assert.equal(aiOfficialModelRelease({...parsedKimiRsc[0],extra:{aiSignal:{primarySource:'kimi-x',timestampKind:'published'}}},now),true,'official Kimi X announcement triggers model-release signal');
assert.equal(intake.data.find(item=>item.extra?.aiSignal?.primarySource==='minimax-blog').publishedAt,'2026-06-01','intake preserves the source calendar precision');
assert.throws(()=>parseAiOfficialPage(fixtureOfficial(pageFeed.url).replace('2026-06-01','2026-02-31'),pageFeed,now),'invalid calendar dates are rejected instead of normalized');
assert.throws(()=>parseAiOfficialPage('<a href="/blog/model"><h3>Model release</h3><img src="2026-10-01.png"/></a>',pageFeed,now),'image paths cannot manufacture dates');
assert.throws(()=>parseAiOfficialPage('<a href="https://evil.test/blog/model"><h3>Model release</h3><span>2026-06-01</span></a>',pageFeed,now),'cross-host input rejected');
console.log('AI_INTELLIGENCE_MODELS_OK: strict configurations, missing/zero/ties, common cohort, fixed-source admission, dates, impersonation/reply/noise, cache, failure isolation, bounded reads');
