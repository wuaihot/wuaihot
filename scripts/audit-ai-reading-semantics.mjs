import assert from 'node:assert/strict';
import fs from 'node:fs';
import {protectTranslationTerms} from '../src/utils/translationTerms.mjs';
import {getRankingItemMeta} from '../src/utils/rankingItemMeta.js';
import {resolveRankingPreviewGovernance} from '../src/utils/rankingPreviewGovernance.mjs';
import {localizedPublicationUrl,publicationCover} from '../src/utils/sourcePublicationPresentation.js';
import {restoreAiReadableTerms,readableBackendBatch} from '../src/utils/readableTranslationProtocol.mjs';
import {aiModelReleaseReport,aiOfficialModelRelease} from '../src/utils/aiReleaseSignals.mjs';
import {sameAiEvent,mergeAiEvents} from '../src/utils/aiEventMerge.js';
import {parseAiSocialPosts,loadAiSocial,handleAiSocial} from '../api/_ai-social.js';
import {AI_PUBLICATION_FEEDS,parseAiPublications,recentAiPublicationItems} from '../api/_ai-publications.js';
import {handleAiOfficialPublications} from '../api/_ai-official-publications.js';
import {applyReviewedTranslation,reviewedTranslationFor} from '../src/utils/reviewedTranslation.js';
import {AI_EDITORIAL_REPORTS} from '../src/config/ai-editorial.js';
const now=Date.now();assert.equal(protectTranslationTerms('API requests').restore('DHTRM0X 请求'),'API 请求');
const checked={title:'banked reset',desc:'original',extra:{editorial:{reviewState:'original-checked',locales:{'zh-CN':{title:'预存重置',desc:'已核验'}}}}};
const localizedChecked=applyReviewedTranslation(checked,'zh-CN');
assert.equal(localizedChecked.title,'预存重置');assert.equal(localizedChecked.originalTitle,'banked reset');
assert.equal(applyReviewedTranslation({...localizedChecked,title:'银行重置'},'zh-CN').title,'预存重置');
assert.equal(reviewedTranslationFor(checked,'en'),null);assert.equal(applyReviewedTranslation(checked,'en'),checked);
assert.equal(reviewedTranslationFor({...checked,extra:{editorial:{...checked.extra.editorial,reviewState:'unverified'}}},'zh-CN'),null);
// Day 19 original explicitly says "codex & work" (two product names);
// the historical Chinese snapshot had misread Work as the verb 继续工作.
// Correct only a source-verified literal original; Collector/Gist input stays immutable.
const day19Id='2113770573994299544';
const day19Original="Day 19/ Small updates. Calls connect much faster for dots, changing reasoning in codex & work mid conversation does not invalidate cache anymore and a we've also updated the codex cli.";
const day19BadDesc='Tibo 表示：针对 dots 的 Calls 连接速度显著加快；在 codex 对话中更改 reasoning 或中途继续工作不再导致缓存失效；codex cli 也已更新。';
const day19BadFact='在 codex 对话中更改 reasoning 或中途继续工作不再使缓存失效。';
const day19={
  id:'ai-author-thsottiaux:'+day19Id,postId:day19Id,
  url:'https://x.com/thsottiaux/status/'+day19Id,
  title:'Day 19/ Small updates.',desc:day19Original.replace('&','&amp;'),
  extra:{
    aiSignal:{primarySource:'ai-author-thsottiaux'},
    socialPost:{sourceAccount:'thsottiaux',postId:day19Id},
    aiAnalysis:{state:'evidence-grounded',kind:'product-update',
      audience:'codex、codex cli 与 dots 相关用户',
      facts:[{text:'Dots Calls connects faster.'},{text:day19BadFact,quote:day19Original}],
      locales:{'zh-CN':{title:'Tibo · Day 19：codex 缓存机制与 codex cli 小幅更新',desc:day19BadDesc}}},
  },
};
const day19Raw=JSON.stringify(day19);
const day19Correct=applyReviewedTranslation(day19,'zh-CN');
assert.match(day19Correct.title,/Codex 与 Work/);
assert.match(day19Correct.desc,/Codex 与 Work/);
assert.doesNotMatch(day19Correct.desc,/中途继续工作/);
assert.match(day19Correct.extra.aiAnalysis.audience,/Work/);
assert.equal(day19Correct.extra.aiAnalysis.facts[0].text,'Dots Calls connects faster.');
assert.match(day19Correct.extra.aiAnalysis.facts[1].text,/Codex 与 Work/);
assert.equal(day19Correct.extra.aiAnalysis.facts[1].quote,day19Original);
assert.equal(day19Correct.originalDesc,day19.desc);
assert.equal(day19Correct.extra.readerCopyCorrection.collectorSnapshotChanged,false);
assert.equal(JSON.stringify(day19),day19Raw,'read-only correction cannot mutate Collector snapshot');
assert.deepEqual(applyReviewedTranslation(day19Correct,'zh-CN'),day19Correct,'repeated display projection is idempotent');
assert.equal(applyReviewedTranslation(day19,'en'),day19,'original English must be unchanged');
for(const [label,item] of [
  ['wrong original ID',{...day19,postId:'2113770573994299545'}],
  ['wrong account URL',{...day19,url:'https://x.com/fake/status/'+day19Id}],
  ['wrong source',{...day19,extra:{...day19.extra,aiSignal:{primarySource:'other-source'}}}],
  ['wrong source account',{...day19,extra:{...day19.extra,socialPost:{sourceAccount:'fake'}}}],
  ['stale or changed text',{...day19,desc:'Different source text'}],
  ['already edited copy',{...day19,extra:{...day19.extra,aiAnalysis:{...day19.extra.aiAnalysis,locales:{'zh-CN':{title:'Already corrected',desc:'Already corrected'}}}}}],
  ['no evidence',{...day19,extra:{...day19.extra,aiAnalysis:{...day19.extra.aiAnalysis,state:'unverified'}}}],
])assert.equal(applyReviewedTranslation(item,'zh-CN').extra?.readerCopyCorrection,undefined,
  'unverified Day19 copy must not inherit correction: '+label);

