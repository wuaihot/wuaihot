import {AI_SOCIAL_ACCOUNTS,socialPlatform,socialChannel,socialPostUrl} from '../config/ai-social.js';
import {socialSeriesDay,sourceVerifiedVendorQuotaReset} from './aiSocialSeries.js';
import {conciseAiAuthorHeadline} from './aiHeadlinePresentation.js';
import {sourceVerifiedTiboDayReset} from './aiSocialResetSource.js';
import {socialAttributionIsValid} from './aiSocialAttribution.js';
import {socialAnalysisQualityError} from './aiSocialAnalysisQuality.js';
const validTime=(value,now)=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&Date.parse(value)<=now;
export function validateSocialSnapshot(payload,now=Date.now()) {
  if(payload?.schemaVersion!==1||!validTime(payload.generatedAt,now)||!Array.isArray(payload.data)||payload.data.length>200||!Array.isArray(payload.feeds))throw Error('social_snapshot_invalid');
  const feeds=AI_SOCIAL_ACCOUNTS.map(account=>{
    const f=payload.feeds.find(f=>f.source===account.source),last=validTime(f?.lastSuccessfulAt,now)?f.lastSuccessfulAt:'';
    return {source:account.source,label:account.name+' · '+socialPlatform(account),sourceAccount:account.username,status:!f?'unconfigured':f.status==='ok'&&last?'ok':'failed',lastSuccessfulAt:last,updateTime:last,stale:f?.status!=='ok'||!last||now-Date.parse(last)>1800000,count:0,pendingCount:Number.isSafeInteger(f?.pendingCount)&&f.pendingCount>=0?Math.min(f.pendingCount,200):0,intake:socialChannel(account),
      // Profile freshness does not prove that same-author replies were checked.
      // Surface scoped coverage without downgrading already verified originals.
      threadStatus:['ok','partial','not-required'].includes(f?.threadStatus)?f.threadStatus:'unverified',
      threadChecked:Number.isSafeInteger(f?.threadChecked)&&f.threadChecked>=0?Math.min(f.threadChecked,10):0,
      threadFailures:Number.isSafeInteger(f?.threadFailures)&&f.threadFailures>=0?Math.min(f.threadFailures,10):0,
      coverage:String(f?.coverage||'unverified').slice(0,100)};
  });
  // Compute reader-side source health from actual lastSuccessfulAt instead of
  // treating each new snapshot generatedAt as proof of a successful crawl.
  // Keep public metadata bounded and never expose private runtime paths/state.
  for(const feed of feeds){
    const age=feed.lastSuccessfulAt?Math.max(0,Math.floor((now-Date.parse(feed.lastSuccessfulAt))/1000)):null;
    feed.lastSuccessAgeSeconds=Number.isFinite(age)?age:null;
    feed.freshnessState=feed.status==='unconfigured'?'unknown':
      feed.status!=='ok'?'failed':feed.stale?'stale':
      feed.threadStatus==='partial'?'partial':'healthy';
  }
  const rawCollector=payload.collector;
  const sourceParserVersion=typeof rawCollector?.sourceParserVersion==='string'
    && /^[A-Za-z0-9._-]{1,80}$/.test(rawCollector.sourceParserVersion)
    ?rawCollector.sourceParserVersion:'unknown';
  const sourceParserSha256=typeof rawCollector?.sourceParserSha256==='string'
    && /^[a-f0-9]{64}$/.test(rawCollector.sourceParserSha256)
    ?rawCollector.sourceParserSha256:null;
  const counts={healthy:0,partial:0,stale:0,failed:0,unknown:0};
  for(const feed of feeds)counts[feed.freshnessState]++;
  const collector={sourceParserVersion,sourceParserSha256,
    // A publisher-supplied claim is not verified provenance. Never upgrade it
    // to an attested runtime SHA without an external managed release receipt.
    sourceShaAttested:false,collectorSourceSha:null,
    collectionHealth:{asOf:payload.generatedAt,sourceCount:feeds.length,...counts}};
  const data=payload.data.flatMap(row=>{
    const account=AI_SOCIAL_ACCOUNTS.find(a=>a.source===row.extra?.aiSignal?.primarySource),postId=String(row.postId||'');
    if(!account||!(account.platform==='bluesky'?/^\w{1,32}$/:/^\d{1,24}$/).test(postId)||row.url!==socialPostUrl(account,postId)||account.platform==='bluesky'&&row.extra.socialPost?.authorDid!==account.did||row.id!==account.source+':'+postId||!validTime(row.publishedAt,now)||now-Date.parse(row.publishedAt)>7*86400000||typeof row.originalDesc!=='string'||!row.originalDesc.trim()||row.originalDesc.length>20000)return [];
    const q=row.extra.socialPost?.quoted,quoted=q&&(/^https:\/\/x\.com\/[\w]{1,15}\/status\/\d{1,24}$/.test(q.url)||/^https:\/\/bsky\.app\/profile\/(?:did:[a-z0-9:]+|[a-z0-9.-]+)\/post\/\w{1,32}$/i.test(q.url))&&typeof q.text==='string'&&q.text.length<=20000?{url:q.url,text:q.text,username:String(q.username||new URL(q.url).pathname.split('/')[new URL(q.url).hostname==='bsky.app'?2:1]).slice(0,80)}:null;
    // A model may have classified an already-published, first-party Day reset as
    // an ordinary product ship. Re-evaluate only strictly source-backed reset
    // statements from the immutable original post; do not trust stored title.
    const grounded=account.username.toLowerCase()==='thsottiaux'
      ?sourceVerifiedTiboDayReset(row.originalDesc)
      :sourceVerifiedVendorQuotaReset(row.originalDesc,account);
    const input=grounded?{
      state:'evidence-grounded',kind:grounded.kind,lane:'news',
      model:'source-backed-reset-v1',processedAt:payload.generatedAt,
      facts:[{text:grounded.factZh,quote:grounded.quote}],audience:'',effectiveTime:'',
      locales:{'zh-CN':{title:grounded.titleZh,desc:grounded.summaryZh}}
    }:row.extra?.aiAnalysis;
    const materials=[row.originalDesc,quoted?.text].filter(Boolean),locale=input?.locales?.['zh-CN'];
    const accepted=input?.state==='evidence-grounded'&&typeof locale?.title==='string'&&locale.title.length>0&&locale.title.length<=180&&typeof locale.desc==='string'&&locale.desc.length>0&&locale.desc.length<=800&&Array.isArray(input.facts)&&input.facts.length>0&&input.facts.length<=6&&input.facts.every(f=>typeof f.text==='string'&&f.text.length<=500&&typeof f.quote==='string'&&f.quote.length>=6&&materials.some(m=>m.includes(f.quote)))&&input.facts.some(f=>row.originalDesc.includes(f.quote))&&validTime(input.processedAt,now)&&!(/俳句|奏鸣曲|带回退的最大/.test(locale.title+' '+locale.desc));
    const day=socialSeriesDay(row.originalDesc,quoted,account.username);
    if(!accepted||socialAnalysisQualityError({...input,titleZh:locale.title,summaryZh:locale.desc},{originalDesc:row.originalDesc,extra:{socialPost:{quoted,sourceAccount:account.username}}})||!socialAttributionIsValid([locale.title,locale.desc,...input.facts.map(f=>f.text)].join(' '),{originalDesc:row.originalDesc,extra:{socialPost:{quoted}}},account)||day&&[...locale.title.matchAll(/\bDay\s*(\d{1,3})\b/gi)].some(m=>Number(m[1])!==day)){const feed=feeds.find(f=>f.source===account.source);feed.pendingCount++;return [];}
    const aiAnalysis=accepted?{state:'evidence-grounded',kind:['model-release','product-update','quota-update','research','discussion','other'].includes(input.kind)?input.kind:'other',lane:['news','launches','building','research','discussion'].includes(input.lane)?input.lane:'news',model:String(input.model||'').slice(0,80),processedAt:input.processedAt,facts:input.facts.map(f=>({text:f.text,quote:f.quote})),audience:String(input.audience||'').slice(0,160),effectiveTime:String(input.effectiveTime||'').slice(0,100),day:day||null,locales:{'zh-CN':{title:conciseAiAuthorHeadline({extra:{aiSignal:{primarySource:account.source}}},locale.title,'zh-CN'),desc:locale.desc}}}:{state:'pending'};
    const feed=feeds.find(f=>f.source===account.source);feed.count++;
    return [{id:row.id,postId,originalUrl:row.url,title:row.originalDesc.replace(/\s+/g,' ').slice(0,260),originalTitle:row.originalDesc.replace(/\s+/g,' ').slice(0,260),desc:row.originalDesc,originalDesc:row.originalDesc,url:row.url,publishedAt:row.publishedAt,author:account.name+' (@'+account.username+')',...(['views','likes'].includes(row.displayMetric?.kind)&&Number.isFinite(row.displayMetric.value)&&row.displayMetric.value>=0?{displayMetric:{kind:row.displayMetric.kind,value:row.displayMetric.value,label:row.displayMetric.kind==='views'?'Views':'Likes'}}:{}),extra:{aiSignal:{primarySource:account.source,primarySourceLabel:account.name+' · '+socialPlatform(account),timestampKind:'published'},socialPost:{postId,sourceAccount:account.username,authorRole:account.role,claimScope:account.role==='official'?'institutional':account.role==='employee'?'employee-statement':'personal',...(account.platform==='bluesky'?{uri:`at://${account.did}/app.bsky.feed.post/${postId}`,authorDid:account.did}:{}),...(account.platform==='bluesky'&&new RegExp('^at://'+account.did+'/app.bsky.feed.post/\\w{1,32}$').test(row.extra.socialPost?.threadRoot||'')?{threadRoot:row.extra.socialPost.threadRoot}:{}),...(quoted?{quoted}:{}),...(validTime(row.extra.socialPost?.originalCheckedAt,now)?{originalCheckedAt:row.extra.socialPost.originalCheckedAt,originalState:['present','absent','unknown'].includes(row.extra.socialPost.originalState)?row.extra.socialPost.originalState:'unknown'}:{}),editHistory:(row.extra.socialPost?.editHistory||[]).filter(x=>typeof x==='string'&&/^\d{1,24}$/.test(x)).slice(0,20)},aiAnalysis,socialRecord:{sourceAccount:account.username,postId,originalUrl:row.url,publishedAt:row.publishedAt,observedAt:feed.lastSuccessfulAt,authorRole:account.role,contentKind:aiAnalysis.kind,affectedAudience:aiAnalysis.audience,effectiveTime:aiAnalysis.effectiveTime,claimScope:account.role==='official'?'institutional':account.role==='employee'?'employee-statement':'personal',evidenceUrls:[row.url,...(quoted?[quoted.url]:[])],verificationState:'ai-evidence-grounded'},intake:{channel:socialChannel(account),observedAt:feed.lastSuccessfulAt,stale:feed.stale,state:'observing'}}}];
  });
  return {data:[...new Map(data.map(i=>[i.id,i])).values()],feeds,collector,mode:'snapshot',continuous:feeds.some(f=>f.status==='ok'&&!f.stale),generatedAt:payload.generatedAt};
}
