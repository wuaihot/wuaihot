import './audit-ai-social-gist-publish.mjs';
import assert from 'node:assert/strict';
import {AI_X_ACCOUNTS,AI_X_OPTIONS,AI_BLUESKY_ACCOUNTS,AI_BLUESKY_OPTIONS} from '../src/config/ai-social.js';
import {projectBlueskyFeed,checkBlueskyOriginal} from './lib/ai-social-bluesky.mjs';
import {recordObservation,observationReport,updateOriginalState} from './lib/ai-social-observation.mjs';
import {mergeAiSocialThreads} from '../src/utils/aiSocialThreads.js';
import {implicitAiResetCandidate,implicitAiDayProductCandidate,firstPartyTiboDayReviewCandidate,tiboDayResetNumber,tiboDayResetPreviewNumber,tiboDayDotMessagingImprovement} from '../src/utils/aiSocialSeries.js';
import {canonicalTiboDayHeadline} from '../src/utils/aiSocialResetSource.js';
import {evaluateAiQuality} from '../src/utils/aiQuality.js';
import {publicProfilePosts,isThinSocialAnnouncement,expandResetAnnouncementThreads} from './lib/ai-social-profile.mjs';
import {validateSocialAnalysis,socialContentHash,sourceBackedResetAnalysis,sourceBackedDayShipAnalysis} from './lib/ai-social-analysis.mjs';
import {selectSocialAnalysisQueue,revalidateSocialAnalysisCache} from './lib/ai-social-queue.mjs';
import {validateSocialSnapshot} from '../src/utils/aiSocialSnapshot.js';
import {socialSourceHealthSummary,isSocialSourceHealthy,socialSnapshotStatusLabel} from '../src/utils/aiSocialHealthPresentation.js';
import {readFileSync} from 'node:fs';
import {loadAiSocial,handleAiSocial,parseAiSocialPosts} from '../api/_ai-social.js';
import {aiHasPrimarySubject} from '../src/utils/aiContent.js';
import {applyReviewedTranslation} from '../src/utils/reviewedTranslation.js';
import {buildAiBoard,aiBoardEvidence} from '../src/utils/aiCuration.mjs';
import {aiSourceRole} from '../src/utils/aiEvidence.mjs';
import {getSourceVariantOptions} from '../src/utils/sourceSubtypes.js';

// Four publicly verified author/official posts previously excluded BEFORE
// the bounded semantic queue. Source context admits analysis only; it must
// not grant publication or allow a general brand/author bypass.
const realRecall=[
  {source:'openai-devs-x',id:'2113346642787086538',
    text:'Add near real-time decisions to your workflow with the Decisions API, now generally available. Build faster, more cost-efficient apps and agents that can classify text and images, evaluate inputs, and determine what happens next without generating a full model response.'},
  {source:'openai-devs-x',id:'2112603916076781778',
    text:'You can now choose 12-hour prompt caching in the API. Persistent agents, like dots, reuse context throughout the day. You can keep shared instructions, tools, and context cached longer and pay the lower cached-input rate, even when requests are hours apart.'},
  {source:'openai-x',id:'2113718797505036665',
    text:'Over the past several months, we have substantially hardened the security of our research training environment. We’ve removed live internet access for all frontier models during training and built an offline world for them to use instead.'},
  {source:'simon-bluesky',id:'3mykwxawoa22u',
    text:'Notes on Kimi K3.1 - this one is a big deal, the first time an open weights (well, soon-to-be open weights) model has competed this credibly with the current frontier'}
];
for(const example of realRecall){
  const row={title:example.text,extra:{aiSignal:{primarySource:example.source}}};
  assert.equal(aiHasPrimarySubject(row),true,'source-verified AI technology should enter analysis: '+example.id);
  assert.equal(aiHasPrimarySubject({title:example.text,extra:{aiSignal:{primarySource:'unrelated-source'}}}),false,
    'without pinned source identity this English technical phrase must not be unconditionally admitted: '+example.id);
}
for(const [source,text] of [
  ['openai-devs-x','Just got coffee in San Francisco. Nice day and sunshine.'],
  ['openai-devs-x','A silly tool joke, no products released here.'],
  ['openai-x','Check out these trucks and order a branded delivery now.'],
  ['simon-bluesky','A TikTok mechanical advertising gimmick with brand deals.'],
  ['openai-devs-x','The Decisions API for expensive coffee, no technical features.'],
  ['openai-x','Frontier models are a trendy hashtag for sneaker advertising.'],
  ['simon-bluesky','Kimi K3.1 is a music festival lineup; tickets on sale now.']
])assert.equal(aiHasPrimarySubject({title:text,extra:{aiSignal:{primarySource:source}}}),false,
    'reject unrelated source chatter even under a pinned account: '+text);
assert.ok(readFileSync('scripts/collect-ai-social.mjs','utf8').includes("extra:{aiSignal:{primarySource:account.source}}"),
  'Collector must pass its pinned allowlist source to the same pre-analysis relevance gate');
const devAccount=AI_X_ACCOUNTS.find(x=>x.source==='openai-devs-x');
const verifiedX=realRecall[0];
const parsedVerifiedX=parseAiSocialPosts({data:[{
  id:verifiedX.id,text:verifiedX.text,created_at:'2026-10-22T19:07:58Z',
  public_metrics:{impression_count:'1234'}
}]},devAccount,Date.parse('2026-10-23T19:07:58Z'));
assert.equal(parsedVerifiedX.length,1,'official X API must use exactly the same source-scoped gate');
assert.equal(parsedVerifiedX[0].extra.aiSignal.primarySource,'openai-devs-x');
assert.equal(parsedVerifiedX[0].publishedAt,'2026-10-22T19:07:58.000Z');
assert.equal(parseAiSocialPosts({data:[{
  id:verifiedX.id,text:verifiedX.text,created_at:'2026-10-22T19:07:58Z'
}]},devAccount,Date.parse('2026-10-31T19:07:58Z')).length,0,
  'source-backed exception must not bypass the seven-day publication window');
const now=Date.now(),account=AI_X_ACCOUNTS[0],published=new Date(now-60000).toISOString();
const verifiedTibo={extra:{aiSignal:{primarySource:'ai-author-thsottiaux'}}};
const day25Raw='Tibo：Day 25，Pro 100/200/500 与 Business Premium 使用上限翻倍';
const day25Normalized='Tibo · Day 25：Pro 100/200/500 与 Business Premium 使用上限翻倍';
assert.equal(canonicalTiboDayHeadline(verifiedTibo,day25Raw,'zh-CN'),day25Normalized,
  'Chinese comma-separated Day25 must display one source-authorized canonical title');
assert.equal(canonicalTiboDayHeadline(verifiedTibo,day25Raw,'zh-TW'),day25Normalized);
assert.equal(canonicalTiboDayHeadline(verifiedTibo,'Tibo: Day 25, Pro 100/200/500','zh-CN'),
  'Tibo · Day 25：Pro 100/200/500','ASCII comma is a valid Day-series delimiter');
assert.equal(canonicalTiboDayHeadline(verifiedTibo,'Tibo · Day 23：额度重置','zh-CN'),
  'Tibo · Day 23：额度重置','already canonical titles are preserved');
assert.equal(canonicalTiboDayHeadline(verifiedTibo,day25Raw,'en'),day25Raw,
  'English reader must preserve original formatting');
assert.equal(canonicalTiboDayHeadline({extra:{aiSignal:{primarySource:'openai-x'}}},day25Raw,'zh-CN'),
  day25Raw,'other accounts cannot be rewritten as Tibo');
// Public X original 2115622002581188681: genuinely missing Day 24.
const dot24Original='Day 24/ Text your dot just like anyone else. Makes it super easy to share/forward things, leave it voice notes or you can even go creative with "Hey Siri, text Iggy to <INSERT WILD REQUEST>" and sit back and relax.';
const dot24Account=AI_X_ACCOUNTS.find(a=>a.username==='thsottiaux');
const dot24Item={
 id:dot24Account.source+':2115622002581188681',originalDesc:dot24Original,
 extra:{aiSignal:{primarySource:dot24Account.source},socialPost:{sourceAccount:dot24Account.username,authorRole:'employee'}}
};
assert.equal(aiHasPrimarySubject({title:dot24Original,extra:{aiSignal:{primarySource:dot24Account.source}}}),false,
 'Original Dot post alone has no standard product keyword; must not silently skip');