for(const [source,item,expected] of [['openrouter-rankings',{hot:14920603,desc:'Tokens 1.5万亿'},'tokens'],['other',{hot:100,metric:{kind:'score',label:'得分',value:88}},'score'],['other',{hot:100,metric:{kind:'value',label:'Tokens',value:1500000000000}},'tokens']]){
 const meta=getRankingItemMeta(item,'zh-CN',{sourceName:source});assert.equal(meta.primaryMetric.key,'display:'+expected);assert.equal(resolveRankingPreviewGovernance({item,sourceName:source,rankingMeta:meta}).heat,null);
}
assert.equal(resolveRankingPreviewGovernance({item:{hot:10},sourceName:'weibo'}).heat,10);
assert.equal(resolveRankingPreviewGovernance({item:{hot:90},sourceName:'artificialanalysis'}).heat,null);
assert.equal(localizedPublicationUrl('https://openai.com/index/gpt-6-for-everyone/','zh-CN'),'https://openai.com/zh-Hans-CN/index/gpt-6-for-everyone/');assert.equal(localizedPublicationUrl('https://openai.com/zh-Hans-CN/index/gpt-6-for-everyone/','en'),'https://openai.com/index/gpt-6-for-everyone/');assert.equal(localizedPublicationUrl('https://example.test/index/x','zh-CN'),'https://example.test/index/x');assert.ok(publicationCover({url:'https://openai.com/index/gpt-6-for-everyone/'}).includes('Intelligent-UI'));
assert.equal(restoreAiReadableTerms('Claude Haiku 5.5','Claude俳句 5.5'),'Claude Haiku 5.5');
assert.equal(restoreAiReadableTerms('2.Claude Haiku 5.5 (anthropic.com)','2.克劳德俳句5.5 (anthropic.com)'),'2.Claude Haiku 5.5 (anthropic.com)');
const anthropicFeed=AI_PUBLICATION_FEEDS.find(f=>f.key==='anthropic'),indexHtml='<a href="/claude-haiku-5-5"><h2>Introducing Claude Haiku 5.5</h2><time>Oct 7, 2026</time><p>Our fastest small model is available now.</p></a><a href="https://other.test/claude-haiku-5-5"><h2>Untrusted</h2><time>Oct 7, 2026</time></a><a href="/future"><h2>Future</h2><time>Oct 7, 2099</time></a><a href="/undated"><h2>Missing date</h2></a>';
const announced=parseAiPublications(indexHtml,anthropicFeed,Date.UTC(2026,9,8));assert.equal(announced.length,1);assert.equal(announced[0].publishedAt,'2026-10-07','calendar dates must not move across local time zones');assert.equal(recentAiPublicationItems(announced,Date.UTC(2026,9,8))[0].extra.aiSignal.primarySource,'anthropic-news');
let publicationResponse;await handleAiOfficialPublications({req:{method:'GET',query:{}},res:{setHeader(){},status(){return this},json(body){publicationResponse=body}},pathValue:'anthropic-news',fetchImpl:async()=>({ok:true,text:async()=>indexHtml})});assert.equal(publicationResponse.data[0].originalTitle,'Introducing Claude Haiku 5.5');
assert.equal(restoreAiReadableTerms('1T parameters. If you dislike this model, enjoy the name.','1万亿参数。如果不喜欢这个模特，看看名字。'),'1万亿参数。如果不喜欢这个模型，看看名字。');
const report={title:'Claude Haiku 5.5',publishedAt:now-1000,extra:{aiSignal:{primarySource:'simon-blog'}}};assert.equal(aiModelReleaseReport(report),true);assert.equal(aiOfficialModelRelease(report),false);assert.equal(aiModelReleaseReport({...report,title:'llm-mistral 0.16',desc:'Introducing support for Mistral Large 4'}),false);assert.equal(aiModelReleaseReport({...report,title:'I released an LLM plugin for OpenAI GPT-6 Luna'}),false);assert.equal(aiModelReleaseReport({...report,title:'How to use Claude Haiku 5.5'}),false);assert.equal(aiModelReleaseReport({...report,publishedAt:now-4*86400000}),false);
const a={title:'Introducing Claude Haiku 5.5 for everyone',url:'https://a.test',publishedAt:now-1000,extra:{aiSignal:{primarySource:'a'}}},b={...a,url:'https://b.test',extra:{aiSignal:{primarySource:'b',primaryRank:2}}};assert.equal(sameAiEvent(a,b),true);assert.equal(sameAiEvent(a,{...b,title:'Introducing Claude Haiku 5.6 for everyone'}),false);assert.equal(sameAiEvent(a,{...b,title:'Rumour: Introducing Claude Haiku 5.5 for everyone'}),false);const merged=mergeAiEvents([a,b]);assert.equal(merged.length,1);assert.equal(merged[0].extra.aiSignal.confirmations[0].originalRank,2);
const account={username:'thsottiaux',source:'ai-author-thsottiaux',name:'Tibo'};const posts=parseAiSocialPosts({data:[{id:'123',text:'Codex Cloud now connects through Tailscale',created_at:new Date(now-1000).toISOString()},{id:'124',text:'Happy birthday to my cat',created_at:new Date(now-1000).toISOString()}]},account);assert.equal(posts.length,1);
// The fallback is an intentionally expiring 7-day editorial report. Test it
// within its verified publication window rather than requiring October 8
// articles to remain live forever after October 15.
const realDateNow=Date.now;
Date.now=()=>Date.parse(AI_EDITORIAL_REPORTS[0].publishedAt)+3600000;
try {
let requests=0;const noToken=await loadAiSocial(async()=>{requests++;throw Error();},{});assert.equal(requests,0);assert.equal(noToken.continuous,false);assert.ok(noToken.data.some(i=>i.id.includes('2108040921044639779')));
const fake=async url=>{requests++;return {ok:true,headers:{get:()=>null},text:async()=>JSON.stringify(url.includes('by/username')?{data:{id:'1'}}:{data:[{id:'123',text:'Codex API update released',created_at:new Date(now-1000).toISOString()}]})};};assert.equal((await loadAiSocial(fake,{AI_X_BEARER_TOKEN:'test'})).continuous,true);const count=requests;await loadAiSocial(fake,{AI_X_BEARER_TOKEN:'test'});assert.equal(requests,count,'cached timeline does not refetch');
let status=0;const res={setHeader(){},status(v){status=v;return this;},json(){}};await handleAiSocial({req:{method:'POST',query:{}},res,pathValue:'ai-x-updates',env:{}});assert.equal(status,405);
let cardData;await handleAiSocial({req:{method:'GET',query:{cache:'true',locale:'zh-CN',translate_limit:'20',translate_offset:'0',translate_nonce:'123'}},res:{...res,json(body){cardData=body;}},pathValue:'ai-x-updates',env:{}});assert.equal(status,200,'standard card translation query must not fail');assert.ok(cardData.data.length>0);assert.equal(cardData.continuous,false);assert.ok(cardData.data.find(item=>item.title.includes('预存重置'))?.originalTitle.includes('banked reset'),'card uses checked localized text and keeps originals');
await handleAiSocial({req:{method:'GET',query:{account:'unlisted'}},res,pathValue:'ai-x-updates',env:{}});assert.equal(status,400,'display parameters do not permit arbitrary accounts');
}finally{Date.now=realDateNow;}
const topic=fs.readFileSync('src/views/AiTopic.vue','utf8');assert.ok(!topic.includes('v-show="!modelView"'));assert.ok(topic.includes('discoveryCoverage.checked || 0'), 'AI 专题应公开显示实际扫描覆盖率');assert.ok(topic.includes('ai-discovery-coverage') && topic.includes('is-incomplete'), '失败或未完整扫描不得静默当作已完成');assert.ok(topic.indexOf('<AiModelExplorer')<topic.indexOf('ref="readerContainerRef"'));assert.ok(topic.includes("translatedItem(item,'board')"));
console.log('AI_READING_SEMANTICS_OK: typed metrics, locale/cover, terminology, launch evidence, merge counterexamples, social admission/cache/fallback, independent reader');
