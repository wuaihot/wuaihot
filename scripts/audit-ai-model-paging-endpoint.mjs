import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const apiSource=readFileSync('api/_ai-models.js','utf8');
assert.ok(apiSource.includes("from '../src/utils/aiModelBoardPaging.js'"),'Vercel CommonJS function must import the transpileable .js helper, never require an ESM-only .mjs');
assert.ok(!apiSource.includes('aiModelBoardPaging.mjs'),'critical: ESM-only .mjs import crashes the shared production API function');
import {handleAiModels} from '../api/_ai-models.js';
const csv='model,r,c,d\nQwen-1,72,82,78\nGPT-2,92,93,89\nClaude-3,86,87,84\nGemini-4,80,85,83\n';
const sources=[
  {originalTitle:'GPT-2',url:'https://example.com/gpt',rank:1},
  {originalTitle:'Qwen-1',url:'https://example.com/qwen',rank:2},
  {originalTitle:'Claude-3',url:'https://example.com/claude',rank:3},
  {originalTitle:'Gemini-4',url:'https://example.com/gemini',rank:4},
];
// Latest LiveBench 2.0 official release; archived v1 is NOT a paging fallback.
const html='<html><script defer="defer" src="./static/js/main.074b2ee8.js"></script></html>';
const bundle='x'.repeat(11000)+',_e=["20261014"],Me=function(){};const s="./data/";'+
  '"Two releases share a date on the timeline"';
const categories={'Long Agentic':['long_agentic'],Reasoning:['reasoning'],Coding:['coding'],
  Browser:['browser'],'Data Analysis':['data_analysis'],Research:['research'],Design:['design']};
const v2csv='model,long_agentic,reasoning,coding,browser,data_analysis,research,design\n'+
  ['GPT-2','Qwen-1','Claude-3','Gemini-4',...Array.from({length:8},(_,i)=>'Additional-'+i)]
    .map((model,i)=>model+','+[90-i,80-i,70-i,60-i,50-i,40-i,30-i].join(',')).join('\n');
let calls=0;
// The endpoint enforces a rolling 14-day official release window; keep this
// fixture recent while the dedicated contract audit covers stale/future dates.
const arenaFixtureDate = new Date(Date.now() - 86400000).toISOString().slice(0,10);
const stub=async url=>{
  calls++;
  const s=String(url);
  if(s==='https://livebench.ai/')return new Response(html,{status:200});
  if(s.includes('/static/js/main.074b2ee8.js'))return new Response(bundle,{status:200});
  if(s.includes('/data/20261014/table.csv'))return new Response(v2csv,{status:200});
  if(s.includes('/data/20261014/categories.json'))return new Response(JSON.stringify(categories),{status:200});
  if(s.endsWith('/src/App.js'))return new Response(
    "const [selectedDate, setSelectedDate] = useState('2026-06-25');\nThe most recent version is <strong>LiveBench-2026-06-25</strong>.",
    {status:200});
  if(s.endsWith('/public/table_2026_06_25.csv'))return new Response(csv,{status:200});
  if(s.endsWith('/public/categories_2026_06_25.json'))return new Response(JSON.stringify({'Reasoning':['r'],'Coding':['c'],'Data Analysis':['d']}),{status:200});
  if(s.includes('datasets-server.huggingface.co/rows?'))return new Response(JSON.stringify({
    features:['model_name','rating','rating_lower','rating_upper','vote_count','rank','category','leaderboard_publish_date'].map(name=>({name})),
    num_rows_total:11033,partial:false,
    rows:Array.from({length:12},(_,i)=>({row_idx:i,row:{
      model_name:'Arena preference '+(i+1),rating:1510-i*2,
      rating_lower:1500-i*2,rating_upper:1520-i*2,
      vote_count:1100+i,rank:i+1,category:'overall',
      leaderboard_publish_date:arenaFixtureDate
    }}))
  }),{status:200});
  if(s.includes('artificialanalysis?type=models'))return new Response(JSON.stringify({code:200,data:sources,updateTime:'2026-10-11T00:00:00Z'}),{status:200});
  throw Error('Unexpected upstream: '+s);
};
const env={INTERNAL_API_BASE_URL:'https://mock.wuaihot.invalid'};
const request=async (pathValue,query)=>{
  const res={statusCode:200,headers:{},data:null,
    setHeader(k,v){this.headers[k]=v;},
    status(n){this.statusCode=n;return this;},
    json(payload){this.data=payload;return this;}};
  const handled=await handleAiModels({req:{method:'GET',query},res,pathValue,fetchImpl:stub,env});
  assert.equal(handled,true);
  return res;
};
const summary=await request('ai-model-board',{view:'summary'});
assert.equal(summary.statusCode,200);
assert.equal(summary.data.boards.length,6);
assert.equal(summary.data.boards.find(b=>b.key==='livebench').total,12);
assert.equal(summary.data.boards.find(b=>b.key==='livebench').version,'2026-10-14');
assert.equal(summary.data.composition.benchmarkGeneration,'LiveBench 2.0');
assert.equal(summary.data.consensusTotal,4);
assert.equal(summary.data.boards.find(b=>b.key==='arena').total,12);
assert.equal(summary.data.boards.find(b=>b.key==='arena').version,arenaFixtureDate);
assert.equal(summary.data.boards.find(b=>b.key==='arena').sourceConfiguration,'text_style_control');
assert.match(summary.data.boards.find(b=>b.key==='arena').scoringMethod,/Style Control/);
assert.equal(summary.data.boards.find(b=>b.key==='arena').items[0].score,null,'Arena rating is not a capability score');
assert.equal(summary.data.boards.find(b=>b.key==='arena').items[0].arenaRating,1510);
assert.equal(summary.data.boards.find(b=>b.key==='arena').items[0].arenaVotes,1100);
assert.equal(summary.data.boards.find(b=>b.key==='arena').dataUrl,
  'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset');
assert.equal(summary.data.data,undefined,'model dashboard summary must omit the redundant full-detail data array');
const first=await request('ai-model-board',{view:'page',type:'livebench',offset:'1',limit:'2'});
assert.equal(first.statusCode,200);assert.equal(first.data.items.length,2);assert.equal(first.data.offset,1);
assert.equal(first.data.total,12);assert.equal(first.data.boards,undefined);
const full=await request('ai-model-board',{type:'livebench'});
assert.equal(full.statusCode,200);
assert.equal(full.data.data.length,12);
assert.ok(full.data.boards[0].items.length===12,'full detail retains every LiveBench 2.0 row');
assert.equal((await request('ai-model-board',{view:'page',type:'livebench',limit:'200'})).statusCode,400,'unbounded page rejected');
assert.equal((await request('ai-model-board',{view:'summary',offset:'0'})).statusCode,400);
assert.equal((await request('ai-model-board',{view:'summary',unknown:'yes'})).statusCode,400);
assert.equal((await request('livebench',{view:'summary',type:'livebench'})).statusCode,400,'standalone ranking is not accidentally paginated');
assert.ok(calls<=6,'official v2 four files, AA and Arena share cache across summary/page/detail');
console.log('AI_MODEL_ENDPOINT_PAGING_OK: compact dashboard summary, strict page windows, unchanged full-detail API, shared upstream cache');