assert.equal(tiboDayDotMessagingImprovement(dot24Original),24);
assert.equal(implicitAiDayProductCandidate(dot24Item,dot24Account),true,
 'First party Day 24 must enter the evidence validation queue');
const dot24Analysis=sourceBackedDayShipAnalysis(dot24Item,dot24Account);
assert.equal(dot24Analysis?.keep,true);
assert.equal(dot24Analysis?.kind,'product-update');
assert.match(dot24Analysis?.titleZh||'',/^Tibo · Day 24：Dots/);
assert.match(dot24Analysis?.summaryZh||'',/并非额度重置/);
assert.equal(sourceBackedResetAnalysis(dot24Item,dot24Account),null);
assert.equal(tiboDayDotMessagingImprovement('Day 24/ Just another day'),0);
assert.equal(tiboDayDotMessagingImprovement('Day 24/ Text your dot just like anyone else.'),0,
 'Generic diary entry cannot gain independent source approval');
assert.equal(implicitAiDayProductCandidate({...dot24Item,extra:{...dot24Item.extra,socialPost:{sourceAccount:'imposter'}}},dot24Account),false);
assert.equal(implicitAiDayProductCandidate(dot24Item,AI_X_ACCOUNTS[1]),false);
assert.equal(sourceBackedDayShipAnalysis({...dot24Item,originalDesc:'Someone quoted: '+dot24Original},dot24Account),null,
 'Quote or commentary must not stand in for an actual Day announcement');

// A new Day number with unknown future product terminology must reach the
// evidence-only review queue, even when none of today's AI keywords match.
const unseenDayOriginal='Day 26/ We shipped squibble flows with optional threaded reply capabilities and synchronized message envelopes.';
const unseenDayItem={...dot24Item,originalDesc:unseenDayOriginal,extra:{
  aiSignal:{primarySource:dot24Account.source},
  socialPost:{sourceAccount:'thsottiaux',authorRole:dot24Account.role}
}};
assert.equal(aiHasPrimarySubject({title:unseenDayOriginal,extra:unseenDayItem.extra}),false);
assert.equal(implicitAiDayProductCandidate(unseenDayItem,dot24Account),false);
assert.equal(firstPartyTiboDayReviewCandidate(unseenDayItem,dot24Account),true);
assert.equal(sourceBackedResetAnalysis(unseenDayItem,dot24Account),null);
assert.equal(sourceBackedDayShipAnalysis(unseenDayItem,dot24Account),null,
  'First-party numbered Day only admits reviewer work; not an auto-approved publication');
assert.equal(firstPartyTiboDayReviewCandidate(
  {...unseenDayItem,originalDesc:'Retweet: '+unseenDayOriginal},dot24Account),false);
assert.equal(firstPartyTiboDayReviewCandidate(
  {...unseenDayItem,originalDesc:'Day 26/'},dot24Account),false);
assert.equal(firstPartyTiboDayReviewCandidate(
  {...unseenDayItem,originalDesc:unseenDayOriginal.replace('Day 26','Day 101')},dot24Account),false);
assert.equal(firstPartyTiboDayReviewCandidate(
  {...unseenDayItem,extra:{...unseenDayItem.extra,socialPost:{sourceAccount:'fake',authorRole:'employee'}}},dot24Account),false);
assert.equal(firstPartyTiboDayReviewCandidate(
  {...unseenDayItem,extra:{...unseenDayItem.extra,socialPost:{sourceAccount:'thsottiaux',authorRole:'personal'}}},dot24Account),false);
assert.equal(firstPartyTiboDayReviewCandidate(
  {...unseenDayItem,extra:{...unseenDayItem.extra,aiSignal:{primarySource:'openai-devs-x'}}},dot24Account),false);
assert.equal(firstPartyTiboDayReviewCandidate(
  {...unseenDayItem,extra:{...unseenDayItem.extra,socialPost:{sourceAccount:'thsottiaux',authorRole:dot24Account.role,originalState:'absent'}}},dot24Account),false);
assert.equal(firstPartyTiboDayReviewCandidate(unseenDayItem,AI_X_ACCOUNTS[1]),false);
assert.ok(readFileSync('scripts/collect-ai-social.mjs','utf8').includes(
  '|| firstPartyTiboDayReviewCandidate(item,account)'),
  'Actual source Collector must invoke source-scoped review admission before deleting records');


const makeTweet=(username,id,text,date=now-60000)=>({__isTweetResult:'Tweet',rest_id:id,details:{created_at_ms:date,full_text:text},core:{user_results:{result:{core:{screen_name:username},privacy:{protected:false}}}},views:{count:'123'}});
const raw='Day 4/ Codex API steering update is released. GPT-6.1 Sol ultrafast is available.';
const quoted=makeTweet('OpenAIDevs','901','GPT-6.1 Sol ultrafast is rolling out in Codex.');
const tweet={...makeTweet(account.username,'900',raw),quoted_tweet_results:{result:quoted}};
const script=values=>'<script>/* TimelineTimelineItem */ globalThis.__socialMustNotExecute=1;'+values.map((v,i)=>`$R[${i}]=${JSON.stringify(v)};`).join('')+'</script>';
const posts=publicProfilePosts(script([quoted,tweet,tweet,makeTweet('Other','902',raw),makeTweet(account.username,'903',raw,now+10000),makeTweet(account.username,'904',raw,now-8*86400000)]),account,now);
assert.equal(posts.length,1,'owner identity, dedupe, time window and future exclusion');
assert.equal(globalThis.__socialMustNotExecute,undefined,'untrusted scripts are parsed, never executed');
assert.equal(isThinSocialAnnouncement('Today, we are announcing ChatGPT.\nIt is here: https://t.co/test'),true);
assert.equal(isThinSocialAnnouncement('Today we are announcing GPT-6 in ChatGPT, available to all paid users.'),false);
assert.equal(posts[0].extra.socialPost.quoted.username,'OpenAIDevs');
assert.equal(posts[0].publishedAt,published);
const shortReset=(body,{username=account.username,quote=null}={})=>({
  originalDesc:body,extra:{socialPost:{sourceAccount:username,...(quote?{quoted:quote}:{})}},
});
assert.equal(implicitAiResetCandidate(shortReset('Day 6/ Reset'),account),true,'Tibo Day 6 reset post enters evidence analysis');
assert.equal(implicitAiResetCandidate(shortReset('Global reset landing by EOD PST time. Enjoy'),account),true,'explicit time-bound Tibo global reset reply is material without token keyword');
const day10Text='The reports of my reset button being lost are greatly exaggerated\n\nDay 10/ Reset';
const day10Post=publicProfilePosts(script([
  makeTweet(account.username,'2110595484180214059',day10Text),
]),account,now)[0];
assert.equal(tiboDayResetNumber(day10Text),10,'the authoritative Day 10 reset may follow a short preface');
assert.equal(implicitAiResetCandidate(day10Post,account),true,'prefaced first-party Day 10 reset is not excluded as a vague teaser');
const day10Analysis=sourceBackedResetAnalysis(day10Post,account);
assert.equal(day10Analysis.keep,true);
assert.equal(day10Analysis.kind,'quota-update');
assert.equal(day10Analysis.day,10);
assert.ok(day10Analysis.titleZh.includes('Day 10') && day10Analysis.titleZh.includes('等待到账确认'));
assert.ok(day10Analysis.summaryZh.includes('未提供重置已到账的确认'),'Day 10 is an announcement, not proof every account landed');
assert.ok(day10Text.includes(day10Analysis.facts[0].quote) && day10Analysis.facts[0].quote.length>=20,'Day 10 fact must quote a real original-text excerpt without fabricating full-post coverage');
assert.equal(tiboDayResetNumber('Landing within the next 2 hours'),0,'Day 10 ETA reply 2110595554036400151 is not the primary reset announcement');
assert.equal(tiboDayResetNumber('Done and dusted'),0,'follow-up completion language cannot be treated as a separate Day 10 announcement without verified thread binding');
assert.equal(implicitAiResetCandidate(shortReset(day10Text,{username:'someone-else'}),account),false,'another author cannot borrow Tibo Day 10 reset authority');
assert.equal(tiboDayResetNumber('Tibo said Day 10 was probably nice'),0,'a Day number without explicit reset marker is not news');
assert.equal(tiboDayResetNumber('A reset button rumor, no verified release'),0);
const day10Thread=await expandResetAnnouncementThreads([day10Post],account,async url=>{
  assert.equal(url,day10Post.url,'only fetch the verified Day10 primary thread');
  return script([makeTweet(account.username,day10Post.postId,day10Text)]);
},now);
assert.equal(day10Thread.checked,1,'prefaced Day10 announcement is eligible for bounded same-author thread completion checks');
assert.equal(day10Thread.failures,0);
const day8Post=publicProfilePosts(script([makeTweet(account.username,'2109812216212099456','Day 8/ Reset')]),account,now)[0];
const day8Reply=publicProfilePosts(script([makeTweet(account.username,'2109812360596865224','Global reset landing by EOD PST time. Enjoy')]),account,now)[0];
const day8Rule=sourceBackedResetAnalysis(day8Post,account);
const replyRule=sourceBackedResetAnalysis(day8Reply,account);
assert.equal(day8Rule.keep,true,'source-backed Day 8 resets recover from model keep=false');
assert.equal(day8Rule.kind,'quota-update');
assert.equal(day8Rule.day,8);
assert.ok(day8Rule.titleZh.includes('Day 8'));
assert.ok(day8Rule.summaryZh.includes('未提供重置已到账的确认'),'announced is not propagated');
assert.equal(day8Rule.facts[0].quote,'Day 8/ Reset','no invented source evidence');
assert.equal(replyRule.keep,true);
assert.ok(replyRule.titleZh.includes('预计') && replyRule.summaryZh.includes('不是已完成确认'));
assert.equal(replyRule.effectiveTime,'','original says EOD without proof of rollout');
assert.equal(replyRule.facts[0].quote,'Global reset landing by EOD PST time. Enjoy');
const joined=await expandResetAnnouncementThreads([day8Post],account,async url=>{
  assert.equal(url,day8Post.url,'fetch only a verified first-party seed URL');
  return script([makeTweet(account.username,day8Post.postId,'Day 8/ Reset',now-60000),
    makeTweet(account.username,day8Reply.postId,'Global reset landing by EOD PST time. Enjoy',now-30000),
    makeTweet('Other', '2109812360596865225','Not an author post',now-25000)]);
},now);
assert.deepEqual({checked:joined.checked,failures:joined.failures},{checked:1,failures:0});
assert.deepEqual(joined.posts.map(p=>p.postId),[day8Reply.postId,day8Post.postId],
  'thread recovers same-author reply without admitting unrelated accounts');
