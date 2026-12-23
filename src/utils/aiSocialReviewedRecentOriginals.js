// Bounded, publicly verified original-post gap recovery for the independent
// X Collector. This is a Display-only reviewed-source slice, NOT a Collector
// success receipt, a synthetic social observation, or an authorized replay.
// These source posts and quoted ETA were confirmed via anonymous X SSR
// with exact author, canonical post ID, text and published UTC time.
// Each item expires with the same seven-day maximum as Collector snapshots.
import {AI_X_ACCOUNTS} from '../config/ai-social.js';
import {tiboDayRestResetMention,tiboResetCompletionKind,tiboDayDotMessagingImprovement} from './aiSocialSeries.js';
import {sourceVerifiedTiboDayReset} from './aiSocialResetSource.js';

const DAY=86400000;
const CHECKED_AT='2026-10-27T06:12:00Z';
const DAY24_CHECKED_AT='2026-10-30T08:16:43Z';
const DAY26_CHECKED_AT='2026-10-31T17:26:01.345Z';
const DAY27_CHECKED_AT='2026-11-01T04:45:49Z';
const AUTHOR='thsottiaux';
const SUCCESSOR_ID='2114800277677092936';
const DAY25_SUCCESSOR_ID='2115850175868727621';
const QUOTE={
  username:AUTHOR,
  text:'By midnight PST',
  url:'https://x.com/thsottiaux/status/2114200291319124163',
};
const reviewed=[
  {
    id:'2114200152701575656',day:20,
    at:'2026-10-25T03:39:31.000Z',
    original:'Day 20/ Rest and reset',
    expected:'rest',
    titleZh:'Tibo · Day 20：宣布额度重置',
    summaryZh:'Tibo 的 Day 20 原帖直接写有“Rest and reset”，属于作者的重置声明；该条原帖本身没有提供完成时间、适用套餐或账户到账证明。',
    factZh:'Tibo 的 Day 20 原帖明确提及当日额度重置',
  },
  {
    id:'2114237083652882932',
    at:'2026-10-25T06:06:16.000Z',
    original:'It is all propagated. Enjoy some mad codexing tomorrow. Fun week ahead too. https://t.co/qOrzwSeIZZ',
    quoted:QUOTE,expected:'completion',
    titleZh:'Tibo：引用本人时间预告称额度重置已全部推送',
    summaryZh:'Tibo 引用自己当日“By midnight PST”的预告后表示“It is all propagated”。这仅代表作者宣告本轮推送完成，不是具体用户余额、套餐资格或实际到账时刻的证明。',
    factZh:'作者在引用本人原帖时宣布本轮重置已全部推送',
  },
  {
    id:'2114588174249071102',day:21,
    at:'2026-10-26T05:21:22.000Z',
    original:'Day 21/ Wonder what happens the remaining seven days. But today is a reset.',
    expected:'preview',
    titleZh:'Tibo · Day 21：宣布今天额度重置，等待到账确认',
    summaryZh:'Tibo 在 Day 21 官方原帖中明确表示“today is a reset”。该公告不能证明已经完成推送，也未披露适用套餐、具体额度或各账户到账情况。',
    factZh:'Tibo 的 Day 21 原帖明确表示今天进行额度重置',
  },
  {
    id:'2115622002581188681',day:24,
    at:'2026-10-29T01:49:26.000Z',
    // Preserve exactly the text representation in the public X SSR.
    original:'Day 24/ Text your dot just like anyone else. Makes it super easy to share/forward things, leave it voice notes or you can even go creative with "Hey Siri, text Iggy to &lt;INSERT WILD REQUEST&gt;" and sit back and relax.',
    expected:'dot-messaging',checkedAt:DAY24_CHECKED_AT,
    titleZh:'Tibo · Day 24：Dots 支持消息、语音及 Siri 交互',
    summaryZh:'Tibo 在 Day 24 原帖介绍可像给联系人发消息一样联系自己的 Dot，转发内容、留下语音备注，也可通过 Siri 发送请求。这是消息渠道功能更新，并非额度重置；原帖未说明适用套餐或地区。',
    factZh:'Tibo 的 Day 24 官方原帖介绍 Dot 的消息、转发、语音备注及 Siri 请求能力',
  },

  {
    id:'2116405414921384099',day:26,
    at:'2026-10-31T05:42:26.000Z',
    // Read-only, anonymous X SSR authenticated against ID, author and UTC time.
    original:"Day 26/ You can now easily switch between multiple accounts on mobile, and coming soon to desktop too. Next two days will be resets… banked… do with this what you may 👀.\n\nhttps://t.co/iQxsqbuk0f", 
    expected:'mobile-account-switching',checkedAt:DAY26_CHECKED_AT,
    titleZh:'Tibo · Day 26：移动端多账号切换上线，预告后续重置',
    summaryZh:'Tibo 表示移动端现在可以方便地切换多个账号，桌面端也将支持；原帖还预告其后两天会有额度重置相关动作，但未确认任何重置已完成、具体到账时间、适用套餐或个人账户余额。',
    factZh:'Tibo 的 Day 26 原帖介绍移动端多账号切换，并提及此后两天的重置计划；不代表已到账',
  },
  {
    id:'2116692529970311254',day:27,
    // Original X SSR returns author @thsottiaux and literal "Banked 1/2".
    // UTC is confirmed by the source post's Snowflake identity.
    at:'2026-11-01T00:43:20.000Z',
    original:'Banked 1/2',
    expected:'banked-reset',checkedAt:DAY27_CHECKED_AT,
    titleZh:'Tibo · Day 27：宣布首份储备重置（Banked 1/2）',
    summaryZh:'Tibo 在 Day 27 对应时间窗口发布“Banked 1/2”，宣布两份储备重置中的第一份。储备重置不同于直接恢复全部账户额度；原帖没有说明适用套餐、每个账户是否到账、有效期，也没有确认第二份已经发放。',
    factZh:'Tibo Day 27 时间窗口原帖仅写有“Banked 1/2”；不代表所有账户额度已自动重置',
  },
];
const analysisFor=item=>{
  if(item.expected==='rest' && tiboDayRestResetMention(item.original)===20)return item;
  if(item.expected==='completion' && tiboResetCompletionKind(item.original,item.quoted)==='propagated-eta')return item;
  if(item.expected==='preview' && sourceVerifiedTiboDayReset(item.original)?.day===21)return item;
  if(item.expected==='dot-messaging' && tiboDayDotMessagingImprovement(item.original)===24)return item;
  if(item.expected==='mobile-account-switching' && item.day===26 &&
    /^Day 26\/ You can now easily switch between multiple accounts on mobile, and coming soon to desktop too\./.test(item.original) &&
    item.original.includes('Next two days will be resets… banked…'))return item;
  if(item.expected==='banked-reset' && item.day===27 &&
    item.id==='2116692529970311254' && item.original==='Banked 1/2' &&
    Date.parse(item.at)===Date.parse('2026-11-01T00:43:20Z'))return item;
  return null;
};
const expectedSuccessor=row=>
  row?.extra?.aiSignal?.primarySource==='ai-author-thsottiaux' &&
  String(row?.extra?.socialPost?.sourceAccount||'').toLowerCase()===AUTHOR &&
  String(row?.postId||'')===SUCCESSOR_ID &&
  row.url==='https://x.com/'+AUTHOR+'/status/'+SUCCESSOR_ID &&
  /^Day\s+22\s*[/:-]\s*Terra is back!/i.test(String(row.originalDesc||'')) &&
  Number.isFinite(Date.parse(row.publishedAt));