const threadFailure=await expandResetAnnouncementThreads([day8Post],account,async()=>{throw Error('x_timeout')},now);
assert.equal(threadFailure.failures,1);
assert.deepEqual(threadFailure.posts.map(p=>p.postId),[day8Post.postId],
  'thread failure preserves verified primary and records partial coverage');
assert.equal(sourceBackedResetAnalysis({...day8Post,originalDesc:'The day we reach perfection it will be resets from there onwards'},account),null,
  'jokes must never be promoted to a factual quota reset');
assert.equal(sourceBackedResetAnalysis(day8Post,AI_X_ACCOUNTS[1]),null,'no authority from another account');
const confirmedDay6={
  ...day8Post,id:account.source+':2109132167112782291',
  originalDesc:'Put the reset in the bag. All propagated.',
  extra:{...day8Post.extra,socialPost:{...day8Post.extra.socialPost,
    postId:'2109132167112782291',quoted:{username:'thsottiaux',
      text:'Global reset by EOD. May the tokens do good things for you.',
      url:'https://x.com/thsottiaux/status/2109045392684032299'}}},
};
const confirmation=sourceBackedResetAnalysis(confirmedDay6,account);
assert.equal(confirmation.keep,true);
assert.ok(confirmation.titleZh.includes('已全部推送'));
assert.equal(confirmation.facts[0].quote,confirmedDay6.originalDesc);
assert.equal(sourceBackedResetAnalysis({
  ...confirmedDay6,extra:{...confirmedDay6.extra,
    socialPost:{...confirmedDay6.extra.socialPost,quoted:{...confirmedDay6.extra.socialPost.quoted,username:'other'}}},
},account),null,'never treat unrelated quote as proof of successful reset');
// Day21 verified original: "today is a reset" is an explicit author's
// announcement, but contains NO completion proof or account eligibility.
// The prior narrow "reset day today" matcher silently discarded this post.
const day21Text='Day 21/ Wonder what happens the remaining seven days. But today is a reset.';
const day21Post=publicProfilePosts(script([
  makeTweet(account.username,'2114588174249071102',day21Text),
]),account,now)[0];
assert.equal(tiboDayResetNumber(day21Text),0,
  'Day21 colloquial syntax must not widen canonical Day N/ Reset syntax');
assert.equal(tiboDayResetPreviewNumber(day21Text),21);
assert.equal(implicitAiResetCandidate(day21Post,account),true);
const day21Analysis=sourceBackedResetAnalysis(day21Post,account);
assert.equal(day21Analysis?.keep,true);
assert.equal(day21Analysis.day,21);
assert.equal(day21Analysis.kind,'quota-update');
assert.match(day21Analysis.titleZh,/Day 21.*重置/);
assert.match(day21Analysis.summaryZh,/不是推送已经完成/);
assert.ok(!day21Analysis.summaryZh.includes('Daybreak Blue'),
  'a Day21 post may not inherit an unrelated Day17 detail');
assert.equal(day21Analysis.facts[0].quote,day21Text);
for(const notAnAnnouncement of [
  'Day 21/ Wonder what happens tomorrow. But today is not a reset.',
  'Day 21/ Today is a reset? Just kidding.',
  'Day 21/ Today is a reset of my calendar.',
  'Day 21/ I wonder what happens the remaining seven days.',
])assert.equal(tiboDayResetPreviewNumber(notAnAnnouncement),0,
  'generic diary and negated, speculative or non-quota reset text are not official reset announcements');
assert.equal(sourceBackedResetAnalysis({...day21Post,
  extra:{...day21Post.extra,socialPost:{...day21Post.extra.socialPost,sourceAccount:'imposter'}}},account),null,
  'a forged source identity cannot trigger a reset headline');
// Day20 first-party evidence: a short Day notice is not an arrival proof;
// only a verified same-author quoted ETA permits the later propagation claim.
const day20Text='Day 20/ Rest and reset';
const day20Post=publicProfilePosts(script([
  makeTweet(account.username,'2114200152701575656',day20Text),
]),account,now)[0];
assert.equal(tiboDayResetNumber(day20Text),0,'legacy explicit Reset syntax stays narrow');
assert.equal(implicitAiResetCandidate(day20Post,account),true);
const day20Analysis=sourceBackedResetAnalysis(day20Post,account);
assert.equal(day20Analysis.keep,true);
assert.equal(day20Analysis.kind,'quota-update');
assert.equal(day20Analysis.day,20);
assert.match(day20Analysis.titleZh,/Day 20.*重置/);
assert.match(day20Analysis.summaryZh,/没有宣告本轮已全部推送/);
assert.equal(day20Analysis.facts[0].quote,day20Text);
const day20Eta=makeTweet(account.username,'2114200291319124163','By midnight PST',now-120000);
const day20Completion=publicProfilePosts(script([{
  ...makeTweet(account.username,'2114237083652882932','It is all propagated. Enjoy some mad codexing tomorrow. Fun week ahead too. https://t.co/qOrzwSeIZZ',now-30000),
  quoted_tweet_results:{result:day20Eta},
}]),account,now)[0];
assert.equal(day20Completion.extra.socialPost.quoted?.username,'thsottiaux');
assert.equal(day20Completion.extra.socialPost.quoted?.url,
  'https://x.com/thsottiaux/status/2114200291319124163');
const done20=sourceBackedResetAnalysis(day20Completion,account);
assert.equal(done20.keep,true);
assert.match(done20.titleZh,/已完成/);
assert.match(done20.summaryZh,/作者.*声明/);
assert.match(done20.summaryZh,/不证明具体到账时刻/);
assert.equal(done20.facts[0].quote,'It is all propagated. Enjoy some mad codexing tomorrow. Fun week ahead too. https://t.co/qOrzwSeIZZ');
assert.equal(done20.day,undefined,'do not borrow Day20 from unrelated context');
for(const wrongQuote of [
  {...day20Completion.extra.socialPost.quoted,username:'other-author'},
  {...day20Completion.extra.socialPost.quoted,url:'https://example.org/status/2114200291319124163'},
  {...day20Completion.extra.socialPost.quoted,text:'By tomorrow morning'},
  {...day20Completion.extra.socialPost.quoted,url:undefined},
]) {
  const altered={...day20Completion,extra:{...day20Completion.extra,
    socialPost:{...day20Completion.extra.socialPost,quoted:wrongQuote}}};
  assert.equal(sourceBackedResetAnalysis(altered,account),null,
    'unverified Day20 quote cannot authorize a completion claim');
}
assert.equal(sourceBackedResetAnalysis({...day20Post,
  extra:{...day20Post.extra,socialPost:{...day20Post.extra.socialPost,sourceAccount:'other'}}},account),null);
for(const vague of ['Day 20/ Rest','Day 20/ And reset maybe','Day 20/ No reset',
  'Day 20/ Rest and reset plans','It is all propagated']) {
  assert.equal(implicitAiResetCandidate(shortReset(vague),account),false,
    'no implied reset or completion from unverified vague text');
}
assert.equal(implicitAiResetCandidate(shortReset('Global reset by EOD. May the tokens do good things for you.'),account),true,'token reset announcement can be analyzed without an AI brand token');
assert.equal(implicitAiResetCandidate(shortReset('Put the reset in the bag. All propagated.',{quote:{username:account.username,text:'Global reset by EOD. May the tokens do good things for you.'}}),account),true,'same-author source-linked confirmation is eligible');
assert.equal(implicitAiResetCandidate(shortReset('Pro users, would you rather have'),account),false,'incomplete social poll is not a factual announcement');
assert.equal(implicitAiResetCandidate(shortReset('The day we reach perfection it will be resets from there onwards',{quote:{username:account.username,text:'Day 6/ Reset'}}),account),false,'vague commentary is not an evidence-grounded update');
assert.equal(implicitAiResetCandidate(shortReset('Blinked and it’s already Saturday'),account),false,'personal chatter remains filtered');
assert.equal(implicitAiResetCandidate(shortReset('Day 6/ Reset',{username:'imposter'}),account),false,'verified author identity is required');
assert.equal(implicitAiResetCandidate(shortReset('Day 6/ Reset'),AI_X_ACCOUNTS[1]),false,'not a blanket allowance for official accounts');
assert.equal(implicitAiResetCandidate(shortReset('Put the reset in the bag. All propagated.',{quote:{username:'OtherAccount',text:'Global reset by EOD. May the tokens do good things for you.'}}),account),false,'third-party quoted assertion must not be treated as author confirmation');
assert.throws(()=>publicProfilePosts('<html>Login required</html>',account,now),/structure_changed/);
const long={...tweet,rest_id:'905',note_tweet:{note_tweet_results:{result:{text:raw+' Complete long post.'}}}};
assert.ok(publicProfilePosts(script([long]),account,now)[0].desc.endsWith('Complete long post.'));
const row={id:posts[0].id,keep:true,kind:'product-update',titleZh:'Tibo · Day 4：Codex 操控更新',summaryZh:'Tibo 表示 Codex 更新操控能力，GPT-6.1 Sol ultrafast 已推出。',facts:[{text:'操控能力已更新',quote:'Codex API steering update is released.'}]};
const checked=validateSocialAnalysis([row],posts).get(row.id);
assert.equal(checked.day,4,'Day comes from original text, not model inference');
assert.equal(validateSocialAnalysis([{...row,facts:[{text:'操控能力已更新',evidenceId:'p1'}]}],posts).get(row.id).facts[0].quote,raw,'evidence ID resolves to source text, never model-generated quotation');
assert.throws(()=>validateSocialAnalysis([{...row,facts:[{text:'Missing source',evidenceId:'p999'}]}],posts),/evidence/);
assert.throws(()=>validateSocialAnalysis([],posts),/shape/);
assert.throws(()=>validateSocialAnalysis([{...row,id:'unknown'}],posts),/identity/);
assert.throws(()=>validateSocialAnalysis([{...row,facts:[{text:'Reset everyone',quote:'A new reset for all accounts'}]}],posts),/evidence/);
assert.throws(()=>validateSocialAnalysis([{...row,titleZh:'Claude俳句 5.5'}],posts),/terms/);
assert.throws(()=>validateSocialAnalysis([{...row,summaryZh:'Anthropic 员工 Tibo 发布了更新'}],posts),/attribution/);
assert.throws(()=>validateSocialAnalysis([{...row,summaryZh:'OpenAI 工程师 Tibo 发布了更新'}],posts),/attribution/);
assert.throws(()=>validateSocialAnalysis([{...row,facts:[{text:'Quoted update',quote:'GPT-6.1 Sol ultrafast is rolling out in Codex.'}]}],posts),/primary_evidence/);
assert.throws(()=>validateSocialAnalysis([{...row,titleZh:'Day 3 update'}],posts),/day_context/);
assert.equal(validateSocialAnalysis([{id:row.id,keep:false}],posts).get(row.id).keep,false);
assert.throws(()=>validateSocialAnalysis([{id:row.id,keep:false,reason:'GPT-6 is not recognized as a known product'}],posts),/knowledge_substitution/,'training knowledge cannot overrule a current original');
assert.equal(socialContentHash(posts[0]),socialContentHash({...posts[0],displayMetric:{kind:'views',value:999}}),'changing popularity does not repeatedly charge AI');
assert.notEqual(socialContentHash(posts[0]),socialContentHash({...posts[0],originalDesc:raw+' Correction.'}),'changed original is reprocessed');
const item={...posts[0],extra:{...posts[0].extra,aiAnalysis:{state:'evidence-grounded',model:'test',processedAt:new Date(now-1000).toISOString(),kind:checked.kind,lane:'building',facts:checked.facts,day:999,locales:{'zh-CN':{title:row.titleZh,desc:row.summaryZh}}}}};
const payload={schemaVersion:1,generatedAt:new Date(now-500).toISOString(),feeds:[{source:account.source,status:'ok',lastSuccessfulAt:new Date(now-1000).toISOString()}],data:[item]};
const snapshot=validateSocialSnapshot(payload,now);
assert.equal(snapshot.data[0].extra.aiAnalysis.day,4);
assert.equal(snapshot.continuous,true);
assert.equal(snapshot.feeds[0].updateTime,payload.feeds[0].lastSuccessfulAt);
// The public Gist CDN caches raw files for five minutes. A shared two-minute
// URL bucket plus matching memory TTL bounds social update delay without
// hammering the origin on every user-driven "cache=false" refresh.
const gistSnapshotUrl='https://gist.githubusercontent.com/example/0123456789abcdef/raw/ai-social.json';
const gistReads=[];
const gistFetcher=async url=>{
  gistReads.push(String(url));
  return {ok:true,headers:{get:()=>null},text:async()=>JSON.stringify(payload)};
};
const gistEnv={AI_SOCIAL_FEED_URL:gistSnapshotUrl};
const gistFirst=await loadAiSocial(gistFetcher,gistEnv);
const gistSecond=await loadAiSocial(gistFetcher,gistEnv);
assert.equal(gistReads.length,1,'warm social snapshot should avoid duplicate Gist reads');
assert.equal(gistFirst.data.length,gistSecond.data.length);
const gistBucket=new URL(gistReads[0]).searchParams.get('_social_snapshot_bucket');
assert.ok(/^\d+$/.test(gistBucket||''),'Gist raw requests must rotate a bounded CDN cache key');
assert.ok(Math.abs(Number(gistBucket)-Math.floor(Date.now()/120000))<=1);
assert.equal(new URL(gistReads[0]).origin,'https://gist.githubusercontent.com');
await loadAiSocial(gistFetcher,gistEnv,{force:true});
assert.equal(gistReads.length,2,'explicit refresh bypasses only the memory cache');
assert.equal(new URL(gistReads[1]).searchParams.get('_social_snapshot_bucket'),gistBucket,
  'public cache=false cannot create one unique CDN key per reader request');