// A Day24 recovery is anchored by the author's actual Day25 source, not a
// generic historical Day number. Original/ID/time and author must all agree.
const expectedDay25Successor=row=>
  row?.extra?.aiSignal?.primarySource==='ai-author-thsottiaux' &&
  String(row?.extra?.socialPost?.sourceAccount||'').toLowerCase()===AUTHOR &&
  String(row?.postId||'')===DAY25_SUCCESSOR_ID &&
  row.url==='https://x.com/'+AUTHOR+'/status/'+DAY25_SUCCESSOR_ID &&
  /^Day\s+25\s*[/:-]\s*We are doubling all usage limits for all Pro\s+100\/200\/500\s+tier/i.test(
    String(row.originalDesc||'')) &&
  Number.isFinite(Date.parse(row.publishedAt));

// Verified public originals for observational coverage ONLY, not Collector receipts.
export function reviewedTiboEvidenceAt(now=Date.now()){
  if(!Number.isFinite(now))return [];
  return reviewed.flatMap(item=>{
    const checkedAt=item.checkedAt||CHECKED_AT;
    const checked=Date.parse(checkedAt),published=Date.parse(item.at);
    if(!Number.isSafeInteger(item.day)||!analysisFor(item)||
      !Number.isFinite(checked)||!Number.isFinite(published)||
      published>checked||checked>now||published>now||now-published>7*DAY)return [];
    return [{postId:item.id,day:item.day,publishedAt:item.at,checkedAt}];
  });
}