const originalNow=Date.now;
try {
  const elapsedAt=originalNow()+120001;
  Date.now=()=>elapsedAt;
  await loadAiSocial(gistFetcher,gistEnv);
  assert.equal(gistReads.length,3,'normal requests refresh at two minutes rather than five');
  assert.notEqual(new URL(gistReads[2]).searchParams.get('_social_snapshot_bucket'),gistBucket,
    'refresh moves to one fresh CDN key after the bounded time window');
} finally {
  Date.now=originalNow;
}
const otherSnapshotUrls=[];
const otherFetcher=async url=>{
  otherSnapshotUrls.push(String(url));
  return {ok:true,headers:{get:()=>null},text:async()=>JSON.stringify(payload)};
};
await loadAiSocial(otherFetcher,{AI_SOCIAL_FEED_URL:'https://example.test/public-social.json'});
assert.equal(otherSnapshotUrls[0],'https://example.test/public-social.json',
  'non-Gist snapshot providers retain their exact URL');
const gistFailure=await loadAiSocial(async()=>{throw Error('unavailable')},gistEnv,{force:true});
assert.equal(gistFailure.continuous,false,'upstream failure must not claim healthy continuous feed');
const partialThread=validateSocialSnapshot({...payload,feeds:[{
  ...payload.feeds[0],coverage:'public-profile-window;thread-partial',
  threadStatus:'partial',threadChecked:1,threadFailures:1,
}]},now);
assert.equal(partialThread.feeds[0].status,'ok','verified profile data remains available when replies time out');
assert.equal(partialThread.feeds[0].threadStatus,'partial','do not claim complete reply coverage');
assert.equal(partialThread.feeds[0].threadFailures,1);
assert.equal(partialThread.feeds[0].coverage,'public-profile-window;thread-partial');
assert.equal(validateSocialSnapshot({...payload,data:[{...item,url:'https://x.com/Other/status/900'}]},now).data.length,0);
assert.equal(validateSocialSnapshot({...payload,data:[{...item,publishedAt:new Date(now+1000).toISOString()}]},now).data.length,0);
assert.equal(validateSocialSnapshot({...payload,data:[{...item,extra:{...item.extra,aiAnalysis:{...item.extra.aiAnalysis,facts:[{text:'Invented',quote:'Not in the original'}]}}}]},now).data.length,0);
assert.equal(validateSocialSnapshot({...payload,data:[{...item,extra:{...item.extra,aiAnalysis:{...item.extra.aiAnalysis,locales:{'zh-CN':{title:row.titleZh,desc:'Anthropic员工Tibo发布更新'}}}}}]},now).data.length,0);
const stale=validateSocialSnapshot({...payload,feeds:[{source:account.source,status:'ok',lastSuccessfulAt:new Date(now-31*60000).toISOString()}]},now);
assert.equal(stale.continuous,false);assert.equal(stale.data[0].extra.intake.stale,true);
assert.equal(stale.feeds.find(f=>f.source===account.source).freshnessState,'stale');
assert.ok(stale.feeds.find(f=>f.source===account.source).lastSuccessAgeSeconds>=31*60);
assert.equal(stale.collector.sourceParserVersion,'unknown','legacy collector metadata must be honest');
const versioned=validateSocialSnapshot({...payload,collector:{sourceParserVersion:'relay-timeline-literal-v1',sourceParserSha256:'a'.repeat(64),sourceShaAttested:true,collectorSourceSha:'b'.repeat(40)}},now);
assert.equal(versioned.collector.sourceParserVersion,'relay-timeline-literal-v1');
assert.equal(versioned.collector.sourceParserSha256,'a'.repeat(64));
assert.equal(versioned.collector.sourceShaAttested,false,'snapshot cannot self-attest its Git provenance');
assert.equal(versioned.collector.collectorSourceSha,null);
assert.equal(versioned.collector.collectionHealth.healthy,1);
const untrustedVersion=validateSocialSnapshot({...payload,collector:{sourceParserVersion:'secret\\npath',sourceParserSha256:'bad'}},now);
assert.equal(untrustedVersion.collector.sourceParserVersion,'unknown');
assert.equal(untrustedVersion.collector.sourceParserSha256,null);
assert.equal(aiBoardEvidence(stale.data[0],{now,feeds:stale.feeds}).eligible,false);
const failed=validateSocialSnapshot({...payload,feeds:[{...payload.feeds[0],status:'failed'}]},now);
assert.equal(failed.continuous,false);assert.equal(failed.data[0].extra.intake.stale,true);
assert.equal(failed.feeds.find(f=>f.source===account.source).freshnessState,'failed');
assert.equal(failed.collector.collectionHealth.failed,1);
assert.equal(applyReviewedTranslation(snapshot.data[0],'zh-CN').title,row.titleZh);
const legacySnapshotPost=(postId,originalDesc,legacyTitle,quote)=>({
  ...item,id:account.source+':'+postId,postId,
  url:'https://x.com/'+account.username+'/status/'+postId,
  originalDesc,originalTitle:originalDesc,
  extra:{...item.extra,socialPost:{...item.extra.socialPost,postId},
    aiAnalysis:{...item.extra.aiAnalysis,day:undefined,
      facts:[{text:'Source-backed announcement',quote}],
      locales:{'zh-CN':{title:legacyTitle,desc:'Tibo 发布的内容以所引用的原始公告为准。'}}}},
});
const historicalTitles=validateSocialSnapshot({...payload,data:[
  legacySnapshotPost('910','Day 7/ We have increased default context length for GPT-6.1 Sol to 500k when used through Codex & Work, up from 272k or an ~ 80% increase.',
    'Tibo · Day 7：Tibo 宣布 GPT-6.1 Sol 默认上下文长度提升至 500k（Codex & Work）',
    'We have increased default context length for GPT-6.1 Sol to 500k when used through Codex & Work'),
  legacySnapshotPost('911','Global reset by EOD. May the tokens do good things for you.',
    'Tibo：OpenAI 员工 Tibo 宣布今日结束前进行全球 token 重置',
    'Global reset by EOD. May the tokens do good things for you.'),
]},now);
assert.deepEqual(historicalTitles.data.map(post=>applyReviewedTranslation(post,'zh-CN').title),[
  'Tibo · Day 7：GPT-6.1 Sol 默认上下文升至 500k（Codex & Work）',
  'Tibo：全球 Token 重置计划于当日结束前完成',
],'historical source-backed titles must be corrected at shared snapshot validation, before any API renders them');
assert.equal(historicalTitles.data[0].originalDesc.startsWith('Day 7/'),true,'original English evidence stays intact');

assert.equal(applyReviewedTranslation(snapshot.data[0],'en').title,raw);
assert.equal(aiSourceRole('ai-author-thsottiaux'),'author');assert.equal(aiSourceRole('openai-devs-x'),'official');
const releasing='Day 4/ '+('We have improved steering to react immediately. ').repeat(3)+'Also releasing GPT-6.1 Sol ultrafast.';
const releasingPost={...item,title:releasing,originalTitle:releasing,desc:releasing,originalDesc:releasing,extra:{...item.extra,aiAnalysis:{...item.extra.aiAnalysis,facts:[{text:'发布新版',quote:'Also releasing GPT-6.1 Sol ultrafast.'}]}}};
const releasingValidated=validateSocialSnapshot({...payload,data:[releasingPost]},now).data[0];
assert.ok(aiBoardEvidence(releasingValidated,{now,feeds:snapshot.feeds}).reasons.some(r=>r.code==='release'),'releasing in a long primary post is a release signal, not freshness alone');
const day3={...snapshot.data[0],id:'previous',title:'Day 3/ Codex API update is released',originalTitle:'Day 3/ Codex API update is released',publishedAt:new Date(now-2*86400000).toISOString(),extra:{...snapshot.data[0].extra,aiAnalysis:{...snapshot.data[0].extra.aiAnalysis,day:3}}};
const board=buildAiBoard([day3,snapshot.data[0]],{now,feeds:snapshot.feeds,limit:12});
const boardItems=board.flatMap(group=>group.items);
assert.ok(boardItems.some(r=>r.item.id===item.id),'newest checked Day update is admitted');
assert.ok(!boardItems.some(r=>r.item.id==='previous'),'old Day edition leaves highlights, not archive');
let calls=0,fail=false;const fetcher=async()=>{calls++;if(fail)throw Error('offline');return {ok:true,headers:{get:()=>null},text:async()=>JSON.stringify(payload)};};
const env={AI_SOCIAL_FEED_URL:'https://example.test/feed.json'};
await Promise.all([loadAiSocial(fetcher,env),loadAiSocial(fetcher,env)]);assert.equal(calls,1,'concurrent readers share a publication request');
await loadAiSocial(fetcher,env);assert.equal(calls,1,'cached publication');
fail=true;const retained=await loadAiSocial(fetcher,env,{force:true});assert.equal(retained.continuous,false);assert.equal(retained.data[0].extra.intake.stale,true);assert.equal(retained.data[0].publishedAt,published);
fail=false;let body,status;await handleAiSocial({req:{method:'GET',query:{type:'thsottiaux',locale:'zh-CN',cache:'false'}},res:{setHeader(){},status(v){status=v;return this;},json(v){body=v;}},pathValue:'ai-x-updates',fetchImpl:fetcher,env});
assert.equal(status,200);assert.equal(body.type,'Tibo');assert.equal(body.feeds.length,1);assert.equal(body.data[0].title,row.titleZh);assert.equal(body.data[0].rank,1);assert.ok(body.params.type.type.openaidevs);
await handleAiSocial({req:{method:'GET',query:{type:'Unlisted'}},res:{setHeader(){},status(v){status=v;return this;},json(){}},pathValue:'ai-x-updates',env});assert.equal(status,400);
assert.equal(AI_X_OPTIONS.length,AI_X_ACCOUNTS.length+1);
assert.deepEqual(getSourceVariantOptions('ai-x-updates').map(o=>({value:o.value,label:o.label})),AI_X_OPTIONS,'build-compatible projection matches the registered identities');
assert.deepEqual(getSourceVariantOptions('ai-bluesky-updates').map(o=>({value:o.value,label:o.label})),AI_BLUESKY_OPTIONS);
const b=AI_BLUESKY_ACCOUNTS[0],uri=`at://${b.did}/app.bsky.feed.post/abc123`,post={uri,cid:'cid-one',author:{did:b.did,handle:b.username},record:{$type:'app.bsky.feed.post',text:'Claude Haiku 5.5 is released. Useful AI model update.',createdAt:published},likeCount:24};
const bPosts=projectBlueskyFeed({feed:[{post},{post},{post:{...post,author:{did:'did:plc:imposter',handle:b.username}}},{post,reason:{$type:'repost'}}]},b,now);
assert.equal(bPosts.length,1,'fixed DID wins over a copied handle; reposts excluded');
assert.equal(bPosts[0].displayMetric.kind,'likes');
assert.equal(projectBlueskyFeed({feed:[{post:{...post,record:{...post.record,reply:{root:{uri:'at://did:plc:other/app.bsky.feed.post/abc'},parent:{uri}}}},reply:{parent:post}}]},b,now).length,0,'unrelated replies do not enter person monitoring');
const child={...post,uri:uri+'c',record:{...post.record,text:'Claude Haiku 5.5 AI evaluation: here is the coding benchmark.',reply:{root:{uri},parent:{uri}}}};
const threadPosts=projectBlueskyFeed({feed:[{post},{post:child,reply:{parent:post}}]},b,now);
assert.equal(threadPosts.length,2);assert.equal(mergeAiSocialThreads(threadPosts).length,1,'explicit self-authored thread is one reading event');
assert.equal(mergeAiSocialThreads([...threadPosts,{...bPosts[0],id:'unrelated',url:bPosts[0].url+'x',extra:{...bPosts[0].extra,socialPost:{...bPosts[0].extra.socialPost,threadRoot:uri+'x'}}}]).length,2,'similar titles alone never merge threads');
const bRow={id:bPosts[0].id,keep:true,kind:'discussion',titleZh:'Simon Willison：Claude Haiku 5.5 发布观察',summaryZh:'Simon Willison 分享 Claude Haiku 5.5 的发布信息。',facts:[{text:'Claude Haiku 5.5 发布',evidenceId:'p1'}]};
const bAnalysis=validateSocialAnalysis([bRow],bPosts).get(bRow.id);
const bItem={...bPosts[0],extra:{...bPosts[0].extra,aiAnalysis:{state:'evidence-grounded',kind:bAnalysis.kind,lane:'discussion',model:'test',processedAt:new Date(now-1000).toISOString(),facts:bAnalysis.facts,locales:{'zh-CN':{title:bRow.titleZh,desc:bRow.summaryZh}}}}};
const mixed={...payload,data:[item,bItem],feeds:[...payload.feeds,{source:b.source,status:'ok',lastSuccessfulAt:published}]};
assert.equal(validateSocialSnapshot(mixed,now).data.length,2);
assert.equal(validateSocialSnapshot(mixed,now).data[1].extra.socialPost.threadRoot,uri);
assert.equal(evaluateAiQuality(bItem,{now}).eligible,true);
assert.equal(evaluateAiQuality({...bItem,extra:{...bItem.extra,aiAnalysis:null}},{now}).eligible,false,'real monitored posts still require AI acceptance');
const legacy={...bItem,extra:{...bItem.extra,aiAnalysis:null,intake:{transport:'public-bluesky'}}};
assert.equal(evaluateAiQuality(legacy,{now}).eligible,true,'native validated Bluesky input is not mistaken for pending X processing');
const mixedFetch=async()=>({ok:true,headers:{get:()=>null},text:async()=>JSON.stringify(mixed)});
await handleAiSocial({req:{method:'GET',query:{type:b.username,locale:'zh-CN'}},res:{setHeader(){},status(v){status=v;return this;},json(v){body=v;}},pathValue:'ai-bluesky-updates',fetchImpl:mixedFetch,env});
assert.equal(body.name,'ai-bluesky-updates');assert.equal(body.data.length,1);assert.equal(body.data[0].title,bRow.titleZh);assert.equal(body.feeds.length,1);
await handleAiSocial({req:{method:'GET',query:{type:'all'}},res:{setHeader(){},status(v){status=v;return this;},json(v){body=v;}},pathValue:'ai-x-updates',fetchImpl:mixedFetch,env});
assert.equal(body.data.length,1,'X all cannot leak Bluesky posts');
const original=await checkBlueskyOriginal(bPosts[0],b,async()=>({ok:true,text:async()=>JSON.stringify({thread:{$type:'app.bsky.feed.defs#threadViewPost',post}})}));
assert.equal(original.state,'present');
const absent=await checkBlueskyOriginal(bPosts[0],b,async()=>({ok:true,text:async()=>JSON.stringify({thread:{$type:'app.bsky.feed.defs#notFoundPost',uri}})}));assert.equal(absent.state,'absent');
const unavailable=await checkBlueskyOriginal(bPosts[0],b,async()=>{throw Error('network');});assert.equal(unavailable.state,'unknown');
const lifecycle={};assert.equal(updateOriginalState(lifecycle,absent,published),false);assert.equal(updateOriginalState(lifecycle,unavailable,new Date(now).toISOString()),false);assert.equal(updateOriginalState(lifecycle,absent,new Date(now+5*60000).toISOString()),true,'two direct confirmations separated by five minutes');
assert.equal(updateOriginalState(lifecycle,original,new Date(now+6*60000).toISOString()),false);assert.equal(lifecycle.withdrawnAt,undefined,'restored original resets withdrawal');
const observation={},at=new Date(now).toISOString();recordObservation(observation,{at,feeds:[{source:b.source,status:'ok',lastAttemptAt:at,lastSuccessfulAt:at}],published:1});
assert.equal(observationReport(observation.observation,now).complete,false,'one successful run cannot satisfy seven-day acceptance');
const at2=new Date(now+3600000).toISOString();recordObservation(observation,{at:at2,feeds:[{source:b.source,status:'ok',lastAttemptAt:at2,lastSuccessfulAt:at2}],published:1});assert.equal(observation.observation.accounts[b.source].stableStartedAt,at2,'a long outage restarts the stability window');