export function reviewedMissingTiboRecentOriginals(currentItems,now=Date.now()){
  if(!Array.isArray(currentItems)||!Number.isFinite(now))return [];
  const account=AI_X_ACCOUNTS.find(x=>x.username===AUTHOR);
  if(!account)return [];
  const day22Anchored=currentItems.some(expectedSuccessor);
  const day25Anchored=currentItems.some(expectedDay25Successor);
  if(!day22Anchored&&!day25Anchored)return [];
  const already=new Set(currentItems.map(x=>x.id));
  return reviewed.flatMap(item=>{
    if(['dot-messaging','mobile-account-switching','banked-reset'].includes(item.expected)?!day25Anchored:!day22Anchored)return [];
    const checkedAt=item.checkedAt||CHECKED_AT;
    const checked=Date.parse(checkedAt);
    const at=Date.parse(item.at),id=account.source+':'+item.id;
    if(already.has(id)||!Number.isFinite(checked)||now<checked||
       !Number.isFinite(at)||at>checked||at>now||
       now-at>7*DAY||!analysisFor(item))return [];
    const productUpdate=['dot-messaging','mobile-account-switching'].includes(item.expected);
    const contentKind=productUpdate?'product-update':'quota-update';
    const url='https://x.com/'+AUTHOR+'/status/'+item.id;
    const evidenceUrls=[url,...(item.quoted?[item.quoted.url]:[])];
    const original={
      id,postId:item.id,url,originalDesc:item.original,
      desc:item.original,title:item.original.replace(/\s+/g,' ').slice(0,260),
      originalTitle:item.original.replace(/\s+/g,' ').slice(0,260),
      publishedAt:item.at,author:account.name+' (@'+account.username+')',
      extra:{
        aiSignal:{primarySource:account.source,primarySourceLabel:account.name+' · X',timestampKind:'published'},
        socialPost:{postId:item.id,sourceAccount:AUTHOR,authorRole:account.role,
          claimScope:'employee-statement',originalState:'present',originalCheckedAt:checkedAt,
          ...(item.quoted?{quoted:item.quoted}:{})},
        intake:{channel:'reviewed-x-original-gap',state:'source-checked',observedAt:checkedAt,stale:false},
      },
    };
    return [{...original,
      extra:{...original.extra,
        editorial:{reviewState:'original-checked',verifiedAt:checkedAt,
          noticeKind:item.expected==='banked-reset'?'banked-reset':productUpdate?'product-update':'quota-reset',
           ...(item.quoted?{relatedUrl:item.quoted.url}:{}),
          sourceEvidenceNote:item.expected==='banked-reset'
             ?'Original X SSR author, post ID, literal text and UTC verified; banked credit announcement only, not proof of global quota propagation, account eligibility or Collector recovery.'
             :productUpdate
            ?'Anonymous X SSR author, post ID, exact original and UTC time verified; reader-only product update, not Collector provenance or quota reset.'
            :'Anonymous X SSR author, post ID, original and published UTC verified; this is a short-lived reading-side gap recovery, not proof of Collector health or user balance.',
          locales:{'zh-CN':{title:item.titleZh,desc:item.summaryZh}}},
        aiAnalysis:{state:'evidence-grounded',kind:contentKind,lane:'news',
          model:'reviewed-original-gap-v1',processedAt:checkedAt,
          ...(item.day?{day:item.day}:{}),
          facts:[{text:item.factZh,quote:item.original}],audience:'',effectiveTime:'',
          locales:{'zh-CN':{title:item.titleZh,desc:item.summaryZh}}},
        socialRecord:{sourceAccount:AUTHOR,postId:item.id,originalUrl:url,
          publishedAt:item.at,observedAt:checkedAt,authorRole:account.role,
          contentKind,claimScope:'employee-statement',
          evidenceUrls,verificationState:'original-checked'},
      }
    }];
  });
}