const pendingItem={...posts[0],id:'pending-retained',publishedAt:new Date(now-2*86400000).toISOString()};
// Semantic counterexamples: citations can be exact while the generated claim is wrong.
const qualityPost=(text,quotedContext)=>({...posts[0],originalDesc:text,
  extra:{...posts[0].extra,socialPost:{...posts[0].extra.socialPost,quoted:quotedContext}}});
const qualityRow=(text,changes={})=>({...row,kind:'quota-update',titleZh:'Tibo：重置动态',
  summaryZh:'Tibo 公告一项重置动态，具体范围以原帖为准。',audience:'',
  facts:[{text:'作者发布重置动态',quote:text}],...changes});
const noScopeText='Global reset by EOD. May the tokens do good things for you.';
const noScopePost=qualityPost(noScopeText);
const noScopeRow=qualityRow(noScopeText);
assert.equal(validateSocialAnalysis([noScopeRow],[noScopePost]).get(row.id).audience,'');
assert.throws(()=>validateSocialAnalysis([{...noScopeRow,audience:'ChatGPT 及 Codex 用户'}],[noScopePost]),/audience_scope/,'account affiliation cannot invent reset eligibility');
assert.throws(()=>validateSocialAnalysis([{...noScopeRow,titleZh:'Tibo：Codex 全账户重置'}],[noScopePost]),/audience_scope/,'unsupported product in a headline is also a scope claim');
const paidText='Codex paid accounts received a banked reset.';
assert.equal(validateSocialAnalysis([qualityRow(paidText,{audience:'Codex 付费账户'})],[qualityPost(paidText)]).size,1,'explicit paid scope remains accepted');
assert.throws(()=>validateSocialAnalysis([qualityRow(paidText,{audience:'Codex 免费账户'})],[qualityPost(paidText)]),/audience_scope/,'paid scope must not turn into free eligibility');
assert.throws(()=>validateSocialAnalysis([qualityRow(paidText,{audience:'Codex Pro账户'})],[qualityPost(paidText)]),/audience_scope/,'paid does not prove a specific plan');
const confirmationText='Confirmed reset landed.';
const inheritedRow=qualityRow(confirmationText,{audience:'Codex 付费账户'});
assert.equal(validateSocialAnalysis([inheritedRow],[qualityPost(confirmationText,{username:account.username,text:paidText})]).size,1,'same-author confirmation can retain the quoted scope');
assert.throws(()=>validateSocialAnalysis([inheritedRow],[qualityPost(confirmationText,{username:'Other',text:paidText})]),/audience_scope/,'third-party context cannot define eligibility');
const usersText='Codex and ChatGPT Work reached 40M active users. A banked reset is available for paid accounts.';
const usersPost=qualityPost(usersText),usersRow=qualityRow(usersText,{kind:'product-update',
  titleZh:'Tibo：活跃用户达4000万，付费账户获得预存重置',
  summaryZh:'Codex 和 ChatGPT Work 活跃用户达4000万。',facts:[{text:'活跃用户达4000万',quote:usersText}]});
assert.equal(validateSocialAnalysis([usersRow],[usersPost]).size,1);
assert.throws(()=>validateSocialAnalysis([{...usersRow,titleZh:'Tibo：日活4000万'}],[usersPost]),/statistics_period/,'active users does not imply daily');
assert.throws(()=>validateSocialAnalysis([{...usersRow,facts:[{text:'日活4000万',quote:usersText}]}],[usersPost]),/statistics_period/,'individual facts also protect the statistical period');
assert.equal(validateSocialAnalysis([{...usersRow,titleZh:'Tibo：日活4000万',facts:[{text:'日活4000万',quote:'Codex reached 40M daily active users.'}]}],[qualityPost('Codex reached 40M daily active users.')]).size,1,'actual daily source evidence is allowed');
assert.throws(()=>validateSocialAnalysis([{...usersRow,summaryZh:'已加载银行重置'}],[usersPost]),/terms/,'banked reset is not banking');
const composerText='Now in beta: composer predictions in Codex for Pro users. Suggests your next message.';
const composerRow=qualityRow(composerText,{kind:'product-update',titleZh:'Tibo：Composer predictions 开始测试',summaryZh:'Codex Pro 用户可测试消息预测。'});
assert.equal(validateSocialAnalysis([composerRow],[qualityPost(composerText)]).size,1);
assert.throws(()=>validateSocialAnalysis([{...composerRow,facts:[{text:'作曲预测开始测试',quote:composerText}]}],[qualityPost(composerText)]),/terms/,'feature terminology is protected in facts too');
const badScopeSnapshot={...item,originalDesc:noScopeText,extra:{...item.extra,socialPost:{...item.extra.socialPost,quoted:undefined},
  aiAnalysis:{...item.extra.aiAnalysis,kind:'quota-update',audience:'ChatGPT 及 Codex 用户',
    facts:noScopeRow.facts,locales:{'zh-CN':{title:noScopeRow.titleZh,desc:noScopeRow.summaryZh}}}}};
assert.equal(validateSocialSnapshot({...payload,data:[badScopeSnapshot]},now).data.length,0,'readers withhold semantically invalid old snapshots');
const cachedBadItem={...noScopePost,publishedAt:published};
const retainedCache={[cachedBadItem.id]:{item:cachedBadItem,hash:socialContentHash(cachedBadItem),analysis:{...noScopeRow,audience:'ChatGPT 及 Codex 用户'},nextAnalyzeAt:0}};
const cacheOptions={now,eligibleSources:new Set([account.source]),contentHash:socialContentHash,validate:validateSocialAnalysis};
assert.equal(revalidateSocialAnalysisCache(retainedCache,cacheOptions),1,'invalid retained analysis is revisited without profile rediscovery');
assert.equal(selectSocialAnalysisQueue([],retainedCache,cacheOptions).length,1,'invalid old cache reaches bounded retry queue');
retainedCache[cachedBadItem.id].nextAnalyzeAt=now+900000;
assert.equal(revalidateSocialAnalysisCache(retainedCache,cacheOptions),0,'pending processing backoff is not reset every run');
assert.equal(selectSocialAnalysisQueue([],retainedCache,cacheOptions).length,0);
retainedCache[cachedBadItem.id].analysis=noScopeRow;
assert.equal(revalidateSocialAnalysisCache(retainedCache,cacheOptions),0,'valid unchanged analyses do not cause repeated AI work');
const pendingRow={item:pendingItem,analysis:null,hash:socialContentHash(pendingItem),nextAnalyzeAt:0,analysisFailures:0};
const knownSources=new Set([account.source]);
const selectQueue=(discovered,records)=>selectSocialAnalysisQueue(discovered,records,{now,limit:24,reserved:8,eligibleSources:knownSources,contentHash:socialContentHash});
assert.deepEqual(selectQueue([],{[pendingItem.id]:pendingRow}).map(item=>item.id),[pendingItem.id],'older verified post must retry after leaving limited profile window');
assert.equal(selectQueue([pendingItem],{[pendingItem.id]:pendingRow}).length,1,'new discovery and persisted retry must not duplicate work');
const busyQueue=selectQueue(Array.from({length:30},(_,index)=>({...pendingItem,id:'fresh-'+index})),{[pendingItem.id]:pendingRow});
assert.equal(busyQueue.length,24,'provider call budget stays bounded');
assert.ok(busyQueue.some(item=>item.id===pendingItem.id),'a busy discovery window must reserve retry capacity');
for(const update of [
  {analysis:{keep:false}},
  {withdrawnAt:new Date(now).toISOString()},
  {nextAnalyzeAt:now+900000},
  {hash:'incorrect'},
  {item:{...pendingItem,publishedAt:new Date(now-8*86400000).toISOString()}},
  {item:{...pendingItem,extra:{...pendingItem.extra,socialPost:{...pendingItem.extra.socialPost,originalState:'absent'}}}},
  {item:{...pendingItem,extra:{...pendingItem.extra,aiSignal:{primarySource:'unknown'}}}},
]) {
  assert.equal(selectQueue([],{[pendingItem.id]:{...pendingRow,...update}}).length,0,'retries must honor rejection, deletion, backoff, expiry, integrity and source admission');
}


const healthAt=Date.parse('2026-10-20T05:30:00Z');
const failedTibo={source:'ai-author-thsottiaux',status:'failed',lastSuccessfulAt:'2026-10-16T01:36:38.312Z',stale:true};
const failedOther={source:'openai-x',status:'failed',lastSuccessfulAt:'2026-10-16T01:41:52.018Z',stale:true};
const oldSnapshot={mode:'snapshot',generatedAt:new Date(healthAt-60000).toISOString(),feeds:[failedTibo,failedOther]};
const staleSummary=socialSourceHealthSummary(oldSnapshot,healthAt);
assert.equal(staleSummary.state,'unavailable','new generatedAt cannot hide failed sources');
assert.equal(staleSummary.healthyCount,0);
assert.equal(staleSummary.latestSuccessAt,failedOther.lastSuccessfulAt,'show latest true success, not snapshot timestamp');
assert.equal(socialSourceHealthSummary({...oldSnapshot,generatedAt:new Date(healthAt).toISOString()},healthAt).state,'unavailable');
assert.equal(isSocialSourceHealthy({status:'ok',stale:false,lastSuccessfulAt:new Date(healthAt-3*60000).toISOString()},healthAt),true);
assert.equal(isSocialSourceHealthy({status:'ok',stale:false,lastSuccessfulAt:new Date(healthAt-31*60000).toISOString()},healthAt),false);
assert.equal(isSocialSourceHealthy({status:'ok',stale:false,lastSuccessfulAt:new Date(healthAt+2*60000).toISOString()},healthAt),false);
assert.equal(socialSourceHealthSummary({...oldSnapshot,feeds:[failedTibo,{status:'ok',stale:false,lastSuccessfulAt:new Date(healthAt-30000).toISOString()}]},healthAt).state,'partial');
assert.equal(socialSourceHealthSummary({...oldSnapshot,feeds:[{status:'ok',stale:false,lastSuccessfulAt:new Date(healthAt-30000).toISOString()}]},healthAt).state,'healthy');
assert.equal(socialSourceHealthSummary({...oldSnapshot,feeds:[]},healthAt),null);
assert.equal(socialSnapshotStatusLabel(oldSnapshot,7,'zh-CN',healthAt),'仅历史快照 · 7 条（采集未恢复）');
assert.equal(socialSnapshotStatusLabel({...oldSnapshot,generatedAt:new Date(healthAt).toISOString()},7,'zh-CN',healthAt),'仅历史快照 · 7 条（采集未恢复）',
  'a fresh snapshot timestamp cannot be a successful collection');
assert.equal(socialSnapshotStatusLabel({...oldSnapshot,feeds:[failedTibo,{status:'ok',stale:false,lastSuccessfulAt:new Date(healthAt-30000).toISOString()}]},7,'zh-CN',healthAt),'部分来源未更新 · 7 条');
assert.equal(socialSnapshotStatusLabel({...oldSnapshot,feeds:[{status:'ok',stale:false,lastSuccessfulAt:new Date(healthAt-30000).toISOString()}]},7,'zh-CN',healthAt),'已读取最新快照 · 7 条');
assert.ok(socialSnapshotStatusLabel(oldSnapshot,7,'en',healthAt).includes('Historical snapshot only'));
assert.equal(socialSnapshotStatusLabel({mode:'other',feeds:[]},7,'zh-CN',healthAt),null);
const statusStream=readFileSync('src/components/CategoryStream.vue','utf8');
const statusBadge=readFileSync('src/components/AiSocialHealth.vue','utf8');
assert.ok(statusStream.includes("result?.mode === 'snapshot') return \"\"")&&
  !statusStream.includes("采集异常")&&
  statusStream.includes("flex-wrap: wrap;")&&
  statusStream.includes("overflow-wrap: anywhere;")&&
  statusStream.includes("flex: 1 1 440px;"),
  'source failures must have a single health control, wrap within the reading column, and never stretch the settings rail');
// The original @media(max-width:680px) blanket rule hid NPopover's
// direct-child trigger even while the collected source failures were P1.
// Distinguish this accessible alert from the redundant timestamp/status
// metadata that SHOULD be collapsed at narrow widths.
assert.ok(
  statusStream.includes(':not(.is-refresh-fallback):not(.ai-social-health) {') &&
  statusStream.includes('.category-stream__context-status > :not(.ranking-time-filter)') &&
  statusBadge.includes('class="ai-social-health"') &&
  statusBadge.includes('trigger="click"') &&
  statusBadge.includes('aria-haspopup="dialog"') &&
  statusStream.includes('.category-stream__context-status { margin-inline-start: 0; flex-basis: 100%; order: 3; }'),
  'mobile source status must keep the clickable failure evidence and full per-feed popover while allowing row wrap'
);
assert.ok(statusStream.includes('socialSnapshotStatusLabel(snapshot,visibleEntries.value.length,locale.value,socialHealthClock.value)') &&
  statusBadge.includes('healthCountLabel')&&statusBadge.includes('来源异常') &&
  !statusBadge.includes('{{ healthy.length }}/{{ feeds.length }}'),
  'do not conflate a downloaded historical source with all failed underlying collectors');
assert.ok(statusBadge.includes("采集故障")&&statusBadge.includes("isSocialSourceHealthy"),
  'the tracking indicator must expose hard collection failure, not a green schedule');
assert.ok(statusStream.includes("degraded: isSocialSnapshotUnhealthy")&&
  statusStream.includes("socialSourceHealthSummary(snapshot,socialHealthClock.value)")&&
  statusStream.includes("socialHealthClockTimer=window.setInterval")&&
  statusStream.includes("onBeforeUnmount(()=>window.clearInterval(socialHealthClockTimer))")&&
  statusStream.includes("summary?.state!=='healthy'")&&
  statusStream.includes(".category-stream__status-dot.degraded {")&&
  statusStream.includes("background: #b7791f;")&&
  statusStream.includes(":not(.is-refresh-fallback):not(.ai-social-health)")&&
  statusStream.includes("socialSnapshotStatusLabel(snapshot,visibleEntries.value.length,locale.value,socialHealthClock.value)"),
  'AI Social snapshot indicator must be amber when feed health is degraded, without undoing current-main source labels or mobile failure controls');
assert.ok(statusBadge.includes('summary.value?.latestSuccessAt')&&
  statusBadge.includes("最近成功采集：")&&
  statusBadge.includes("Scheduled every 5 min")&&
  statusBadge.includes('!degraded.value')&&
  statusBadge.includes('class="ai-social-health-detail__timestamp"')&&
  statusBadge.includes(':title="statusDetail"')&&
  !statusBadge.includes('<span>{{ statusDetail }}</span>')&&
  !statusBadge.includes("'每 5 分钟检测'"),
  'a concise collection-failure control must preserve the real success timestamp in accessible details without duplicate inline warnings');

console.log('AI_SOCIAL_MONITOR_OK: inert public-page parser, identity/quotes/time, evidence/terms, edit hash, stale failures, no AI in reader requests, person subrankings, board supersession');
